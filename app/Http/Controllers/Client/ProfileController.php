<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Client\Concerns\InteractsWithClientRecords;
use App\Http\Controllers\Controller;
use App\Models\Admin;
use App\Models\ClientNotification;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    use InteractsWithClientRecords;

    /**
     * Current authenticated client profile & status.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $token = $request->bearerToken()
            ?? $request->header('X-Client-Token')
            ?? $request->cookie('client_token');

        $isImpersonating = false;

        // 1. Session check: user must have impersonated_by_admin and matching user_id initiated by Super Admin
        if ($request->hasSession() && $request->session()->get('impersonated_by_admin') && (int) $request->session()->get('impersonated_user_id') === (int) $user->id) {
            $superAdminId = $request->session()->get('original_super_admin_id');
            if ($superAdminId && Admin::where('id', $superAdminId)->where('role', 'super_admin')->exists()) {
                $isImpersonating = true;
            }
        }

        // 2. Token-based impersonation check via Cache
        if (! $isImpersonating && $token) {
            $impersonateData = Cache::get('impersonated_client_token_' . $token);
            if ($impersonateData && isset($impersonateData['user_id']) && (int) $impersonateData['user_id'] === (int) $user->id) {
                $isImpersonating = true;
            }
        }

        // 3. Fallback: Check admin guard if active in same session
        if (! $isImpersonating && $request->cookie('admin_impersonating') === 'true') {
            $adminUser = Auth::guard('admin')->user();
            if ($adminUser && $adminUser->isSuperAdmin() && $request->hasSession() && (int) $request->session()->get('impersonated_user_id') === (int) $user->id) {
                $isImpersonating = true;
            }
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            if (! $isImpersonating) {
                Auth::guard('web')->logout();
                return response()->json([
                    'success' => false,
                    'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
                ], 403);
            }
        }

        $this->syncUserRecords($user);

        $unreadCount = ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->where('is_read', false)
            ->count();

        $response = ApiResponse::success([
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
            'unread_notifications' => $unreadCount,
            'is_impersonating' => $isImpersonating,
            'created_at' => $user->created_at?->toIso8601String(),
        ]);

        if (! $isImpersonating) {
            $response->withoutCookie('admin_impersonating')
                ->withoutCookie('super_admin_impersonating')
                ->withoutCookie('original_super_admin_token')
                ->withoutCookie('original_super_admin_code');
        }

        return $response;
    }

    /**
     * Stream authenticated client's profile image.
     */
    public function profileImage(Request $request)
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();
        if (! $user || ! $user->profile_image) {
            return response()->json(['message' => 'Profile image not found.'], 404);
        }

        $path = $user->profile_image;
        $disk = null;
        if (Storage::disk('local')->exists($path)) {
            $disk = 'local';
        } elseif (Storage::disk('public')->exists($path)) {
            $disk = 'public';
        }

        if (! $disk) {
            return response()->json(['message' => 'Image file not found on storage.'], 404);
        }

        $fullPath = Storage::disk($disk)->path($path);
        $mime = mime_content_type($fullPath) ?: 'image/jpeg';

        return response()->file($fullPath, [
            'Content-Type' => $mime,
            'Cache-Control' => 'private, max-age=86400',
        ]);
    }

    /**
     * Update client profile.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();

        $isKycPending = $user->kycProfile && $user->kycProfile->verification_status === 'pending';

        if ($isKycPending) {
            $validated = $request->validate([
                'password' => ['nullable', 'string', 'min:6'],
                'profile_image' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
                'avatar' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            ]);

            if (empty($validated['password']) && ! $request->hasFile('profile_image') && ! $request->hasFile('avatar')) {
                throw ValidationException::withMessages([
                    'password' => ['While KYC is under review, only your password or profile picture can be changed.'],
                ]);
            }

            if (! empty($validated['password'])) {
                $user->password = $validated['password'];
            }

            $imageFile = $request->file('profile_image') ?? $request->file('avatar');
            if ($imageFile) {
                if ($user->profile_image && Storage::disk('local')->exists($user->profile_image)) {
                    Storage::disk('local')->delete($user->profile_image);
                }
                $user->profile_image = $imageFile->store('profiles', 'local');
            }

            $user->save();

            return ApiResponse::success([
                'id' => $user->id,
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'status' => $user->status,
                'profile_image' => $user->profile_image,
                'profile_image_url' => $user->profile_image ? url('api/client/profile/image') : null,
            ], 'Profile updated successfully.');
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255', \Illuminate\Validation\Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'digits:10'],
            'password' => ['nullable', 'string', 'min:6'],
            'profile_image' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'avatar' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        $user->name = $validated['name'];
        if (! empty($validated['email'])) {
            $user->email = strtolower(trim($validated['email']));
        }
        if (isset($validated['phone'])) {
            $user->phone = $validated['phone'];
        }
        if (! empty($validated['password'])) {
            $user->password = $validated['password'];
        }

        $imageFile = $request->file('profile_image') ?? $request->file('avatar');
        if ($imageFile) {
            if ($user->profile_image && Storage::disk('local')->exists($user->profile_image)) {
                Storage::disk('local')->delete($user->profile_image);
            }
            $user->profile_image = $imageFile->store('profiles', 'local');
        }

        $user->save();

        if ($user->kycProfile) {
            $user->kycProfile->update([
                'full_name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
            ]);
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
            'kyc' => $user->kycProfile,
        ], 'Profile updated successfully.');
    }
}
