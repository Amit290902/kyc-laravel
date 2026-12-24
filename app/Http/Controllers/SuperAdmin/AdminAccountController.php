<?php

namespace App\Http\Controllers\SuperAdmin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class AdminAccountController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Admin::query()
            ->where('role', '!=', 'super_admin')
            ->latest('id');

        if ($search = trim((string) $request->query('search'))) {
            $query->where(fn ($builder) => $builder->where('name', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%"));
        }

        return response()->json($query->paginate(min(max((int) $request->query('per_page', 15), 5), 100)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:admins,email'],
            'password' => ['required', 'string', 'min:8', 'max:72'],
        ]);

        $admin = Admin::create([...$validated, 'email' => strtolower(trim($validated['email'])), 'role' => 'admin']);

        return ApiResponse::success($admin, 'Admin account created successfully.');
    }

    public function update(Request $request, Admin $adminAccount): JsonResponse
    {
        if ($adminAccount->isSuperAdmin()) {
            return response()->json(['message' => 'The Super Admin account cannot be changed here.'], 422);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', Rule::unique('admins', 'email')->ignore($adminAccount->id)],
            'password' => ['nullable', 'string', 'min:8', 'max:72'],
        ]);

        if (empty($validated['password'])) {
            unset($validated['password']);
        }
        $adminAccount->update([...$validated, 'email' => strtolower(trim($validated['email'])), 'role' => 'admin']);

        return ApiResponse::success($adminAccount->fresh(), 'Admin account updated successfully.');
    }

    public function show(Admin $adminAccount): JsonResponse
    {
        return ApiResponse::success($adminAccount);
    }

    public function destroy(Admin $adminAccount): JsonResponse
    {
        if ($adminAccount->isSuperAdmin()) {
            return response()->json(['message' => 'The Super Admin account cannot be deleted.'], 422);
        }

        $adminAccount->delete();

        return ApiResponse::success(null, 'Admin account deleted successfully.');
    }

    public function loginAs(Request $request, Admin $adminAccount): JsonResponse
    {
        /** @var Admin|null $superAdmin */
        $superAdmin = Auth::guard('admin')->user();
        if (! $superAdmin || ! $superAdmin->isSuperAdmin()) {
            return response()->json(['message' => 'Unauthorized. Only Super Admin can impersonate.'], 403);
        }

        if ($adminAccount->isSuperAdmin()) {
            return response()->json(['message' => 'Cannot impersonate another Super Admin account.'], 422);
        }

        $targetToken = $adminAccount->remember_token;
        if (! $targetToken || strlen($targetToken) < 20) {
            $targetToken = \Illuminate\Support\Str::random(64);
            $adminAccount->forceFill(['remember_token' => $targetToken])->save();
        }
        \Illuminate\Support\Facades\Cache::put('admin_token_' . $targetToken, $adminAccount->id, now()->addDays(90));

        $superAdminToken = $superAdmin->remember_token;
        if (! $superAdminToken || strlen($superAdminToken) < 20) {
            $superAdminToken = \Illuminate\Support\Str::random(64);
            $superAdmin->forceFill(['remember_token' => $superAdminToken])->save();
        }
        \Illuminate\Support\Facades\Cache::put('admin_token_' . $superAdminToken, $superAdmin->id, now()->addDays(90));

        if ($request->hasSession()) {
            $request->session()->put('impersonated_by_super_admin', true);
            $request->session()->put('original_super_admin_id', $superAdmin->id);
            $request->session()->put('original_super_admin_token', $superAdminToken);
            $request->session()->put('admin_id', $adminAccount->id);
            $request->session()->put('admin_token', $targetToken);
            Auth::guard('admin')->login($adminAccount, true);
        }

        $regularAdminCode = (string) config('admin.panel_route_code', env('ADMIN_PANEL_ROUTE_CODE', 'XqRkPmVzNt'));
        $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));

        $response = ApiResponse::success([
            'token' => $targetToken,
            'super_admin_token' => $superAdminToken,
            'super_admin_code' => $superAdminCode,
            'admin' => [
                'id' => $adminAccount->id,
                'name' => $adminAccount->name,
                'email' => $adminAccount->email,
                'role' => $adminAccount->role,
            ],
            'redirect' => "/{$regularAdminCode}/dashboard",
        ], "Logged in as {$adminAccount->name}. Redirecting to Admin Panel...");

        return $response
            ->withCookie(cookie()->make('admin_token', $targetToken, 60 * 24 * 90, '/', null, false, false))
            ->withCookie(cookie()->make('super_admin_impersonating', 'true', 60 * 24 * 90, '/', null, false, false))
            ->withCookie(cookie()->make('original_super_admin_token', $superAdminToken, 60 * 24 * 90, '/', null, false, false))
            ->withCookie(cookie()->make('original_super_admin_code', $superAdminCode, 60 * 24 * 90, '/', null, false, false));
    }

    public function exitImpersonate(Request $request): JsonResponse
    {
        $originalSuperAdminId = null;
        $originalSuperAdminToken = $request->cookie('original_super_admin_token')
            ?? $request->header('X-Original-Super-Admin-Token')
            ?? $request->input('original_super_admin_token');

        if ($request->hasSession()) {
            $originalSuperAdminId = $request->session()->get('original_super_admin_id');
            $originalSuperAdminToken = $originalSuperAdminToken ?: $request->session()->get('original_super_admin_token');
            $request->session()->forget(['impersonated_by_super_admin', 'original_super_admin_id', 'original_super_admin_token']);
        }

        if (! $originalSuperAdminId && $originalSuperAdminToken) {
            $originalSuperAdminId = \Illuminate\Support\Facades\Cache::get('admin_token_' . $originalSuperAdminToken);
        }

        $superAdmin = $originalSuperAdminId ? Admin::find($originalSuperAdminId) : null;
        if (! $superAdmin || ! $superAdmin->isSuperAdmin()) {
            $superAdmin = Admin::where('role', 'super_admin')->first();
        }

        if ($superAdmin) {
            $superAdminToken = $superAdmin->remember_token ?: \Illuminate\Support\Str::random(64);
            if ($superAdmin->remember_token !== $superAdminToken) {
                $superAdmin->forceFill(['remember_token' => $superAdminToken])->save();
            }
            \Illuminate\Support\Facades\Cache::put('admin_token_' . $superAdminToken, $superAdmin->id, now()->addDays(90));

            if ($request->hasSession()) {
                $request->session()->put('admin_id', $superAdmin->id);
                $request->session()->put('admin_token', $superAdminToken);
                Auth::guard('admin')->login($superAdmin, true);
            }

            $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));

            $response = ApiResponse::success([
                'token' => $superAdminToken,
                'redirect' => "/{$superAdminCode}/dashboard",
                'admin' => $superAdmin,
            ], 'Exited admin impersonation. Returning to Super Admin Panel...');

            return $response
                ->withCookie(cookie()->make('admin_token', $superAdminToken, 60 * 24 * 90, '/', null, false, false))
                ->withoutCookie('super_admin_impersonating')
                ->withoutCookie('original_super_admin_token')
                ->withoutCookie('original_super_admin_code');
        }

        return response()->json(['message' => 'Super Admin session not found.'], 404);
    }

    public function exitImpersonateWeb(Request $request)
    {
        $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));

        $originalSuperAdminId = null;
        $originalSuperAdminToken = $request->cookie('original_super_admin_token');

        if ($request->hasSession()) {
            $originalSuperAdminId = $request->session()->get('original_super_admin_id');
            $originalSuperAdminToken = $originalSuperAdminToken ?: $request->session()->get('original_super_admin_token');
            $request->session()->forget(['impersonated_by_super_admin', 'original_super_admin_id', 'original_super_admin_token']);
        }

        if (! $originalSuperAdminId && $originalSuperAdminToken) {
            $originalSuperAdminId = \Illuminate\Support\Facades\Cache::get('admin_token_' . $originalSuperAdminToken);
        }

        $superAdmin = $originalSuperAdminId ? Admin::find($originalSuperAdminId) : null;
        if (! $superAdmin || ! $superAdmin->isSuperAdmin()) {
            $superAdmin = Admin::where('role', 'super_admin')->first();
        }

        if ($superAdmin) {
            $superAdminToken = $superAdmin->remember_token ?: \Illuminate\Support\Str::random(64);
            if ($superAdmin->remember_token !== $superAdminToken) {
                $superAdmin->forceFill(['remember_token' => $superAdminToken])->save();
            }
            \Illuminate\Support\Facades\Cache::put('admin_token_' . $superAdminToken, $superAdmin->id, now()->addDays(90));

            if ($request->hasSession()) {
                $request->session()->put('admin_id', $superAdmin->id);
                $request->session()->put('admin_token', $superAdminToken);
                Auth::guard('admin')->login($superAdmin, true);
            }

            return redirect("/{$superAdminCode}/dashboard")
                ->withCookie(cookie()->make('admin_token', $superAdminToken, 60 * 24 * 90, '/', null, false, false))
                ->withoutCookie('super_admin_impersonating')
                ->withoutCookie('original_super_admin_token')
                ->withoutCookie('original_super_admin_code');
        }

        return redirect("/{$superAdminCode}/dashboard");
    }

    public function getPermissions(Admin $adminAccount): JsonResponse
    {
        return ApiResponse::success([
            'admin_id' => $adminAccount->id,
            'name' => $adminAccount->name,
            'email' => $adminAccount->email,
            'role' => $adminAccount->role,
            'permissions' => $adminAccount->permissions ?? (object) [],
        ]);
    }

    public function updatePermissions(Request $request, Admin $adminAccount): JsonResponse
    {
        if ($adminAccount->isSuperAdmin()) {
            return response()->json(['message' => 'Cannot alter permissions of a Super Admin account.'], 422);
        }

        $validated = $request->validate([
            'permissions' => ['required', 'array'],
        ]);

        $adminAccount->forceFill([
            'permissions' => $validated['permissions'],
        ])->save();

        return ApiResponse::success([
            'admin_id' => $adminAccount->id,
            'permissions' => $adminAccount->permissions,
        ], 'Permissions updated successfully.');
    }
}
