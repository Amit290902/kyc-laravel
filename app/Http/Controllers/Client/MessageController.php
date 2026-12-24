<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Message;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class MessageController extends Controller
{
    /**
     * Messages data: 4 Cards metrics + communications list.
     */
    public function messages(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();

        $messages = Message::query()
            ->where('recipient_user_id', $user->id)
            ->with('sender:id,name')
            ->latest('sent_at')
            ->limit(500)
            ->get();

        $readCount = $messages->whereNotNull('read_at')->count();
        $unreadCount = $messages->whereNull('read_at')->count();
        $thisWeekCount = $messages->where('sent_at', '>=', now()->subDays(7))->count();

        $cards = [
            [
                'id' => 'total_messages',
                'title' => 'Total Messages',
                'value' => $messages->count(),
                'badge' => 'Active Desk',
                'badge_color' => 'gold',
                'icon' => 'Mail',
                'subtitle' => 'Official communications received',
            ],
            [
                'id' => 'unread_messages',
                'title' => 'Unread Messages',
                'value' => $unreadCount,
                'badge' => $unreadCount > 0 ? 'Needs Attention' : 'All Caught Up',
                'badge_color' => $unreadCount > 0 ? 'amber' : 'green',
                'icon' => 'Mail',
                'subtitle' => 'Messages waiting to be opened',
            ],
            [
                'id' => 'read_messages',
                'title' => 'Read Messages',
                'value' => $readCount,
                'badge' => 'Viewed',
                'badge_color' => 'blue',
                'icon' => 'Mail',
                'subtitle' => 'Messages already reviewed',
            ],
            [
                'id' => 'weekly_messages',
                'title' => 'Last 7 Days',
                'value' => $thisWeekCount,
                'badge' => 'Recent',
                'badge_color' => 'purple',
                'icon' => 'Clock',
                'subtitle' => 'Latest communications received',
            ],
        ];

        $items = $messages->map(fn (Message $message) => [
            'id' => $message->id,
            'sender' => $message->sender?->name ?? 'Worth Market Research',
            'subject' => $message->subject ?? '',
            'title' => $message->subject ?? '',
            'preview' => $message->message,
            'message' => $message->message,
            'group_id' => $message->group_id,
            'attachment' => $message->attachment ? url($message->attachment) : null,
            'attachment_url' => $message->attachment ? url($message->attachment) : null,
            'date' => optional($message->sent_at)->format('d M Y • h:i A'),
            'sent_at' => $message->sent_at?->toIso8601String(),
            'is_unread' => $message->read_at === null,
            'read_at' => $message->read_at?->toIso8601String(),
        ])->values();

        $expiryData = app(\App\Services\ClientServiceExpiryService::class)->getClientExpiryStatus($user);

        return ApiResponse::success(array_merge([
            'cards' => $cards,
            'messages' => $items,
        ], $expiryData));
    }

    public function markMessageRead(Request $request, Message $message): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();
        abort_unless($message->recipient_user_id === $user->id, 404);

        if (! $message->read_at) {
            $message->update(['read_at' => now()]);
        }

        return ApiResponse::success($message->fresh(), 'Message marked as read.');
    }
}
