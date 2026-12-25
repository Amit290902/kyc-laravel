<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Client\Concerns\InteractsWithClientRecords;
use App\Http\Controllers\Controller;
use App\Models\ClientNotification;
use App\Models\Message;
use App\Models\Service;
use App\Models\Setting;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class DashboardController extends Controller
{
    use InteractsWithClientRecords;

    /**
     * Get dynamic dashboard summary for authenticated client.
     */
    public function dashboard(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            $isImpersonating = $request->hasSession() && $request->session()->get('impersonated_by_admin');
            if (! $isImpersonating) {
                Auth::guard('web')->logout();
                return response()->json([
                    'success' => false,
                    'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
                ], 403);
            }
        }

        $this->ensureKycLinked($user);
        $user->load(['kycProfile', 'mitcProfile']);
        $kyc = $user->kycProfile;
        $mitc = $user->mitcProfile;

        $hasServices = \Illuminate\Support\Facades\Schema::hasTable('services');
        $activeServices = $hasServices
            ? Service::where('status', 'active')
                ->with('category:id,name')
                ->orderBy('sort_order', 'asc')
                ->take(6)
                ->get()
            : collect();

        $servicesCount = $hasServices ? Service::where('status', 'active')->count() : 0;

        $notifications = ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->latest()
            ->take(5)
            ->get();

        $unreadNotificationsCount = ClientNotification::where('user_id', $user->id)
            ->whereNotIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->where('is_read', false)
            ->count();

        $supportPhone = Setting::get('contact_phone', '+91 1234567890');
        $supportEmail = Setting::get('contact_email', 'support@kyc-portal.local');
        $complianceEmail = Setting::get('compliance_email', 'compliance@kyc-portal.local');

        $clientMessages = Message::where('recipient_user_id', $user->id);
        $weeklyStats = collect(range(6, 0))->map(function (int $daysAgo) use ($clientMessages) {
            $date = now()->subDays($daysAgo);

            return [
                'day' => $date->format('D'),
                'count' => (clone $clientMessages)->whereDate('sent_at', $date->toDateString())->count(),
            ];
        })->values();

        $recentMessages = (clone $clientMessages)->with('sender:id,name')
            ->latest('sent_at')
            ->limit(3)
            ->get()
            ->map(fn (Message $message) => [
                'id' => $message->id,
                'sender' => $message->sender?->name ?? 'Worth Market Research',
                'subject' => $message->subject,
                'preview' => $message->message,
                'date' => optional($message->sent_at)->format('d M Y • h:i A'),
                'is_unread' => $message->read_at === null,
            ])->values();

        $expiryData = \Illuminate\Support\Facades\Schema::hasTable('user_services')
            ? app(\App\Services\ClientServiceExpiryService::class)->getClientExpiryStatus($user)
            : ['has_active_service' => false, 'services' => [], 'expiring_soon' => []];

        return ApiResponse::success(array_merge([
            'user' => [
                'id' => $user->id,
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'status' => $user->status,
                'profile_image' => $user->profile_image,
                'created_at' => $user->created_at?->toIso8601String(),
            ],
            'kyc' => $kyc ? array_merge($kyc->toArray(), $this->formatKycDocuments($kyc, $user) ?: []) : null,
            'mitc' => $mitc,
            'services' => $activeServices,
            'services_count' => $servicesCount,
            'notifications' => $notifications,
            'unread_notifications_count' => $unreadNotificationsCount,
            'total_messages' => (clone $clientMessages)->count(),
            'weekly_message_stats' => $weeklyStats,
            'recent_messages' => $recentMessages,
            'support' => [
                'phone' => $supportPhone,
                'email' => $supportEmail,
                'compliance_email' => $complianceEmail,
            ],
        ], $expiryData));
    }
}
