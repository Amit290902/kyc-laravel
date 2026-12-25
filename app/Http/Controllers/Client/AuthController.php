<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Client\Concerns\InteractsWithClientRecords;
use App\Http\Controllers\Controller;
use App\Models\ClientNotification;
use App\Models\DeviceNotificationToken;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    use InteractsWithClientRecords;

    /**
     * Provide CSRF token for secure client actions.
     */
    public function csrf(): JsonResponse
    {
        return ApiResponse::success(['token' => csrf_token()]);
    }

    /**
     * Client Registration API for Mobile App (Flutter) and Web.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['required', 'string', 'digits:10'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
            'password_confirmation' => ['required', 'string'],
        ], [
            'email.unique' => 'An account with this email address already exists.',
            'password.confirmed' => 'The password confirmation does not match.',
            'password.min' => 'Password must be at least 6 characters.',
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::create([
            'name' => trim($validated['name']),
            'email' => $email,
            'phone' => trim($validated['phone']),
            'password' => $validated['password'],
            'status' => 'active',
        ]);

        $token = Str::random(64);
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_'.$token, $user->id, now()->addDays(90));

        Auth::guard('web')->setUser($user);
        if ($request->hasSession()) {
            $request->session()->forget([
                'impersonated_by_admin',
                'impersonated_by_super_admin',
                'impersonated_user_id',
                'original_super_admin_id',
                'original_super_admin_token',
                'original_super_admin_code',
            ]);
            Auth::guard('web')->login($user, true);
        }

        // Welcome onsite notification
        ClientNotification::create([
            'user_id' => $user->id,
            'type' => 'welcome',
            'title' => 'Welcome to Worth Market Research!',
            'message' => 'Your trading account has been registered successfully. Please submit your KYC to activate advisory channels.',
            'link' => '/client/kyc',
        ]);

        // Send welcome email if configured
        try {
            app(\App\Services\AuthEmailService::class)->sendWelcomeClient($user, $validated['password'], url('/client/login'));
        } catch (\Throwable $e) {
            Log::warning('Welcome email dispatch skipped: ' . $e->getMessage());
        }

        return ApiResponse::success([
            'id' => $user->id,
            'uuid' => $user->uuid,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'status' => $user->status,
            'profile_image' => $user->profile_image,
            'profile_image_url' => $user->profile_image ? url('api/client/profile/image') : null,
            'kyc' => null,
            'token' => $token,
            'token_type' => 'Bearer',
            'is_impersonating' => false,
            'created_at' => $user->created_at?->toIso8601String(),
        ], 'Registration successful! Welcome to your trading account.', 201)
            ->withCookie(cookie()->make('client_token', $token, 60 * 24 * 90, '/', null, false, false))
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('super_admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');
    }

    /**
     * Direct Client Login (Email + Password -> Bearer Token) for Flutter / Mobile App.
     */
    public function directLogin(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $user = User::where('email', $email)->first();

        if (! $user || ! hash_equals((string) $user->password, (string) $credentials['password'])) {
            throw ValidationException::withMessages([
                'email' => ['The email or password entered is incorrect.'],
            ]);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
            ], 403);
        }

        $token = Str::random(64);
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_'.$token, $user->id, now()->addDays(90));

        Auth::guard('web')->setUser($user);
        if ($request->hasSession()) {
            $request->session()->forget([
                'impersonated_by_admin',
                'impersonated_by_super_admin',
                'impersonated_user_id',
                'original_super_admin_id',
                'original_super_admin_token',
                'original_super_admin_code',
            ]);
            Auth::guard('web')->login($user, true);
        }

        $this->syncUserRecords($user);

        return ApiResponse::success([
            'id' => $user->id,
            'uuid' => $user->uuid,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'status' => $user->status,
            'profile_image' => $user->profile_image,
            'profile_image_url' => $user->profile_image ? url('api/client/profile/image') : null,
            'kyc' => $user->kycProfile ? array_merge($user->kycProfile->toArray(), $this->formatKycDocuments($user->kycProfile, $user) ?: []) : null,
            'mitc' => $user->mitcProfile,
            'has_kyc' => (bool) $user->kycProfile,
            'has_mitc' => (bool) $user->mitcProfile,
            'kyc_status' => $user->kycProfile?->verification_status ?? 'not_submitted',
            'mitc_status' => $user->mitcProfile?->verification_status ?? 'not_submitted',
            'token' => $token,
            'token_type' => 'Bearer',
            'is_impersonating' => false,
            'created_at' => $user->created_at?->toIso8601String(),
        ], 'Login successful! Welcome to your Client Portal.')
            ->withCookie(cookie()->make('client_token', $token, 60 * 24 * 90, '/', null, false, false))
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('super_admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');
    }

    /**
     * Client Login: Step 1 (Email & Password -> 4-digit OTP or Direct Token).
     */
    public function login(Request $request): JsonResponse
    {
        if ($request->boolean('direct') || $request->boolean('direct_login') || $request->input('login_type') === 'direct') {
            return $this->directLogin($request);
        }

        // OTP flow temporarily disabled: directly log in with email & password
        return $this->directLogin($request);

        /*
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:4'],
        ]);

        $email = strtolower(trim($credentials['email']));
        $user = User::where('email', $email)->first();

        if (! $user || ! hash_equals((string) $user->password, (string) $credentials['password'])) {
            throw ValidationException::withMessages([
                'email' => ['The email or password entered is incorrect.'],
            ]);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
            ], 403);
        }

        // Generate 4-digit OTP
        $otp = sprintf('%04d', random_int(1000, 9999));

        $user->forceFill([
            'otp' => $otp,
            'otp_expires_at' => now()->addMinutes(10),
            'otp_attempts' => 0,
        ])->save();

        Cache::put('client_otp_'.$user->id, [
            'otp' => $otp,
            'attempts' => 0,
        ], now()->addMinutes(10));

        Log::info("Client Portal 4-digit OTP generated for {$user->email}");

        app(\App\Services\AuthEmailService::class)->sendClientLoginOtp($user, $otp, 10);

        return ApiResponse::success([
            'requires_otp' => true,
            'email' => $user->email,
        ], 'Verification code sent to your registered email address. Please verify to enter.');
        */
    }

    /**
     * Client Login: Request / Send 4-digit OTP to registered email.
     */
    public function sendOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if (! $user) {
            throw ValidationException::withMessages(['email' => ['No client account found for this email address.']]);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
            ], 403);
        }

        $otp = sprintf('%04d', random_int(1000, 9999));

        $user->forceFill([
            'otp' => $otp,
            'otp_expires_at' => now()->addMinutes(10),
            'otp_attempts' => 0,
        ])->save();

        Cache::put('client_otp_'.$user->id, [
            'otp' => $otp,
            'attempts' => 0,
        ], now()->addMinutes(10));

        Log::info("Client 4-digit login OTP generated for {$user->email}");

        app(\App\Services\AuthEmailService::class)->sendClientLoginOtp($user, $otp, 10);

        return ApiResponse::success([
            'requires_otp' => true,
            'email' => $user->email,
        ], 'A 4-digit verification code has been dispatched to your registered email address.');
    }

    /**
     * Client Login: Step 2 (Verify 4-digit OTP).
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'string', 'size:4'],
        ]);

        $email = strtolower(trim($data['email']));
        $user = User::where('email', $email)->first();

        if (! $user) {
            throw ValidationException::withMessages(['email' => ['Client account not found.']]);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
            ], 403);
        }

        $cached = Cache::get('client_otp_'.$user->id);
        $expectedOtp = $user->otp ?? ($cached['otp'] ?? null);
        $isExpired = false;
        if ($user->otp) {
            $isExpired = ! $user->otp_expires_at || now()->greaterThan($user->otp_expires_at);
        } else {
            $isExpired = empty($cached['otp']);
        }

        if (! $expectedOtp || $isExpired) {
            throw ValidationException::withMessages(['otp' => ['Verification code has expired. Please request a new code.']]);
        }

        if ($expectedOtp !== trim($data['otp'])) {
            $attempts = ($user->otp_attempts ?? 0) + 1;
            if ($attempts >= 5) {
                $user->forceFill([
                    'otp' => null,
                    'otp_expires_at' => null,
                    'otp_attempts' => 0,
                ])->save();
                Cache::forget('client_otp_'.$user->id);
                throw ValidationException::withMessages(['otp' => ['Too many failed attempts. Please request a new code.']]);
            }

            $user->forceFill([
                'otp_attempts' => $attempts,
            ])->save();

            throw ValidationException::withMessages(['otp' => ['The verification code is incorrect.']]);
        }

        // Code verified: Clear OTP from database and cache
        $user->forceFill([
            'otp' => null,
            'otp_expires_at' => null,
            'otp_attempts' => 0,
        ])->save();
        Cache::forget('client_otp_'.$user->id);

        $token = Str::random(64);
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_'.$token, $user->id, now()->addDays(90));

        Auth::guard('web')->login($user, true);
        if ($request->hasSession()) {
            $request->session()->forget([
                'impersonated_by_admin',
                'impersonated_by_super_admin',
                'impersonated_user_id',
                'original_super_admin_id',
                'original_super_admin_token',
                'original_super_admin_code',
            ]);
            $request->session()->regenerate();
        }

        $this->syncUserRecords($user);

        return ApiResponse::success([
            'id' => $user->id,
            'uuid' => $user->uuid,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'status' => $user->status,
            'profile_image' => $user->profile_image,
            'kyc' => $user->kycProfile ? array_merge($user->kycProfile->toArray(), $this->formatKycDocuments($user->kycProfile, $user) ?: []) : null,
            'mitc' => $user->mitcProfile,
            'has_kyc' => (bool) $user->kycProfile,
            'has_mitc' => (bool) $user->mitcProfile,
            'kyc_status' => $user->kycProfile?->verification_status ?? 'not_submitted',
            'mitc_status' => $user->mitcProfile?->verification_status ?? 'not_submitted',
            'token' => $token,
            'token_type' => 'Bearer',
            'is_impersonating' => false,
            'created_at' => $user->created_at?->toIso8601String(),
        ], 'Login successful! Welcome to your Client Portal.')
            ->withCookie(cookie()->make('client_token', $token, 60 * 24 * 90, '/', null, false, false))
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('super_admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');
    }

    /**
     * Resend 4-digit OTP.
     */
    public function resendOtp(Request $request): JsonResponse
    {
        $validated = $request->validate(['email' => ['required', 'email']]);
        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if (! $user) {
            throw ValidationException::withMessages(['email' => ['Account not found.']]);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
            ], 403);
        }

        $otp = sprintf('%04d', random_int(1000, 9999));

        $user->forceFill([
            'otp' => $otp,
            'otp_expires_at' => now()->addMinutes(10),
            'otp_attempts' => 0,
        ])->save();

        Log::info("Resent Client OTP for {$user->email}");

        app(\App\Services\AuthEmailService::class)->sendClientLoginOtp($user, $otp, 10);

        return ApiResponse::success([
            'requires_otp' => true,
            'email' => $user->email,
        ], 'A fresh 4-digit verification code has been dispatched to your registered email address.');
    }

    /**
     * Terminate client session / token.
     */
    public function logout(Request $request): JsonResponse
    {
        $deviceId = trim((string) $request->input('device_id', ''));
        $platform = strtolower(trim((string) $request->input('platform', '')));
        if ($user = Auth::guard('web')->user()) {
            $deviceQuery = DeviceNotificationToken::where('user_id', $user->id);
            if ($deviceId !== '') {
                $deviceQuery->where('device_id', $deviceId);
                if (in_array($platform, ['android', 'ios', 'web'], true)) {
                    $deviceQuery->where('platform', $platform);
                }
                $deviceQuery->delete();
            } elseif ($request->filled('fcm_token')) {
                $deviceQuery->where('token_hash', hash('sha256', trim((string) $request->input('fcm_token'))))->delete();
            }
        }

        $token = $request->bearerToken()
            ?? $request->header('X-Client-Token')
            ?? $request->query('client_token')
            ?? $request->cookie('client_token')
            ?? $request->input('token');

        if ($token) {
            Cache::forget('client_token_'.$token);
            try {
                User::where('remember_token', $token)->update(['remember_token' => null]);
            } catch (\Throwable $e) {}
        }

        if ($user = Auth::guard('web')->user()) {
            try {
                $user->forceFill(['remember_token' => null])->save();
            } catch (\Throwable $e) {}
        }

        Auth::guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->forget([
                'client_id',
                'client_token',
                'impersonated_by_admin',
                'impersonated_by_super_admin',
                'impersonated_user_id',
                'original_super_admin_id',
                'original_super_admin_token',
                'original_super_admin_code',
            ]);
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return ApiResponse::success(null, 'Logged out successfully.')
            ->withoutCookie('client_token')
            ->withoutCookie('admin_impersonating')
            ->withoutCookie('super_admin_impersonating')
            ->withoutCookie('original_super_admin_token')
            ->withoutCookie('original_super_admin_code');
    }
}
