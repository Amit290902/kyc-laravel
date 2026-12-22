<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    /**
     * Get list of admin notifications and unread count.
     */
    public function index(Request $request): JsonResponse
    {
        $limit = (int) $request->input('limit', 40);
        $notifications = AdminNotification::with(['user', 'kycProfile'])
            ->recent()
            ->limit($limit)
            ->get();

        $unreadCount = AdminNotification::unread()->count();

        return ApiResponse::success([
            'notifications' => $notifications,
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Mark a specific notification as read.
     */
    public function markAsRead(AdminNotification $notification): JsonResponse
    {
        if (! $notification->is_read) {
            $notification->update([
                'is_read' => true,
                'read_at' => now(),
            ]);
        }

        $unreadCount = AdminNotification::unread()->count();

        return ApiResponse::success([
            'notification' => $notification->fresh(['user', 'kycProfile']),
            'unread_count' => $unreadCount,
        ], 'Notification marked as read.');
    }

    /**
     * Mark all notifications as read.
     */
    public function markAllAsRead(): JsonResponse
    {
        AdminNotification::unread()->update([
            'is_read' => true,
            'read_at' => now(),
        ]);

        return ApiResponse::success([
            'unread_count' => 0,
        ], 'All notifications marked as read.');
    }

    /**
     * Delete a notification.
     */
    public function destroy(AdminNotification $notification): JsonResponse
    {
        $notification->delete();

        $unreadCount = AdminNotification::unread()->count();

        return ApiResponse::success([
            'unread_count' => $unreadCount,
        ], 'Notification deleted.');
    }

    /**
     * Clear all read notifications.
     */
    public function clearAll(): JsonResponse
    {
        AdminNotification::where('is_read', true)->delete();

        $unreadCount = AdminNotification::unread()->count();

        return ApiResponse::success([
            'unread_count' => $unreadCount,
        ], 'Read notifications cleared.');
    }
}
