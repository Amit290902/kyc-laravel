<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\ClientNotification;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class NotificationController extends Controller
{
    /**
     * Get Client Notifications (Reusable for Web and Flutter Mobile App).
     */
    public function notifications(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();

        $limit = min((int) $request->input('limit', 50), 100);

        $notifications = ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->latest()
            ->take($limit)
            ->get()
            ->map(function ($notif) {
                $target = $notif->data['target']
                    ?? $notif->data['tab']
                    ?? (str_contains($notif->type, 'kyc') ? 'kyc' : (str_contains($notif->type, 'mitc') ? 'mitc' : 'dashboard'));

                return [
                    'id' => $notif->id,
                    'user_id' => $notif->user_id,
                    'type' => $notif->type,
                    'title' => $notif->title,
                    'message' => $notif->message,
                    'link' => $notif->link,
                    'target' => $target,
                    'data' => $notif->data,
                    'is_read' => (bool) $notif->is_read,
                    'read_at' => $notif->read_at?->toIso8601String(),
                    'created_at' => $notif->created_at?->toIso8601String(),
                    'time_ago' => $notif->created_at ? $notif->created_at->diffForHumans() : '',
                ];
            });

        $unreadCount = ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->where('is_read', false)
            ->count();

        $expiryData = app(\App\Services\ClientServiceExpiryService::class)->getClientExpiryStatus($user);

        return ApiResponse::success(array_merge([
            'notifications' => $notifications,
            'unread_count' => $unreadCount,
        ], $expiryData));
    }

    /**
     * Mark a specific notification as read.
     */
    public function markNotificationRead(Request $request, int $id): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();

        $notification = ClientNotification::where('user_id', $user->id)
            ->where('id', $id)
            ->first();

        if ($notification && ! $notification->is_read) {
            $notification->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
        }

        $unreadCount = ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->where('is_read', false)
            ->count();

        return ApiResponse::success([
            'notification' => $notification,
            'unread_count' => $unreadCount,
        ], 'Notification marked as read.');
    }

    /**
     * Mark all notifications as read.
     */
    public function markAllNotificationsRead(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();

        ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        return ApiResponse::success([
            'unread_count' => 0,
        ], 'All notifications marked as read.');
    }

    /**
     * Clear all read notifications.
     */
    public function clearAllNotifications(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();

        ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->where('is_read', true)
            ->delete();

        $unreadCount = ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->where('is_read', false)
            ->count();

        return ApiResponse::success([
            'unread_count' => $unreadCount,
        ], 'Read notifications cleared successfully.');
    }
}
