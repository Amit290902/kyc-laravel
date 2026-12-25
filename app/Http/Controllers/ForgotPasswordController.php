<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\User;
use App\Services\AuthEmailService;
use App\Support\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\View\View;

class ForgotPasswordController extends Controller
{
    public function __construct(
        protected AuthEmailService $emailService
    ) {}

    /**
     * Display the Forgot Password page.
     */
    public function showForgotPassword(): View
    {
        return view('pages.forgot-password');
    }

    /**
     * Send password reset link to user's registered email address.
     */
    public function sendResetLinkEmail(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
        ]);

        $email = strtolower(trim($validated['email']));

        // Check user or admin
        $user = User::where('email', $email)->first();
        $admin = Admin::where('email', $email)->first();

        if ($user && $user->status !== 'active') {
            if ($request->wantsJson() || $request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
                ], 403);
            }
        }

        if ($user || $admin) {
            $recipientName = $user?->name ?? $admin?->name ?? 'Valued User';

            // Generate unique 64-char cryptographically secure reset token
            $token = Str::random(64);

            // Store token in password_reset_tokens table with current timestamp
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $email],
                [
                    'token' => $token,
                    'created_at' => now(),
                ]
            );

            // Dispatch 5-minute validity reset link email
            $this->emailService->sendPasswordReset(
                email: $email,
                token: $token,
                name: $recipientName,
                validityMinutes: 5
            );
        }

        $msg = 'If your email is registered in our records, a secure password reset link has been dispatched. It will expire in exactly 5 minutes.';

        if ($request->expectsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'message' => $msg,
            ]);
        }

        return back()->with('status', $msg);
    }

    /**
     * Display the Password Reset Page.
     */
    public function showResetForm(Request $request, string $token): View
    {
        $record = DB::table('password_reset_tokens')->where('token', $token)->first();

        $invalid = false;
        $expired = false;
        $email = $request->query('email', '');

        if (!$record) {
            $invalid = true;
        } else {
            $email = $record->email;
            $createdAt = Carbon::parse($record->created_at);
            // Tokens must be valid for exactly 5 minutes (300 seconds)
            if (abs(now()->diffInSeconds($createdAt)) > 300) {
                $expired = true;
                // Immediately delete expired token
                DB::table('password_reset_tokens')->where('email', $record->email)->delete();
            }
        }

        return view('pages.reset-password', [
            'token' => $token,
            'email' => $email,
            'invalid' => $invalid,
            'expired' => $expired,
        ]);
    }

    /**
     * Update password using the reset token.
     */
    public function resetPassword(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['nullable', 'email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'password_confirmation' => ['required', 'string'],
        ], [
            'password.min' => 'The new password must be at least 8 characters long.',
            'password.confirmed' => 'The password confirmation does not match.',
        ]);

        $token = $validated['token'];
        $record = DB::table('password_reset_tokens')->where('token', $token)->first();

        if (!$record) {
            $err = 'This password reset link is invalid or has already been used. Please request a new link.';
            if ($request->expectsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $err], 422);
            }
            return back()->withErrors(['token' => $err]);
        }

        // Check 5-minute validity window
        $createdAt = Carbon::parse($record->created_at);
        if (abs(now()->diffInSeconds($createdAt)) > 300) {
            // Delete expired token immediately
            DB::table('password_reset_tokens')->where('email', $record->email)->delete();

            $err = 'This password reset link has expired. Password reset links are valid for exactly 5 minutes only. Please request a new link.';
            if ($request->expectsJson() || $request->ajax()) {
                return response()->json(['success' => false, 'message' => $err], 422);
            }
            return back()->withErrors(['token' => $err]);
        }

        $email = $record->email;
        $newPasswordPlain = $validated['password'];
        $newPasswordHash = Hash::make($newPasswordPlain);
        $updated = false;

        // Update Client user if exists (plain text for clients)
        $user = User::where('email', $email)->first();
        if ($user) {
            $user->password = $newPasswordPlain;
            $user->save();
            $updated = true;
        }

        // Update Admin user if exists (keep hashed for admins & super admins)
        $admin = Admin::where('email', $email)->first();
        if ($admin) {
            $admin->password = $newPasswordHash;
            $admin->save();
            $updated = true;
        }

        // Token must become invalid immediately after successful use
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        $successMsg = 'Your password has been successfully updated! You can now log in with your new credentials.';

        if ($request->expectsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'message' => $successMsg,
                'redirect' => url('/client/login'),
            ]);
        }

        return redirect('/client/login')->with('success', $successMsg);
    }
}
