<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\KycProfileResource;
use App\Http\Resources\MitcProfileResource;
use App\Models\BlogPost;
use App\Models\ContactInquiry;
use App\Models\KycProfile;
use App\Models\MitcProfile;
use App\Models\Message;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServicePricing;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    /**
     * Return comprehensive dynamic statistics and recent activity for Admin Dashboard.
     */
    public function index(Request $request): JsonResponse
    {
        $authenticatedAdmin = $request->user('admin');
        $adminId = $authenticatedAdmin ? (int) $authenticatedAdmin->id : 0;
        $broadcastAnalytics = $adminId > 0 ? $this->getRegularAdminAnalytics($adminId) : [];

        // 1. User metrics
        $totalUsers = User::count();
        $activeUsers = User::where('status', 'active')->count();
        $pendingUsers = User::where('status', 'pending')->count();
        $inactiveUsers = User::where('status', 'inactive')->count();

        // 2. KYC metrics
        $totalKyc = KycProfile::count();
        $pendingKyc = KycProfile::where('verification_status', 'pending')->count();
        $verifiedKyc = KycProfile::where('verification_status', 'verified')->count();
        $rejectedKyc = KycProfile::where('verification_status', 'rejected')->count();

        // 3. MITC metrics
        $totalMitc = MitcProfile::count();
        $pendingMitc = MitcProfile::where('verification_status', 'pending')->count();
        $acceptedMitc = MitcProfile::where('verification_status', 'verified')->count();
        $rejectedMitc = MitcProfile::where('verification_status', 'rejected')->count();

        // 4. Inquiries metrics
        $hasInquiries = \Illuminate\Support\Facades\Schema::hasTable('contact_inquiries');
        $totalInquiries = $hasInquiries ? ContactInquiry::count() : 0;
        $newInquiries = $hasInquiries ? ContactInquiry::where('status', 'new')->count() : 0;
        $contactedInquiries = $hasInquiries ? ContactInquiry::where('status', 'contacted')->count() : 0;
        $resolvedInquiries = $hasInquiries ? ContactInquiry::where('status', 'resolved')->count() : 0;

        // 5. Offerings & Content metrics
        $hasServices = \Illuminate\Support\Facades\Schema::hasTable('services');
        $totalServices = $hasServices ? Service::count() : 0;
        $activeServices = $hasServices ? Service::where('status', 'active')->count() : 0;
        $totalCategories = \Illuminate\Support\Facades\Schema::hasTable('service_categories') ? ServiceCategory::count() : 0;
        $totalPricings = \Illuminate\Support\Facades\Schema::hasTable('service_pricings') ? ServicePricing::count() : 0;
        $totalBlogs = \Illuminate\Support\Facades\Schema::hasTable('blog_posts') ? BlogPost::count() : 0;

        // Recent KYC Submissions (latest 5 with user details)
        $recentKyc = KycProfile::with(['user:id,uuid,name,email,phone,status'])
            ->latest()
            ->take(5)
            ->get();

        // Recent MITC Declarations (latest 5 with user details)
        $recentMitc = MitcProfile::with(['user:id,uuid,name,email,phone,status'])
            ->latest()
            ->take(5)
            ->get();

        // Recent Inquiries (latest 5)
        $recentInquiries = $hasInquiries
            ? ContactInquiry::latest()->take(5)->get()
            : collect();

        // Recent Users (latest 5)
        $recentUsers = User::with('kycProfile')
            ->latest()
            ->take(5)
            ->get();

        return ApiResponse::success([
            'metrics' => [
                'users' => [
                    'total' => $totalUsers,
                    'active' => $activeUsers,
                    'pending' => $pendingUsers,
                    'inactive' => $inactiveUsers,
                ],
                'kyc' => [
                    'total' => $totalKyc,
                    'pending' => $pendingKyc,
                    'verified' => $verifiedKyc,
                    'rejected' => $rejectedKyc,
                ],
                'mitc' => [
                    'total' => $totalMitc,
                    'pending' => $pendingMitc,
                    'accepted' => $acceptedMitc,
                    'rejected' => $rejectedMitc,
                ],
                'inquiries' => [
                    'total' => $totalInquiries,
                    'new' => $newInquiries,
                    'contacted' => $contactedInquiries,
                    'resolved' => $resolvedInquiries,
                ],
                'services' => [
                    'total' => $totalServices,
                    'active' => $activeServices,
                ],
                'categories' => [
                    'total' => $totalCategories,
                ],
                'pricings' => [
                    'total' => $totalPricings,
                ],
                'blogs' => [
                    'total' => $totalBlogs,
                ],
            ],
            'recent_kyc' => KycProfileResource::collection($recentKyc),
            'recent_mitc' => MitcProfileResource::collection($recentMitc),
            'recent_inquiries' => $recentInquiries,
            'recent_users' => $recentUsers,
            ...$broadcastAnalytics,
        ]);
    }

    /**
     * Compute comprehensive broadcast metrics, reach rates, and 7-day daily activity for Regular Admin.
     */
    protected function getRegularAdminAnalytics(int $adminId): array
    {
        $base = Message::where('sender_admin_id', $adminId);

        $totalBroadcasts = (clone $base)->distinct('group_id')->count('group_id');
        $sentToday = (clone $base)->whereDate('sent_at', today())->distinct('group_id')->count('group_id');
        $recipientsReached = (clone $base)->distinct('recipient_user_id')->count('recipient_user_id');
        $totalDelivered = (clone $base)->count();
        $totalRead = (clone $base)->whereNotNull('read_at')->count();
        $totalUnread = (clone $base)->whereNull('read_at')->count();
        $overallReadRate = $totalDelivered > 0 ? (float) round(($totalRead / $totalDelivered) * 100, 1) : 0.0;
        $activeClients = User::where('status', 'active')->count();

        // 7-day daily activity breakdown
        $statsByDate = Message::where('sender_admin_id', $adminId)
            ->where('sent_at', '>=', today()->subDays(6)->startOfDay())
            ->selectRaw('DATE(sent_at) as date, COUNT(DISTINCT group_id) as broadcasts, COUNT(*) as delivered, SUM(CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END) as read_count')
            ->groupBy(DB::raw('DATE(sent_at)'))
            ->get()
            ->keyBy('date');

        $weeklyStats = [];
        for ($i = 6; $i >= 0; $i--) {
            $date = today()->subDays($i);
            $dateStr = $date->toDateString();
            $row = $statsByDate->get($dateStr);

            $broadcasts = $row ? (int) $row->broadcasts : 0;
            $delivered = $row ? (int) $row->delivered : 0;
            $read = $row ? (int) ($row->read_count ?? 0) : 0;
            $unread = max(0, $delivered - $read);
            $readRate = $delivered > 0 ? (int) round(($read / $delivered) * 100) : 0;

            $weeklyStats[] = [
                'date' => $dateStr,
                'day' => $date->format('D'),
                'label' => $date->format('d M'),
                'broadcasts' => $broadcasts,
                'delivered' => $delivered,
                'read' => $read,
                'unread' => $unread,
                'read_rate' => $readRate,
            ];
        }

        // Today's hourly breakdown (12 intervals: 0:00, 2:00, ..., 22:00)
        $todayMsgs = Message::where('sender_admin_id', $adminId)
            ->whereDate('sent_at', today())
            ->get(['recipient_user_id', 'sent_at']);

        $hourlyStats = [];
        for ($h = 0; $h < 24; $h += 2) {
            $slotLabel = sprintf('%d:00', $h);
            $slotMsgs = $todayMsgs->filter(function ($m) use ($h) {
                $hr = (int) $m->sent_at?->format('H');
                return $hr === $h || $hr === ($h + 1);
            });

            $hourlyStats[] = [
                'time' => $slotLabel,
                'hour' => $h,
                'messages' => $slotMsgs->count(),
                'clients' => $slotMsgs->pluck('recipient_user_id')->unique()->count(),
            ];
        }

        // This Year's monthly breakdown (Jan to Dec)
        $yearMsgs = Message::where('sender_admin_id', $adminId)
            ->where('sent_at', '>=', now()->startOfYear())
            ->get(['recipient_user_id', 'sent_at']);

        $monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        $monthlyStats = [];
        for ($m = 1; $m <= 12; $m++) {
            $slotMsgs = $yearMsgs->filter(function ($msg) use ($m) {
                return (int) $msg->sent_at?->format('n') === $m;
            });

            $monthlyStats[] = [
                'month' => $m,
                'label' => $monthNames[$m - 1],
                'messages' => $slotMsgs->count(),
                'clients' => $slotMsgs->pluck('recipient_user_id')->unique()->count(),
            ];
        }

        return [
            'total_sent' => $totalBroadcasts,
            'sent_today' => $sentToday,
            'recipients_reached' => $recipientsReached,
            'unread' => $totalUnread,
            'total_delivered' => $totalDelivered,
            'total_read' => $totalRead,
            'overall_read_rate' => $overallReadRate,
            'active_clients' => $activeClients,
            'weekly_stats' => $weeklyStats,
            'hourly_stats' => $hourlyStats,
            'monthly_stats' => $monthlyStats,
            'recent' => (clone $base)->with('recipient:id,name,email')->latest('sent_at')->limit(8)->get(),
        ];
    }
}
