<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;

class AdminViewController extends Controller
{
    /**
     * Restore Super Admin session if currently impersonating a regular admin.
     */
    protected function restoreSuperAdminIfImpersonating(Request $request): ?Admin
    {
        $isImpersonating = $request->cookie('super_admin_impersonating') === 'true'
            || ($request->hasSession() && $request->session()->get('impersonated_by_super_admin'))
            || ! empty($request->cookie('original_super_admin_token'))
            || ($request->hasSession() && ! empty($request->session()->get('original_super_admin_token')));

        if (! $isImpersonating) {
            return null;
        }

        $originalSuperAdminId = null;
        $originalSuperAdminToken = $request->cookie('original_super_admin_token')
            ?: ($request->hasSession() ? $request->session()->get('original_super_admin_token') : null);

        if ($request->hasSession()) {
            $originalSuperAdminId = $request->session()->get('original_super_admin_id');
        }

        if (! $originalSuperAdminId && $originalSuperAdminToken) {
            $originalSuperAdminId = Cache::get('admin_token_'.$originalSuperAdminToken);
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
            Cache::put('admin_token_'.$superAdminToken, $superAdmin->id, now()->addDays(90));

            if ($request->hasSession()) {
                $request->session()->forget(['impersonated_by_super_admin', 'original_super_admin_id', 'original_super_admin_token']);
                $request->session()->put('admin_id', $superAdmin->id);
                $request->session()->put('admin_token', $superAdminToken);
                Auth::guard('admin')->login($superAdmin, true);
            }

            return $superAdmin;
        }

        return null;
    }

    /**
     * Handle the secret admin login route (e.g. /R7pQmLxN2VKa).
     * Only requests matching the configured 10-character secret are served.
     */
    public function index(Request $request, string $secret, ?string $subpath = null)
    {
        $superAdminCode = (string) config('admin.route_code', 'R7pQmLxN2VKa');
        $adminCode = (string) config('admin.panel_route_code', 'XqRkPmVzNt');
        $cleanSecret = trim($secret);

        if ($this->secretsMatch($cleanSecret, $superAdminCode)) {
            // 1. If impersonating, automatically restore Super Admin session
            $restoredSuperAdmin = $this->restoreSuperAdminIfImpersonating($request);
            $authenticatedAdmin = $restoredSuperAdmin ?: Auth::guard('admin')->user();

            // 2. If an authenticated user is a regular admin (and not impersonating super admin),
            // redirect them gracefully to the regular admin portal instead of throwing a raw 403 error page.
            if ($authenticatedAdmin && ! $authenticatedAdmin->isSuperAdmin()) {
                return redirect("/{$adminCode}/dashboard");
            }

            $targetSecret = $cleanSecret;
            if (! File::exists(public_path("admin-app/{$targetSecret}.html"))) {
                $targetSecret = $superAdminCode;
            }

            $response = $this->renderAdminApp($targetSecret);
            if ($restoredSuperAdmin) {
                $superToken = $restoredSuperAdmin->remember_token;
                return $response
                    ->withCookie(cookie()->make('admin_token', $superToken, 60 * 24 * 90, '/', null, false, false))
                    ->withoutCookie('super_admin_impersonating')
                    ->withoutCookie('original_super_admin_token')
                    ->withoutCookie('original_super_admin_code');
            }

            return $response;
        }

        if ($this->secretsMatch($cleanSecret, $adminCode)) {
            $targetSecret = $cleanSecret;
            if (! File::exists(public_path("admin-app/{$targetSecret}.html"))) {
                $targetSecret = $adminCode;
            }
            return $this->renderAdminApp($targetSecret);
        }

        abort(404, 'Page not found');
    }

    /**
     * Handle authenticated direct admin routes (e.g. /dashboard, /users, /services, /blog, /blogs, etc.).
     * Strictly requires active admin authentication session.
     * Direct hits without an active admin session are rejected with 404 so admin routes remain completely concealed.
     */
    public function authenticated(Request $request)
    {
        if (! Auth::guard('admin')->check()) {
            if (Auth::guard('web')->check() || ($request->hasSession() && $request->session()->has('client_id'))) {
                return redirect('/client');
            }
            abort(404, 'Page not found');
        }

        $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));
        $adminCode = (string) config('admin.panel_route_code', env('ADMIN_PANEL_ROUTE_CODE', 'XqRkPmVzNt'));
        $admin = Auth::guard('admin')->user();

        $targetCode = ($admin && ! $admin->isSuperAdmin()) ? $adminCode : $superAdminCode;

        return $this->renderAdminApp($targetCode);
    }

    /**
     * Handle dedicated Super Admin login route (/super-admin/login).
     */
    public function superAdminLogin(Request $request)
    {
        return $this->renderAdminApp('super-admin');
    }

    /**
     * Handle dedicated Super Admin portal route (/super-admin or /super-admin/{subpath}).
     * Restricts authenticated access to accounts with 'super_admin' role.
     */
    public function superAdminIndex(Request $request, ?string $subpath = null)
    {
        if ($subpath === 'login') {
            return $this->superAdminLogin($request);
        }

        $superAdminCode = (string) config('admin.route_code', 'R7pQmLxN2VKa');
        $adminCode = (string) config('admin.panel_route_code', 'XqRkPmVzNt');

        $restoredSuperAdmin = $this->restoreSuperAdminIfImpersonating($request);
        $admin = $restoredSuperAdmin ?: Auth::guard('admin')->user();

        if ($admin && ! $admin->isSuperAdmin()) {
            return redirect("/{$adminCode}/dashboard");
        }

        $response = $this->renderAdminApp('super-admin');
        if ($restoredSuperAdmin) {
            $superToken = $restoredSuperAdmin->remember_token;
            return $response
                ->withCookie(cookie()->make('admin_token', $superToken, 60 * 24 * 90, '/', null, false, false))
                ->withoutCookie('super_admin_impersonating')
                ->withoutCookie('original_super_admin_token')
                ->withoutCookie('original_super_admin_code');
        }

        return $response;
    }

    /**
     * Render the limited regular Admin portal. Role authorization is enforced
     * by the API as well as by the authenticated frontend shell.
     */
    public function regularAdminIndex(Request $request, ?string $subpath = null)
    {
        return $this->renderAdminApp('admin-panel');
    }

    /**
     * Render the admin single-page application from static export or fallback Blade.
     */
    protected function renderAdminApp(string $secret)
    {
        $superAdminCode = (string) config('admin.route_code', 'R7pQmLxN2VKa');
        $altSuperAdminCode = str_contains($superAdminCode, 'I') ? str_replace('I', 'l', $superAdminCode) : str_replace('l', 'I', $superAdminCode);
        $adminCode = (string) config('admin.panel_route_code', 'XqRkPmVzNt');

        $candidates = [
            public_path("admin-app/{$secret}.html"),
            public_path("admin-app/" . strtolower($secret) . ".html"),
            public_path("admin-app/{$superAdminCode}.html"),
            public_path("admin-app/" . strtolower($superAdminCode) . ".html"),
            public_path("admin-app/{$altSuperAdminCode}.html"),
            public_path("admin-app/" . strtolower($altSuperAdminCode) . ".html"),
            public_path("admin-app/{$adminCode}.html"),
            public_path("admin-app/" . strtolower($adminCode) . ".html"),
            public_path('admin-app/index.html'),
            public_path('admin-app/404.html'),
        ];

        foreach ($candidates as $candidate) {
            if (File::exists($candidate)) {
                $html = File::get($candidate);

                $base = rtrim(request()->getBaseUrl(), '/');
                if ($base !== '') {
                    $html = str_replace(
                        ['"/_next/', "'/_next/", '"/branding-asset/', "'/branding-asset/"],
                        ['"' . $base . '/_next/', "'" . $base . "/_next/", '"' . $base . '/branding-asset/', "'" . $base . "/branding-asset/"],
                        $html
                    );
                }

                return response($html, 200, [
                    'Content-Type' => 'text/html; charset=UTF-8',
                    'X-Frame-Options' => 'SAMEORIGIN',
                ]);
            }
        }

        // 3. Fallback to Blade-based Admin View
        return view('admin-panel', [
            'secretCode' => $secret,
        ]);
    }

    protected function secretsMatch(string $provided, string $expected): bool
    {
        $normalize = fn (string $value) => str_replace(['l', 'L'], 'I', $value);

        return hash_equals(strtolower($normalize($expected)), strtolower($normalize($provided)));
    }
}
