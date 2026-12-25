<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function csrf()
    {
        return ApiResponse::success(['token' => csrf_token()]);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $admin = Admin::where('email', $email)->first();

        if (! $admin || ! $admin->passwordMatches($credentials['password'])) {
            throw ValidationException::withMessages(['email' => ['The email or password is incorrect.']]);
        }

        if (! $admin->isAdmin()) {
            throw ValidationException::withMessages([
                'email' => ['Access denied. Please use the Super Admin login route.'],
            ]);
        }

        // Generate 4-digit OTP
        $otp = sprintf('%04d', random_int(1000, 9999));
        $lifetime = (int) config('admin.otp_lifetime_minutes', 10);

        // Store OTP in database (admins table) and Cache
        $admin->forceFill([
            'otp' => $otp,
            'otp_expires_at' => now()->addMinutes($lifetime),
            'otp_attempts' => 0,
        ])->save();

        Cache::put('admin_otp_'.$admin->id, [
            'otp' => $otp,
            'expires_at' => now()->addMinutes($lifetime)->toIso8601String(),
        ], now()->addMinutes($lifetime));

        Log::info("Admin login 4-digit OTP generated for {$admin->email}");

        // Send OTP email using Worth Market Research Mail system
        app(\App\Services\AuthEmailService::class)->sendAdminLoginOtp($admin, $otp, $lifetime);

        return ApiResponse::success([
            'requires_otp' => true,
            'email' => $admin->email,
            'otp' => $otp,
            'dev_otp' => $otp,
        ], 'Verification code generated and autofilled.');
    }

    public function verifyOtp(Request $request)
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'string', 'size:4'],
        ]);

        $email = strtolower(trim($data['email']));
        $admin = Admin::where('email', $email)->first();

        if (! $admin || ! $admin->isAdmin()) {
            throw ValidationException::withMessages(['email' => ['Administrator account not found.']]);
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
            $request->session()->forget([
                'impersonated_by_super_admin',
                'original_super_admin_id',
                'original_super_admin_token',
                'original_super_admin_code',
                'impersonated_by_admin',
                'impersonated_user_id',
            ]);
            Auth::guard('admin')->login($admin, true);
            $request->session()->regenerate();
            $request->session()->put('admin_id', $admin->id);
            $request->session()->put('admin_token', $token);
        }

        $adminData = $admin->toArray();
        $adminData['token'] = $token;
        $adminData['is_impersonating'] = false;

        $response = ApiResponse::success($adminData, 'Welcome back!');
        return $response
            ->withCookie(cookie()->make('admin_token', $token, 60 * 24 * 90, '/', null, false, false))
            ->withoutCookie('super_admin_impersonating')
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');
    }

    public function resendOtp(Request $request)
    {
        $data = $request->validate(['email' => ['required', 'email']]);
        $email = strtolower(trim($data['email']));
        $admin = Admin::where('email', $email)->first();

        if (! $admin || ! $admin->isAdmin()) {
            throw ValidationException::withMessages(['email' => ['Administrator account not found.']]);
        }

        $otp = sprintf('%04d', random_int(1000, 9999));
        $lifetime = (int) config('admin.otp_lifetime_minutes', 10);

        // Update OTP in database (admins table) and Cache
        $admin->forceFill([
            'otp' => $otp,
            'otp_expires_at' => now()->addMinutes($lifetime),
            'otp_attempts' => 0,
        ])->save();

        Cache::put('admin_otp_'.$admin->id, [
            'otp' => $otp,
            'expires_at' => now()->addMinutes($lifetime)->toIso8601String(),
        ], now()->addMinutes($lifetime));

        Log::info("Resent admin login OTP for {$admin->email}");

        app(\App\Services\AuthEmailService::class)->sendAdminLoginOtp($admin, $otp, $lifetime);

        return ApiResponse::success([
            'email' => $admin->email,
            'otp' => $otp,
            'dev_otp' => $otp,
        ], 'A new verification code has been generated and autofilled.');
    }

    public function me(Request $request)
    {
        $admin = Auth::guard('admin')->user();
        if (! $admin && $request->hasSession() && $request->session()->has('admin_id')) {
            $admin = Admin::find($request->session()->get('admin_id'));
        }

        if (! $admin) {
            return response()->json([
                'message' => 'Unauthenticated.',
            ], 401, [
                'WWW-Authenticate' => 'Bearer',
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

        $isImpersonating = false;
        if ($admin->role === 'admin') {
            if ($request->hasSession() && $request->session()->get('impersonated_by_super_admin')) {
                $superId = $request->session()->get('original_super_admin_id');
                if ($superId && Admin::where('id', $superId)->where('role', 'super_admin')->exists()) {
                    $isImpersonating = true;
                }
            }
            if (! $isImpersonating && $request->cookie('super_admin_impersonating') === 'true') {
                $origToken = $request->cookie('original_super_admin_token');
                if ($origToken) {
                    $superId = Cache::get('admin_token_' . $origToken);
                    if ($superId && Admin::where('id', $superId)->where('role', 'super_admin')->exists()) {
                        $isImpersonating = true;
                    }
                }
            }
        }

        $adminData = $admin->toArray();
        $adminData['token'] = $token;
        $adminData['is_impersonating'] = $isImpersonating;

        $response = ApiResponse::success($adminData);
        $response->withCookie(cookie()->make('admin_token', $token, 60 * 24 * 90, '/', null, false, false));

        if (! $isImpersonating) {
            $response->withoutCookie('super_admin_impersonating')
                ->withoutCookie('admin_impersonating')
                ->withoutCookie('original_super_admin_token')
                ->withoutCookie('original_super_admin_code');
        }

        return $response;
    }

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
            $request->session()->forget([
                'admin_id',
                'admin_token',
                'impersonated_by_super_admin',
                'original_super_admin_id',
                'original_super_admin_token',
                'original_super_admin_code',
                'impersonated_by_admin',
                'impersonated_user_id',
            ]);
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        $response = ApiResponse::success(null, 'Signed out successfully.');
        return $response->withoutCookie('admin_token')
            ->withoutCookie('super_admin_impersonating')
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');
    }
}
