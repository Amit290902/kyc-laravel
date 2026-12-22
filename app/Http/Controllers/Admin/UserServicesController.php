<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Service;
use App\Models\ServicePricing;
use App\Models\User;
use App\Models\UserService;
use App\Services\ServiceAssignmentManager;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class UserServicesController extends Controller
{
    /**
     * Ensure current admin has the required assign_services permission.
     */
    protected function authorizeAssignServices(string $action)
    {
        $admin = auth('admin')->user();
        if ($admin && ! $admin->hasPermission('assign_services', $action)) {
            return ApiResponse::error("Unauthorized: You do not have permission to {$action} assigned services.", 403);
        }

        return null;
    }

    /**
     * Display a listing of assigned services with filters and stats.
     */
    public function index(Request $request)
    {
        if ($denied = $this->authorizeAssignServices('show')) {
            return $denied;
        }
        $query = UserService::query()->with([
            'user:id,uuid,name,email,phone,status,sos,profile_image',
            'service:id,uuid,name,category_id,price,duration,status',
            'service.category:id,name',
            'pricing:id,name,duration,price,price_display,status',
            'assignedByAdmin:id,name,email',
        ]);

        if ($userId = $request->query('user_id')) {
            $query->where('user_id', $userId);
        }

        if ($serviceId = $request->query('service_id')) {
            $query->where('service_id', $serviceId);
        }

        if ($status = $request->query('status')) {
            if ($status === 'expired') {
                $query->where(function ($q) {
                    $q->where('status', 'expired')
                        ->orWhere(function ($sq) {
                            $sq->whereNotNull('end_date')->where('end_date', '<', today()->toDateString());
                        });
                });
            } else {
                $query->where('status', $status);
            }
        }

        if ($search = trim((string) $request->query('search'))) {
            $query->where(function ($q) use ($search) {
                $q->where('service_name', 'like', "%{$search}%")
                    ->orWhere('category_name', 'like', "%{$search}%")
                    ->orWhere('plan_name', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%")
                            ->orWhere('sos', 'like', "%{$search}%");
                    })
                    ->orWhereHas('service', function ($sq) use ($search) {
                        $sq->where('name', 'like', "%{$search}%");
                    });
            });
        }

        $query->orderByDesc('id');

        $perPage = max(1, min((int) $request->query('per_page', 10), 100));
        $paginator = $query->paginate($perPage);

        $today = today()->toDateString();
        $stats = [
            'total' => UserService::count(),
            'active' => UserService::where('status', 'active')
                ->where(function ($q) use ($today) {
                    $q->whereNull('end_date')->orWhere('end_date', '>=', $today);
                })->count(),
            'inactive' => UserService::where('status', 'inactive')->count(),
            'pending' => UserService::where('status', 'pending')->count(),
            'expired' => UserService::where('status', 'expired')
                ->orWhere(function ($q) use ($today) {
                    $q->whereNotNull('end_date')->where('end_date', '<', $today);
                })->count(),
        ];

        return ApiResponse::success([
            'data' => $paginator->items(),
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
            'stats' => $stats,
        ], 'Assigned services retrieved successfully.');
    }

    /**
     * Store one or multiple assigned services for a user.
     */
    public function store(Request $request)
    {
        if ($denied = $this->authorizeAssignServices('create')) {
            return $denied;
        }

        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'service_ids' => ['required', 'array', 'min:1'],
            'service_ids.*' => ['integer', 'distinct', 'exists:services,id'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'status' => ['nullable', Rule::in(['active', 'inactive', 'pending', 'expired'])],
            'notes' => ['nullable', 'string', 'max:1000'],
            'custom_prices' => ['nullable', 'array'],
            'custom_prices.*.price' => ['required_with:custom_prices', 'numeric', 'min:0'],
            'custom_prices.*.gst_applicable' => ['nullable', 'boolean'],
        ], [
            'service_ids.*.distinct' => ServiceAssignmentManager::OVERLAP_MESSAGE,
        ]);

        $customPrices = $validated['custom_prices'] ?? [];

        $user = User::findOrFail($validated['user_id']);
        $serviceIds = array_unique($validated['service_ids']);
        $adminId = Auth::guard('admin')->id();

        $startDate = !empty($validated['start_date']) ? $validated['start_date'] : today()->toDateString();
        $endDate = !empty($validated['end_date']) ? $validated['end_date'] : null;
        $status = !empty($validated['status']) ? $validated['status'] : 'active';
        $notes = $validated['notes'] ?? null;

        $servicesMap = Service::with(['category', 'pricings' => fn ($q) => $q->where('status', 'active')->orderBy('sort_order', 'asc')])
            ->whereIn('id', $serviceIds)
            ->get()
            ->keyBy('id');

        $createdRecords = DB::transaction(function () use ($serviceIds, $servicesMap, $customPrices, $user, $adminId, $startDate, $endDate, $status, $notes) {
            $records = [];

            foreach ($serviceIds as $sId) {
                ServiceAssignmentManager::assertNoDateOverlap($user->id, (int) $sId, $startDate, $endDate);
                $service = $servicesMap->get($sId);
                if (! $service) {
                    continue;
                }

                $primaryPricing = $service->pricings->first();
                $customEntry = $customPrices[(string) $sId] ?? $customPrices[$sId] ?? null;
                $hasCustomPrice = is_array($customEntry) && array_key_exists('price', $customEntry);
                $customPrice = $hasCustomPrice ? round((float) $customEntry['price'], 2) : null;
                $customGstApplicable = is_array($customEntry) && array_key_exists('gst_applicable', $customEntry)
                    ? (bool) $customEntry['gst_applicable']
                    : null;
                $gstApplicable = $customGstApplicable ?? (bool) ($primaryPricing?->gst_applicable ?? true);
                $record = UserService::create([
                    'user_id' => $user->id,
                    'service_id' => $sId,
                    'service_category_id' => $service->category_id,
                    'service_pricing_id' => $primaryPricing?->id,
                    'service_name' => $service->name,
                    'category_name' => $service->category?->name,
                    'plan_name' => $primaryPricing?->name ?: ($primaryPricing?->duration ?: 'Standard'),
                    'custom_price' => $customPrice,
                    'gst_applicable' => $customGstApplicable,
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'assigned_by_admin_id' => $adminId,
                    'status' => $status,
                    'notes' => $notes,
                ]);

                $price = $customPrice ?? (float) ($primaryPricing?->price ?? $service->price ?? 0);
                ServiceAssignmentManager::createInvoiceForAssignment(
                    $record,
                    $service,
                    $primaryPricing,
                    $price,
                    $gstApplicable,
                    $adminId,
                    $notes,
                );

                $records[] = $record->load(['service', 'pricing', 'category']);
            }

            return $records;
        });

        $count = count($createdRecords);
        $message = $count === 1
            ? "1 service successfully assigned to {$user->name}."
            : "{$count} services successfully assigned to {$user->name}.";

        return ApiResponse::success([
            'count' => $count,
            'records' => $createdRecords,
        ], $message, 201);
    }

    /**
     * Display the specified assigned service.
     */
    public function show(UserService $userService)
    {
        if ($denied = $this->authorizeAssignServices('show')) {
            return $denied;
        }

        $userService->load([
            'user',
            'service.category',
            'pricing',
            'assignedByAdmin',
        ]);

        return ApiResponse::success($userService);
    }

    /**
     * Update an assigned service record (e.g. status, dates, notes).
     */
    public function update(Request $request, UserService $userService)
    {
        if ($denied = $this->authorizeAssignServices('edit')) {
            return $denied;
        }

        $validated = $request->validate([
            'status' => ['sometimes', 'required', Rule::in(['active', 'inactive', 'pending', 'expired'])],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $userService->update($validated);

        return ApiResponse::success(
            $userService->load(['user', 'service.category', 'pricing', 'assignedByAdmin']),
            'Assigned service updated successfully.'
        );
    }

    /**
     * Remove the assigned service.
     */
    public function destroy(UserService $userService)
    {
        if ($denied = $this->authorizeAssignServices('delete')) {
            return $denied;
        }

        $serviceName = $userService->service_name ?: $userService->service?->name ?: 'Service';
        $userName = $userService->user?->name ?: 'Client';

        $userService->delete();

        return ApiResponse::success(
            null,
            "{$serviceName} assignment removed from {$userName} successfully."
        );
    }

    /**
     * Search clients for Select2 dropdown combobox.
     */
    public function clients(Request $request)
    {
        $query = User::query()->select(['id', 'uuid', 'name', 'email', 'phone', 'status', 'sos', 'profile_image']);

        if ($search = trim((string) $request->query('search'))) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $limit = $search ? 100 : 300;
        $clients = $query->orderBy('name', 'asc')->limit($limit)->get();

        return ApiResponse::success($clients);
    }

    /**
     * Return active pricing services for bubble card display in the form.
     */
    public function availableServices(Request $request)
    {
        $userId = $request->integer('user_id');
        if ($userId && ! User::whereKey($userId)->exists()) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'user_id' => ['The selected client could not be found.'],
            ]);
        }
        $existingAssignments = $userId
            ? UserService::query()->where('user_id', $userId)->get(['service_id', 'end_date'])->groupBy('service_id')
            : collect();

        $availableServices = Service::where('status', 'active')
            ->whereHas('pricings', fn ($q) => $q->where('status', 'active'))
            ->with([
                'category:id,name',
                'pricings' => fn ($q) => $q->where('status', 'active')->orderBy('sort_order', 'asc')->orderBy('id', 'asc'),
            ])
            ->orderBy('sort_order', 'asc')
            ->orderBy('id', 'asc')
            ->get()
            ->map(function ($s) {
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
                    'next_available_start_date' => $userId
                        ? ServiceAssignmentManager::nextAvailableStartDate($userId, $s->id)
                        : today()->toDateString(),
                    'has_open_ended_assignment' => $userId
                        ? ($existingAssignments->get($s->id, collect())->contains(fn ($assignment) => $assignment->end_date === null))
                        : false,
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

        return ApiResponse::success($availableServices);
    }
}
