<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\View\View;

class ClientAuthController extends Controller
{
    /**
     * Generate and dispatch a 4-digit OTP to the client's email.
     */
    public function sendOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $email = strtolower(trim($validated['email']));

        $user = User::firstOrCreate(
            ['email' => $email],
            [
                'name' => ucwords(explode('@', $email)[0]),
                'password' => (string) random_int(10000000, 99999999),
                'status' => 'active',
            ]
        );

        // Generate 4-digit OTP
        $otp = sprintf('%04d', random_int(1000, 9999));

        // Store OTP in database (users table) and cache
        $user->forceFill([
            'otp' => $otp,
            'otp_expires_at' => now()->addMinutes(10),
            'otp_attempts' => 0,
        ])->save();

        Cache::put('client_otp_'.$user->id, [
            'otp' => $otp,
            'attempts' => 0,
        ], now()->addMinutes(10));

        Log::info("Client login 4-digit OTP generated for {$user->email}");

        // Dispatch OTP email to client's registered address
        app(\App\Services\AuthEmailService::class)->sendClientLoginOtp($user, $otp, 10);

        return response()->json([
            'success' => true,
            'email' => $user->email,
            'message' => 'A 4-digit verification code has been sent to your registered email address.',
        ]);
    }

    /**
     * Verify the 4-digit OTP and establish the authenticated client session.
     */
    public function verifyOtp(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'otp' => ['required', 'string', 'size:4'],
        ]);

        $email = strtolower(trim($validated['email']));
        $user = User::where('email', $email)->first();

        if (! $user) {
            return response()->json([
                'success' => false,
                'message' => 'No client account found for this email address.',
            ], 404);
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
            return response()->json([
                'success' => false,
                'message' => 'Verification code has expired. Please request a new code.',
            ], 422);
        }

        if ($expectedOtp !== trim($validated['otp'])) {
            $attempts = ($user->otp_attempts ?? 0) + 1;
            if ($attempts >= 5) {
                $user->forceFill([
                    'otp' => null,
                    'otp_expires_at' => null,
                    'otp_attempts' => 0,
                ])->save();
                Cache::forget('client_otp_'.$user->id);
                return response()->json([
                    'success' => false,
                    'message' => 'Too many failed attempts. Please request a new code.',
                ], 429);
            }

            $user->forceFill([
                'otp_attempts' => $attempts,
            ])->save();

            return response()->json([
                'success' => false,
                'message' => 'The verification code is incorrect.',
            ], 422);
        }

        // Code verified: Clear OTP from database and cache, then login client
        $token = Str::random(64);
        $user->forceFill([
            'otp' => null,
            'otp_expires_at' => null,
            'otp_attempts' => 0,
            'remember_token' => $token,
        ])->save();
        Cache::forget('client_otp_'.$user->id);
        Cache::put('client_token_'.$token, $user->id, now()->addDays(90));

        Auth::guard('web')->login($user, true);
        if ($request->hasSession()) {
            $request->session()->put('client_id', $user->id);
            $request->session()->put('client_token', $token);
            $request->session()->regenerate();
        }

        $response = response()->json([
            'success' => true,
            'message' => 'Login successful!',
            'redirect' => '/client',
            'token' => $token,
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
            ],
        ]);

        return $response->withCookie(cookie()->make('client_token', $token, 60 * 24 * 90, '/', null, false, false));
    }

    /**
     * Display the authenticated Client Dashboard.
     */
    public function dashboard(): View
    {
        $user = Auth::guard('web')->user();
        $kyc = $user ? $user->kycProfile : null;

        return view('pages.client-dashboard', [
            'user' => $user,
            'kyc' => $kyc,
        ]);
    }

    /**
     * Terminate the client session.
     */
    public function logout(Request $request): RedirectResponse
    {
        $token = $request->cookie('client_token') ?? $request->query('client_token');
        if ($token) {
            \Illuminate\Support\Facades\Cache::forget('client_token_' . $token);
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
            $request->session()->forget(['client_id', 'client_token']);
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return redirect('/')
            ->withoutCookie('client_token')
            ->with('success', 'You have been successfully logged out.');
    }
}
