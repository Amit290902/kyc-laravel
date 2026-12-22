<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\DeviceNotificationToken;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class DeviceNotificationTokenController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $request->merge([
            'token' => $request->input('token', $request->input('device_token')),
            'platform' => $request->input('platform', $request->input('platform_name')),
        ]);

        $validated = $request->validate([
            'platform' => ['required', 'string', Rule::in(['android', 'ios', 'web'])],
            'device_id' => [Rule::requiredIf($request->is('api/client/device-notification-token')), 'nullable', 'string', 'max:191'],
            'token' => ['required', 'string', 'max:4096'],
        ]);

        $user = Auth::guard('web')->user();
        $token = trim($validated['token']);
        $tokenHash = hash('sha256', $token);
        $deviceId = trim((string) ($validated['device_id'] ?? '')) ?: 'legacy-'.substr($tokenHash, 0, 32);

        $record = DB::transaction(function () use ($user, $validated, $token, $tokenHash, $deviceId) {
            DeviceNotificationToken::where('token_hash', $tokenHash)
                ->where(function ($query) use ($user, $validated, $deviceId) {
                    $query->where('user_id', '!=', $user->id)
                        ->orWhere('platform', '!=', $validated['platform'])
                        ->orWhere('device_id', '!=', $deviceId);
                })
                ->delete();

            return DeviceNotificationToken::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'platform' => $validated['platform'],
                    'device_id' => $deviceId,
                ],
                [
                    'token' => $token,
                    'token_hash' => $tokenHash,
                    'last_seen_at' => now(),
                ]
            );
        });

        return ApiResponse::success([
            'id' => $record->id,
            'platform' => $record->platform,
            'device_id' => $record->device_id,
            'last_seen_at' => $record->last_seen_at?->toIso8601String(),
        ], 'Device notification token updated successfully.');
    }

    public function destroy(Request $request): JsonResponse
    {
        $request->merge([
            'token' => $request->input('token', $request->input('device_token')),
            'platform' => $request->input('platform', $request->input('platform_name')),
        ]);

        $validated = $request->validate([
            'platform' => ['nullable', 'string', Rule::in(['android', 'ios', 'web'])],
            'device_id' => ['nullable', 'string', 'max:191', 'required_without:token'],
            'token' => ['nullable', 'string', 'max:4096', 'required_without:device_id'],
        ]);

        $query = DeviceNotificationToken::where('user_id', Auth::guard('web')->id());

        if (! empty($validated['token'])) {
            $query->where('token_hash', hash('sha256', trim($validated['token'])));
        } else {
            $query->where('device_id', trim($validated['device_id']));
            if (! empty($validated['platform'])) {
                $query->where('platform', $validated['platform']);
            }
        }

        $deleted = $query->delete();

        return ApiResponse::success(['deleted' => $deleted], 'Device notification token removed successfully.');
    }
}
