<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UserRequest;
use App\Http\Resources\UserResource;
use App\Models\Admin;
use App\Models\User;
use App\Services\UserService;
use App\Services\ServiceAssignmentManager;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in(['active', 'inactive', 'blocked'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'name', 'email', 'phone', 'status', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);
        $query = User::query()->with('kycProfile');
        if ($search = $filters['search'] ?? null) {
            $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%")->orWhere('phone', 'like', "%{$search}%"));
        }
        if ($status = $filters['status'] ?? null) {
            $query->where('status', $status);
        }

        $sortBy = $filters['sort_by'] ?? 'id';
        $sortDir = $filters['sort_dir'] ?? 'desc';
        $query->orderBy($sortBy, $sortDir);

        $users = $query->paginate($filters['per_page'] ?? 10);

        return UserResource::collection($users)->additional(['stats' => [
            'total' => User::count(), 'active' => User::where('status', 'active')->count(),
            'inactive' => User::where('status', 'inactive')->count(), 'blocked' => User::where('status', 'blocked')->count(),
        ]]);
    }

    public function store(UserRequest $request, UserService $service)
    {
        return ApiResponse::success(new UserResource($service->save($request->validated())), 'User created successfully.', 201);
    }

    public function show(User $user)
    {
        return ApiResponse::success(new UserResource($user->load('kycProfile')));
    }

    public function update(UserRequest $request, User $user, UserService $service)
    {
        return ApiResponse::success(new UserResource($service->save($request->validated(), $user)), 'User updated successfully.');
    }

    public function destroy(User $user, UserService $service)
    {
        $service->forceDeleteClient($user);

        return ApiResponse::success(null, 'User and all related records permanently deleted.');
    }

    public function image(User $user)
    {
        abort_unless($user->profile_image && Storage::disk('local')->exists($user->profile_image), 404);

        return response()->file(Storage::disk('local')->path($user->profile_image), ['Cache-Control' => 'private, no-store', 'X-Content-Type-Options' => 'nosniff']);
    }

    /**
     * Authenticate and generate impersonation token for Super Admin to log in as client.
     */
    public function loginAs(User $user)
    {
        /** @var Admin|null $admin */
        $admin = Auth::guard('admin')->user();
        if (! $admin || ! $admin->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized. Only Super Admin can impersonate clients.'], 403);
        }

        $superAdminToken = $admin->remember_token;
        if (! $superAdminToken || strlen($superAdminToken) < 20) {
            $superAdminToken = Str::random(64);
            $admin->forceFill(['remember_token' => $superAdminToken])->save();
        }
        Cache::put('admin_token_' . $superAdminToken, $admin->id, now()->addDays(90));

        // Generate or get existing client remember token
        $token = $user->remember_token;
        if (! $token || strlen($token) < 20) {
            $token = Str::random(64);
            $user->forceFill(['remember_token' => $token])->save();
        }

        // Cache client token for 90 days so ClientTokenAuth middleware recognizes it
        Cache::put('client_token_' . $token, $user->id, now()->addDays(90));

        // Mark client token as an active Super Admin impersonation session in Cache
        Cache::put('impersonated_client_token_' . $token, [
            'super_admin_id' => $admin->id,
            'super_admin_token' => $superAdminToken,
            'user_id' => $user->id,
            'impersonated_at' => now()->timestamp,
        ], now()->addHours(24));

        // Authenticate into web guard in current session
        if (request()->hasSession()) {
            Auth::guard('web')->login($user, true);
            request()->session()->put('impersonated_by_admin', true);
            request()->session()->put('impersonated_by_super_admin', true);
            request()->session()->put('impersonated_user_id', $user->id);
            request()->session()->put('original_super_admin_id', $admin->id);
            request()->session()->put('original_super_admin_token', $superAdminToken);
        }

        $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));

        $response = ApiResponse::success([
            'token' => $token,
            'user' => [
                'id' => $user->id,
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
            ],
            'original_super_admin_code' => $superAdminCode,
            'redirect' => '/client',
        ], "Logged in as {$user->name}. Redirecting to Client Dashboard...");

        return $response
            ->withCookie(cookie()->make('client_token', $token, 60 * 24, '/', null, false, false))
            ->withCookie(cookie()->make('admin_impersonating', 'true', 60 * 24, '/', null, false, false))
            ->withCookie(cookie()->make('original_super_admin_token', $superAdminToken, 60 * 24, '/', null, false, false))
            ->withCookie(cookie()->make('original_super_admin_code', $superAdminCode, 60 * 24, '/', null, false, false));
    }

    /**
     * Exit client impersonation and return to Super Admin (API).
     */
    public function exitImpersonate(Request $request)
    {
        $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));

        $originalSuperAdminId = null;
        $originalSuperAdminToken = $request->cookie('original_super_admin_token');

        if ($request->hasSession()) {
            $originalSuperAdminId = $request->session()->get('original_super_admin_id');
            $originalSuperAdminToken = $originalSuperAdminToken ?: $request->session()->get('original_super_admin_token');
            $request->session()->forget([
                'impersonated_by_admin',
                'impersonated_by_super_admin',
                'impersonated_user_id',
                'original_super_admin_id',
                'original_super_admin_token',
            ]);
        }

        Auth::guard('web')->logout();

        $token = $request->cookie('client_token') ?? $request->bearerToken();
        if ($token) {
            Cache::forget('impersonated_client_token_' . $token);
        }

        if (! $originalSuperAdminId && $originalSuperAdminToken) {
            $originalSuperAdminId = Cache::get('admin_token_' . $originalSuperAdminToken);
        }

        $superAdmin = $originalSuperAdminId ? Admin::find($originalSuperAdminId) : null;
        if (! $superAdmin || ! $superAdmin->isSuperAdmin()) {
            $superAdmin = Admin::where('role', 'super_admin')->first();
        }

        $superAdminToken = null;
        if ($superAdmin) {
            $superAdminToken = $superAdmin->remember_token ?: Str::random(64);
            if ($superAdmin->remember_token !== $superAdminToken) {
                $superAdmin->forceFill(['remember_token' => $superAdminToken])->save();
            }
            Cache::put('admin_token_' . $superAdminToken, $superAdmin->id, now()->addDays(90));

            if ($request->hasSession()) {
                $request->session()->put('admin_id', $superAdmin->id);
                $request->session()->put('admin_token', $superAdminToken);
                Auth::guard('admin')->login($superAdmin, true);
            }
        }

        $response = ApiResponse::success([
            'token' => $superAdminToken,
            'redirect' => "/{$superAdminCode}/users",
        ], 'Exited client impersonation. Returning to Admin Panel...');

        if ($superAdminToken) {
            $response->withCookie(cookie()->make('admin_token', $superAdminToken, 60 * 24 * 90, '/', null, false, false));
        }

        return $response
            ->withoutCookie('client_token')
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');
    }

    /**
     * Exit client impersonation and redirect to Super Admin (Web).
     */
    public function exitImpersonateWeb(Request $request)
    {
        $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));

        $originalSuperAdminId = null;
        $originalSuperAdminToken = $request->cookie('original_super_admin_token');

        if ($request->hasSession()) {
            $originalSuperAdminId = $request->session()->get('original_super_admin_id');
            $originalSuperAdminToken = $originalSuperAdminToken ?: $request->session()->get('original_super_admin_token');
            $request->session()->forget([
                'impersonated_by_admin',
                'impersonated_by_super_admin',
                'impersonated_user_id',
                'original_super_admin_id',
                'original_super_admin_token',
            ]);
        }

        Auth::guard('web')->logout();

        $token = $request->cookie('client_token');
        if ($token) {
            Cache::forget('impersonated_client_token_' . $token);
        }

        if (! $originalSuperAdminId && $originalSuperAdminToken) {
            $originalSuperAdminId = Cache::get('admin_token_' . $originalSuperAdminToken);
        }

        $superAdmin = $originalSuperAdminId ? Admin::find($originalSuperAdminId) : null;
        if (! $superAdmin || ! $superAdmin->isSuperAdmin()) {
            $superAdmin = Admin::where('role', 'super_admin')->first();
        }

        $superAdminToken = null;
        if ($superAdmin) {
            $superAdminToken = $superAdmin->remember_token ?: Str::random(64);
            if ($superAdmin->remember_token !== $superAdminToken) {
                $superAdmin->forceFill(['remember_token' => $superAdminToken])->save();
            }
            Cache::put('admin_token_' . $superAdminToken, $superAdmin->id, now()->addDays(90));

            if ($request->hasSession()) {
                $request->session()->put('admin_id', $superAdmin->id);
                $request->session()->put('admin_token', $superAdminToken);
                Auth::guard('admin')->login($superAdmin, true);
            }
        }

        $redirect = redirect("/{$superAdminCode}/users")
            ->withoutCookie('client_token')
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');

        if ($superAdminToken) {
            $redirect->withCookie(cookie()->make('admin_token', $superAdminToken, 60 * 24 * 90, '/', null, false, false));
        }

        return $redirect;
    }

    /**
     * Get services tagged in the service pricing module and currently assigned services for the user.
     */
    public function getServices(User $user)
    {
        $serviceDateInfo = $user->userServices()
            ->get(['service_id', 'end_date'])
            ->groupBy('service_id');

        $availableServices = \App\Models\Service::query()
            ->where('status', 'active')
            ->whereHas('pricings', fn ($q) => $q->where('status', 'active'))
            ->with([
                'category:id,name',
                'pricings' => fn ($q) => $q->where('status', 'active')->orderBy('sort_order', 'asc')->orderBy('id', 'asc'),
            ])
            ->orderBy('sort_order', 'asc')
            ->orderBy('id', 'asc')
            ->get()
            ->map(function ($s) use ($user, $serviceDateInfo) {
                $serviceAssignments = $serviceDateInfo->get($s->id, collect());
                $hasOpenEndedAssignment = $serviceAssignments->contains(fn ($assignment) => $assignment->end_date === null);
                return [
                    'id' => $s->id,
                    'name' => $s->name,
                    'slug' => $s->slug,
                    'category_id' => $s->category_id,
                    'category_name' => $s->category?->name ?? 'General',
                    'short_description' => $s->short_description,
                    'price' => $s->price,
                    'duration' => $s->duration,
                    'status' => $s->status,
                    'next_available_start_date' => ServiceAssignmentManager::nextAvailableStartDate($user->id, $s->id),
                    'has_open_ended_assignment' => $hasOpenEndedAssignment,
                    'pricings' => $s->pricings->map(fn ($p) => [
                        'id' => $p->id,
                        'name' => $p->name,
                        'duration' => $p->duration,
                        'price' => $p->price,
                        'price_display' => $p->price_display,
                        'gst_applicable' => $p->gst_applicable,
                        'features' => $p->features,
                        'status' => $p->status,
                    ]),
                ];
            });

        $allAssignments = $user->userServices()->with(['service', 'pricing', 'category'])->orderBy('id')->get();
        $latestAssignments = $allAssignments->groupBy('service_id')->map(fn ($items) => $items->last());
        $assignedServices = $latestAssignments->values()->filter(fn ($us) => $us->status === 'active')->map(function ($us) use ($user) {
            return [
                'id' => $us->id,
                'service_id' => $us->service_id,
                'service_pricing_id' => $us->service_pricing_id,
                'service_category_id' => $us->service_category_id,
                'service_name' => $us->service_name ?: $us->service?->name,
                'category_name' => $us->category_name ?: $us->category?->name ?: $us->service?->category?->name,
                'plan_name' => $us->plan_name ?: $us->pricing?->name ?: $us->pricing?->duration,
                'start_date' => $us->start_date ? $us->start_date->format('Y-m-d') : null,
                'end_date' => $us->end_date ? $us->end_date->format('Y-m-d') : null,
                'status' => $us->status,
                'is_valid' => $us->isValidForDate(),
                'next_available_start_date' => ServiceAssignmentManager::nextAvailableStartDate($user->id, $us->service_id),
            ];
        })->values();
        $assignedServiceIds = $assignedServices->pluck('service_id')->unique()->values()->all();

        return ApiResponse::success([
            'user' => [
                'id' => $user->id,
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'status' => $user->status,
                'sos' => $user->sos,
                'profile_image' => $user->profile_image,
                'created_at' => $user->created_at?->toIso8601String(),
            ],
            'available_services' => $availableServices,
            'assigned_service_ids' => $assignedServiceIds,
            'assigned_services' => $assignedServices,
        ], 'User services retrieved successfully.');
    }

    /**
     * Assign / sync services for the user with Plan, Start Date, and End Date.
     */
    public function assignServices(Request $request, User $user)
    {
        $validated = $request->validate([
            'services' => ['nullable', 'array'],
            'services.*.service_id' => ['required', 'integer', 'exists:services,id'],
            'services.*.service_pricing_id' => ['nullable', 'integer', 'exists:service_pricings,id'],
            'services.*.start_date' => ['nullable', 'date'],
            'services.*.end_date' => ['nullable', 'date'],
            'service_ids' => ['nullable', 'array'],
            'service_ids.*' => ['integer', 'distinct', 'exists:services,id'],
        ]);

        $adminId = \Illuminate\Support\Facades\Auth::guard('admin')->id();
        $submitted = [];
        if (! empty($validated['services'])) {
            foreach ($validated['services'] as $item) {
                $sId = (int) $item['service_id'];
                if (isset($submitted[$sId])) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'services' => [ServiceAssignmentManager::OVERLAP_MESSAGE],
                    ]);
                }
                $submitted[$sId] = [
                    'service_pricing_id' => ! empty($item['service_pricing_id']) ? (int) $item['service_pricing_id'] : null,
                    'start_date' => ! empty($item['start_date']) ? $item['start_date'] : today()->toDateString(),
                    'end_date' => ! empty($item['end_date']) ? $item['end_date'] : null,
                ];
            }
        } elseif (! empty($validated['service_ids'])) {
            foreach ($validated['service_ids'] as $sId) {
                $submitted[(int) $sId] = [
                    'service_pricing_id' => null,
                    'start_date' => today()->toDateString(),
                    'end_date' => null,
                ];
            }
        }

        foreach ($submitted as $sId => $item) {
            if ($item['end_date'] !== null && $item['end_date'] < $item['start_date']) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'services' => ['An assignment end date cannot be earlier than its start date.'],
                ]);
            }
        }

        $serviceIds = array_keys($submitted);
        $pricingIds = collect($submitted)->pluck('service_pricing_id')->filter()->unique()->all();
        $servicesMap = \App\Models\Service::with('category')->whereIn('id', $serviceIds)->get()->keyBy('id');
        $pricingsMap = ! empty($pricingIds)
            ? \App\Models\ServicePricing::whereIn('id', $pricingIds)->get()->keyBy('id')
            : collect();
        $existingByService = $user->userServices()->orderByDesc('id')->get()->groupBy('service_id');
        $assignmentsToCreate = [];

        foreach ($submitted as $sId => $item) {
            $service = $servicesMap->get($sId);
            if (! $service) {
                continue;
            }

            $pricingId = $item['service_pricing_id'];
            $pricing = $pricingId ? $pricingsMap->get($pricingId) : $service->pricings->first();
            if ($pricing && (int) $pricing->service_id !== (int) $service->id) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'services' => ['The selected pricing plan does not belong to the selected service.'],
                ]);
            }

            $latest = $existingByService->get($sId, collect())->first();
            $isUnchanged = $latest
                && $latest->status === 'active'
                && (int) $latest->service_pricing_id === (int) ($pricing?->id)
                && ($latest->start_date?->format('Y-m-d') ?? null) === $item['start_date']
                && ($latest->end_date?->format('Y-m-d') ?? null) === $item['end_date'];

            if ($isUnchanged) {
                continue;
            }

            $assignmentsToCreate[$sId] = [
                'service' => $service,
                'pricing' => $pricing,
                ...$item,
            ];
        }

        DB::transaction(function () use ($user, $submitted, $assignmentsToCreate, $adminId, $existingByService) {
            foreach ($assignmentsToCreate as $sId => $item) {
                ServiceAssignmentManager::assertNoDateOverlap(
                    $user->id,
                    (int) $sId,
                    $item['start_date'],
                    $item['end_date'],
                );
            }

            foreach ($existingByService as $sId => $history) {
                if (isset($submitted[$sId])) {
                    continue;
                }

                $history->where('status', 'active')->each(fn ($assignment) => $assignment->update(['status' => 'inactive']));
            }

            foreach ($assignmentsToCreate as $sId => $item) {
                $service = $item['service'];
                $pricing = $item['pricing'];
                $assignment = $user->userServices()->create([
                    'service_id' => $sId,
                    'service_category_id' => $service->category_id,
                    'service_pricing_id' => $pricing?->id,
                    'service_name' => $service->name,
                    'category_name' => $service->category?->name,
                    'plan_name' => $pricing?->name ?: ($pricing?->duration ?: 'Standard'),
                    'start_date' => $item['start_date'],
                    'end_date' => $item['end_date'],
                    'assigned_by_admin_id' => $adminId,
                    'status' => 'active',
                ]);

                ServiceAssignmentManager::createInvoiceForAssignment(
                    $assignment,
                    $service,
                    $pricing,
                    (float) ($pricing?->price ?? $service->price ?? 0),
                    (bool) ($pricing?->gst_applicable ?? true),
                    $adminId,
                );
            }
        });

        $latestActiveAssignments = $user->userServices()->with(['service', 'pricing', 'category'])->orderByDesc('id')->get()->groupBy('service_id')
            ->map(fn ($items) => $items->first())
            ->filter(fn ($assignment) => $assignment->status === 'active');

        return ApiResponse::success([
            'assigned_service_ids' => $latestActiveAssignments->keys()->values()->all(),
            'assigned_services' => $latestActiveAssignments->values(),
            'invoices' => $user->invoices()->latest('id')->get(),
        ], "Services assigned successfully to {$user->name}.");
    }
}
