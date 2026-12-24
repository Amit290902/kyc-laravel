<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SuperAdminAuthController extends Controller
{
    public function csrf()
    {
        return ApiResponse::success(['token' => csrf_token()]);
    }

    /**
     * Authenticate Super Admin with email + password and dispatch 4-digit OTP to developer email.
     */
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $admin = Admin::where('email', $email)->first();
        if (! $admin && in_array($email, ['worthmarketresearch@gmail.com', 'superadmin@worthmarketresearch.in'])) {
            $admin = Admin::where('role', 'super_admin')->first();
        }

        if (! $admin || ! $admin->passwordMatches($credentials['password'])) {
            throw ValidationException::withMessages(['email' => ['The email or password is incorrect.']]);
        }

        if (! $admin->isSuperAdmin()) {
            throw ValidationException::withMessages([
                'email' => ['Access denied. Only Super Admin accounts can access this portal.'],
            ]);
        }

        // Generate 4-digit OTP
        $otp = sprintf('%04d', random_int(1000, 9999));
        $lifetime = (int) config('admin.otp_lifetime_minutes', 10);

        // Store OTP in database and Cache
        $admin->forceFill([
            'otp' => $otp,
            'otp_expires_at' => now()->addMinutes($lifetime),
            'otp_attempts' => 0,
        ])->save();

        Cache::put('admin_otp_'.$admin->id, [
            'otp' => $otp,
            'expires_at' => now()->addMinutes($lifetime)->toIso8601String(),
        ], now()->addMinutes($lifetime));

        Log::info("Super Admin login 4-digit OTP generated for account {$admin->email}");

        // Send OTP email using Worth Market Research Mail system (routed to SUPER_ADMIN_OTP_EMAIL)
        try {
            app(\App\Services\AuthEmailService::class)->sendAdminLoginOtp($admin, $otp, $lifetime);
        } catch (\Throwable $e) {
            Log::warning('Super Admin OTP email delivery skipped: '.$e->getMessage());
        }

        return ApiResponse::success([
            'requires_otp' => true,
            'email' => $admin->email,
            'otp' => $otp,
            'dev_otp' => $otp,
        ], 'Verification code generated and autofilled.');
    }

    /**
     * Verify the manually entered 4-digit OTP for Super Admin.
     */
    public function verifyOtp(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'string', 'size:4'],
        ]);

        $email = strtolower(trim($data['email']));
        $admin = Admin::where('email', $email)->first();
        if (! $admin && in_array($email, ['worthmarketresearch@gmail.com', 'superadmin@worthmarketresearch.in'])) {
            $admin = Admin::where('role', 'super_admin')->first();
        }

        if (! $admin || ! $admin->isSuperAdmin()) {
            throw ValidationException::withMessages(['email' => ['Super Administrator account not found.']]);
        }

        if (! $admin->otp || ! $admin->otp_expires_at || now()->greaterThan($admin->otp_expires_at)) {
            throw ValidationException::withMessages(['otp' => ['Verification code has expired. Please request a new code.']]);
        }

        if ($admin->otp !== trim($data['otp'])) {
            $attempts = ($admin->otp_attempts ?? 0) + 1;
            if ($attempts >= 5) {
                $admin->forceFill([
                    'otp' => null,
                    'otp_expires_at' => null,
                    'otp_attempts' => 0,
                ])->save();
                Cache::forget('admin_otp_'.$admin->id);
                throw ValidationException::withMessages(['otp' => ['Too many failed attempts. Please request a new code.']]);
            }

            $admin->forceFill([
                'otp_attempts' => $attempts,
            ])->save();

            throw ValidationException::withMessages(['otp' => ['The verification code is incorrect.']]);
        }

        // Code verified: Clear OTP from database and Cache
        $admin->forceFill([
            'otp' => null,
            'otp_expires_at' => null,
            'otp_attempts' => 0,
        ])->save();
        Cache::forget('admin_otp_'.$admin->id);

        $token = Str::random(64);
        $admin->forceFill(['remember_token' => $token])->save();
        Cache::put('admin_token_'.$token, $admin->id, now()->addDays(90));

        Auth::guard('admin')->setUser($admin);
        Auth::shouldUse('admin');
        $request->setUserResolver(fn ($guard = null) => $admin);

        if ($request->hasSession()) {
            Auth::guard('admin')->login($admin, true);
            $request->session()->regenerate();
            $request->session()->put('admin_id', $admin->id);
            $request->session()->put('admin_token', $token);
        }

        $adminData = $admin->toArray();
        $adminData['token'] = $token;

        $response = ApiResponse::success($adminData, 'Welcome back Super Admin!');
        return $response->withCookie(cookie()->make('admin_token', $token, 60 * 24 * 90, '/', null, false, false));
    }

    /**
     * Resend 4-digit OTP for Super Admin.
     */
    public function resendOtp(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $email = strtolower(trim($data['email']));
        $admin = Admin::where('email', $email)->first();
        if (! $admin && in_array($email, ['worthmarketresearch@gmail.com', 'superadmin@worthmarketresearch.in'])) {
            $admin = Admin::where('role', 'super_admin')->first();
        }

        if (! $admin || ! $admin->isSuperAdmin()) {
            throw ValidationException::withMessages(['email' => ['Super Administrator account not found.']]);
        }

        $otp = sprintf('%04d', random_int(1000, 9999));
        $lifetime = (int) config('admin.otp_lifetime_minutes', 10);

        // Update OTP in database and Cache
        $admin->forceFill([
            'otp' => $otp,
            'otp_expires_at' => now()->addMinutes($lifetime),
            'otp_attempts' => 0,
        ])->save();

        Cache::put('admin_otp_'.$admin->id, [
            'otp' => $otp,
            'expires_at' => now()->addMinutes($lifetime)->toIso8601String(),
        ], now()->addMinutes($lifetime));

        Log::info("Resent Super Admin login OTP for {$admin->email}");

        try {
            app(\App\Services\AuthEmailService::class)->sendAdminLoginOtp($admin, $otp, $lifetime);
        } catch (\Throwable $e) {
            Log::warning('Super Admin resend OTP email delivery skipped: '.$e->getMessage());
        }

        return ApiResponse::success([
            'email' => $admin->email,
            'otp' => $otp,
        ], 'A new verification code has been generated and autofilled.');
    }

    /**
     * Get current authenticated Super Admin profile.
     */
    public function me(Request $request)
    {
        $admin = Auth::guard('admin')->user();
        if (! $admin && $request->hasSession() && $request->session()->has('admin_id')) {
            $admin = Admin::find($request->session()->get('admin_id'));
        }

        if (! $admin || ! $admin->isSuperAdmin()) {
            return response()->json([
                'message' => 'Forbidden. Super Admin access required.',
            ], 403, [
                'Content-Type' => 'application/json',
            ]);
        }

        $token = $request->hasSession() ? $request->session()->get('admin_token') : null;
        if (! $token) {
            $token = $admin->remember_token;
        }
        if (! $token) {
            $token = Str::random(64);
            $admin->forceFill(['remember_token' => $token])->save();
            Cache::put('admin_token_'.$token, $admin->id, now()->addDays(90));
            if ($request->hasSession()) {
                $request->session()->put('admin_token', $token);
            }
        }

        $adminData = $admin->toArray();
        $adminData['token'] = $token;
        $adminData['is_impersonating'] = false;

        $response = ApiResponse::success($adminData);
        return $response
            ->withCookie(cookie()->make('admin_token', $token, 60 * 24 * 90, '/', null, false, false))
            ->withoutCookie('super_admin_impersonating')
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');
    }

    /**
     * Log out Super Admin.
     */
    public function logout(Request $request)
    {
        $token = $request->bearerToken()
            ?? $request->header('X-Admin-Token')
            ?? $request->query('admin_token')
            ?? $request->query('token')
            ?? $request->cookie('admin_token');

        if (! $token) {
            $authHeader = $request->header('Authorization')
                ?? $request->server('HTTP_AUTHORIZATION')
                ?? $request->server('REDIRECT_HTTP_AUTHORIZATION')
                ?? '';

            if (is_string($authHeader) && preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
                $token = $matches[1];
            }
        }

        if ($token) {
            Cache::forget('admin_token_'.$token);
            try {
                Admin::where('remember_token', $token)->update(['remember_token' => null]);
            } catch (\Throwable $e) {}
        }

        if ($admin = Auth::guard('admin')->user()) {
            try {
                $admin->forceFill(['remember_token' => null])->save();
            } catch (\Throwable $e) {}
        }

        Auth::guard('admin')->logout();
        if ($request->hasSession()) {
            $request->session()->forget(['admin_id', 'admin_token']);
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        $response = ApiResponse::success(null, 'Signed out successfully.');
        return $response->withoutCookie('admin_token');
    }
}
