<?php

namespace App\Services;

use App\Mail\ServiceExpiryAlertMail;
use App\Models\ClientNotification;
use App\Models\DeviceNotificationToken;
use App\Models\ServiceExpiryAlertLog;
use App\Models\Setting;
use App\Models\User;
use App\Models\UserService;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Schema;
use Throwable;

class ServiceExpiryAlertService
{
    public function __construct(
        protected FirebaseNotificationService $firebaseService
    ) {}

    /**
     * Parse and normalize configured day offsets from database settings.
     * Example: "-3, -2, 0, 2, 3" -> [-3, -2, 0, 2, 3]
     *
     * @return array<int>
     */
    public function getConfiguredOffsets(): array
    {
        $raw = Setting::get('services_expired_alert_days', '-3, -2, -1, 0, 1, 2, 3');
        if (! is_string($raw) || trim($raw) === '') {
            return [-3, -2, -1, 0, 1, 2, 3];
        }

        $parts = array_map('trim', explode(',', $raw));
        $offsets = [];
        foreach ($parts as $part) {
            if ($part !== '' && preg_match('/^-?\d+$/', $part)) {
                $offsets[] = (int) $part;
            }
        }

        $offsets = array_values(array_unique($offsets));
        sort($offsets, SORT_NUMERIC);

        return ! empty($offsets) ? $offsets : [-3, -2, -1, 0, 1, 2, 3];
    }

    /**
     * Compute target service end_dates for given offsets relative to reference date.
     *
     * Formula:
     * offset = -3 (3 days before expiry): targetEndDate = today + 3 days (today - (-3))
     * offset = 0 (on expiry day): targetEndDate = today
     * offset = +2 (2 days after expiry): targetEndDate = today - 2 days (today - 2)
     *
     * @param array<int> $offsets
     * @return array<string, int> Map of [ 'YYYY-MM-DD' => offset ]
     */
    public function getTargetDatesMap(array $offsets, CarbonInterface $today): array
    {
        $map = [];
        foreach ($offsets as $offset) {
            // targetEndDate = today - offset
            $targetDate = $today->copy()->subDays($offset)->toDateString();
            $map[$targetDate] = $offset;
        }

        return $map;
    }

    /**
     * Ensure the service_expiry_alert_logs table exists in database.
     * Prevents 500 errors if migration hasn't been executed on the production server.
     */
    public function ensureLogsTableExists(): bool
    {
        try {
            if (Schema::hasTable('service_expiry_alert_logs')) {
                return true;
            }

            Schema::create('service_expiry_alert_logs', function (\Illuminate\Database\Schema\Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('user_service_id')->constrained('user_services')->cascadeOnDelete();
                $table->integer('offset_day');
                $table->date('alert_date');
                $table->string('channels')->nullable();
                $table->string('status')->default('sent');
                $table->text('error_message')->nullable();
                $table->timestamps();

                $table->unique(['user_service_id', 'offset_day', 'alert_date'], 'unique_svc_offset_date_alert');
                $table->index(['user_id', 'alert_date']);
            });

            return true;
        } catch (Throwable $e) {
            Log::warning('ServiceExpiryAlertEngine: Could not auto-create service_expiry_alert_logs table: ' . $e->getMessage());
            return false;
        }
    }

    /**
     * Execute daily service expiry alert engine.
     *
     * @param CarbonInterface|null $referenceDate Optional override date (useful for cron testing/backfill)
     * @param bool $force Force re-evaluating and re-sending alerts even if already processed today
     * @return array{
     *   success: bool,
     *   date: string,
     *   offsets: array<int>,
     *   total_matching_services: int,
     *   total_clients_notified: int,
     *   already_processed: int,
     *   channels_delivered: array{email: int, fcm: int, onsite: int},
     *   clients: array<array<string, mixed>>,
     *   errors: array<string>
     * }
     */
    public function processAlerts(?CarbonInterface $referenceDate = null, bool $force = false): array
    {
        $hasLogsTable = $this->ensureLogsTableExists();
        $today = $referenceDate ? Carbon::parse($referenceDate)->startOfDay() : today()->startOfDay();
        $todayStr = $today->toDateString();
        $offsets = $this->getConfiguredOffsets();
        $targetDatesMap = $this->getTargetDatesMap($offsets, $today);
        $targetDates = array_keys($targetDatesMap);

        Log::info("ServiceExpiryAlertEngine: Processing run for date {$todayStr} with offsets: " . implode(', ', $offsets) . ($force ? ' [FORCE=true]' : ''));

        if (empty($targetDates)) {
            return [
                'success' => true,
                'date' => $todayStr,
                'offsets' => $offsets,
                'total_matching_services' => 0,
                'total_clients_notified' => 0,
                'already_processed' => 0,
                'channels_delivered' => ['email' => 0, 'fcm' => 0, 'onsite' => 0],
                'clients' => [],
                'errors' => [],
            ];
        }

        // Query eligible assigned services matching target dates
        // Supports both standard DATE columns and any DATETIME casts safely
        $eligibleServices = UserService::query()
            ->where(function ($query) use ($targetDates) {
                $query->whereIn('end_date', $targetDates)
                    ->orWhereIn(DB::raw('DATE(end_date)'), $targetDates);
            })
            ->where('status', '!=', 'cancelled')
            ->whereHas('user', function ($q) {
                $q->where('status', 'active');
            })
            ->with(['user', 'service', 'category', 'pricing'])
            ->get();

        $totalMatching = $eligibleServices->count();
        $totalNotified = 0;
        $alreadyProcessed = 0;
        $totalEmail = 0;
        $totalFcm = 0;
        $totalOnsite = 0;
        $clientSummaries = [];
        $errors = [];

        if ($eligibleServices->isEmpty()) {
            Log::info("ServiceExpiryAlertEngine: No services matched expiry dates for {$todayStr}.");
            return [
                'success' => true,
                'date' => $todayStr,
                'offsets' => $offsets,
                'total_matching_services' => 0,
                'total_clients_notified' => 0,
                'already_processed' => 0,
                'channels_delivered' => ['email' => 0, 'fcm' => 0, 'onsite' => 0],
                'clients' => [],
                'errors' => [],
            ];
        }

        // Group matching services by user_id to send consolidated alerts
        $servicesByUser = $eligibleServices->groupBy('user_id');

        foreach ($servicesByUser as $userId => $userServices) {
            /** @var User|null $user */
            $user = $userServices->first()?->user;
            if (! $user || $user->status !== 'active') {
                continue;
            }

            // Filter out services that have already been alerted for this exact offset and date (Idempotency)
            $pendingServicesData = [];
            foreach ($userServices as $svc) {
                $endDateStr = $svc->end_date ? $svc->end_date->toDateString() : null;
                $offset = $endDateStr && isset($targetDatesMap[$endDateStr])
                    ? $targetDatesMap[$endDateStr]
                    : 0;

                // Check persistent idempotency log (bypass if force is true)
                if (! $force && $hasLogsTable) {
                    try {
                        $alreadyLogged = ServiceExpiryAlertLog::where('user_service_id', $svc->id)
                            ->where('offset_day', $offset)
                            ->where('alert_date', $todayStr)
                            ->where('status', 'sent')
                            ->exists();

                        if ($alreadyLogged) {
                            $alreadyProcessed++;
                            continue;
                        }
                    } catch (Throwable $e) {
                        Log::warning("ServiceExpiryAlertEngine: Could not verify idempotency log: " . $e->getMessage());
                    }
                }

                $statusLabel = 'Expiring Soon';
                $statusBadge = 'amber';
                if ($offset === 0) {
                    $statusLabel = 'Expires Today';
                    $statusBadge = 'blue';
                } elseif ($offset > 0) {
                    $statusLabel = "Expired ({$offset}d ago)";
                    $statusBadge = 'rose';
                }

                $serviceName = $svc->service_name ?: ($svc->service?->name ?? 'Advisory Service');
                $categoryName = $svc->category_name ?: ($svc->category?->name ?? null);
                $planName = $svc->plan_name ?: ($svc->pricing?->plan_name ?? null);

                $pendingServicesData[] = [
                    'userService' => $svc,
                    'id' => $svc->id,
                    'service_name' => $serviceName,
                    'category_name' => $categoryName,
                    'plan_name' => $planName,
                    'start_date' => $svc->start_date?->format('d M Y'),
                    'end_date' => $svc->end_date?->format('d M Y'),
                    'offset_day' => $offset,
                    'status_label' => $statusLabel,
                    'status_badge' => $statusBadge,
                ];
            }

            if (empty($pendingServicesData)) {
                continue;
            }

            // Process notifications for this user across 3 channels: Email, FCM, Onsite
            try {
                $deliveredChannels = [];

                // 1. Channel A: Consolidated Email Reminder
                if (! empty($user->email)) {
                    try {
                        Mail::to($user->email)->send(new ServiceExpiryAlertMail($user, $pendingServicesData));
                        $deliveredChannels[] = 'email';
                        $totalEmail++;
                    } catch (Throwable $e) {
                        $errors[] = "Email delivery to {$user->email} failed: " . $e->getMessage();
                        Log::warning("ServiceExpiryAlertEngine: Email delivery failed for user {$user->id}: " . $e->getMessage());
                    }
                }

                // 2. Channel B: FCM Push Notification
                $fcmTokens = DeviceNotificationToken::where('user_id', $user->id)
                    ->pluck('token')
                    ->filter()
                    ->values()
                    ->all();

                if (! empty($fcmTokens)) {
                    try {
                        $svcCount = count($pendingServicesData);
                        $firstName = $pendingServicesData[0]['service_name'];
                        $fcmTitle = $svcCount === 1
                            ? "Service Expiry Alert: {$firstName}"
                            : "Subscription Alert: {$svcCount} Services Expiring";

                        $fcmBody = $svcCount === 1
                            ? "Your {$firstName} service is reaching its expiration date. Renew now to maintain uninterrupted market research."
                            : "Multiple advisory services are reaching their expiry dates. Please check your client dashboard for renewal.";

                        $fcmRes = $this->firebaseService->sendToTokens($fcmTokens, $fcmTitle, $fcmBody, [
                            'type' => 'service_expiry',
                            'click_action' => 'FLUTTER_NOTIFICATION_CLICK',
                            'user_id' => (string) $user->id,
                        ]);

                        if (! empty($fcmRes['success'])) {
                            $deliveredChannels[] = 'fcm';
                            $totalFcm++;
                        } else {
                            $fcmMsg = $fcmRes['message'] ?? 'FCM dispatch failed';
                            $errors[] = "FCM push to User #{$user->id} failed: {$fcmMsg}";
                        }
                    } catch (Throwable $e) {
                        $errors[] = "FCM push exception for User #{$user->id}: " . $e->getMessage();
                        Log::warning("ServiceExpiryAlertEngine: FCM push failed for user {$user->id}: " . $e->getMessage());
                    }
                }

                // 3. Channel C: On-site In-app Notification
                try {
                    $svcCount = count($pendingServicesData);
                    $first = $pendingServicesData[0];
                    $notifTitle = $svcCount === 1
                        ? "Service Expiry Alert: {$first['service_name']}"
                        : "Subscription Alert: {$svcCount} Services Expiring";

                    $notifMessage = $svcCount === 1
                        ? "Your subscription for {$first['service_name']} ({$first['status_label']}) requires attention. Please contact our advisory desk for renewal."
                        : "{$svcCount} of your subscribed advisory services are nearing or past expiry. Please contact our advisory desk for renewal.";

                    ClientNotification::create([
                        'user_id' => $user->id,
                        'type' => 'service_expiry',
                        'title' => $notifTitle,
                        'message' => $notifMessage,
                        'link' => '/client/dashboard',
                        'data' => [
                            'target' => 'dashboard',
                            'services' => array_map(fn ($s) => [
                                'id' => $s['id'],
                                'name' => $s['service_name'],
                                'offset' => $s['offset_day'],
                                'end_date' => $s['end_date'],
                            ], $pendingServicesData),
                        ],
                        'is_read' => false,
                    ]);
                    $deliveredChannels[] = 'onsite';
                    $totalOnsite++;
                } catch (Throwable $e) {
                    $errors[] = "Onsite notification for User #{$user->id} failed: " . $e->getMessage();
                    Log::warning("ServiceExpiryAlertEngine: Onsite notification creation failed for user {$user->id}: " . $e->getMessage());
                }

                // Record idempotency delivery logs in a database transaction
                if ($hasLogsTable) {
                    try {
                        DB::transaction(function () use ($user, $pendingServicesData, $todayStr, $deliveredChannels) {
                            $channelsStr = implode(',', $deliveredChannels);
                            foreach ($pendingServicesData as $data) {
                                ServiceExpiryAlertLog::create([
                                    'user_id' => $user->id,
                                    'user_service_id' => $data['id'],
                                    'offset_day' => $data['offset_day'],
                                    'alert_date' => $todayStr,
                                    'channels' => $channelsStr ?: 'none',
                                    'status' => ! empty($deliveredChannels) ? 'sent' : 'failed',
                                ]);
                            }
                        });
                    } catch (Throwable $e) {
                        Log::warning("ServiceExpiryAlertEngine: Could not write delivery log: " . $e->getMessage());
                    }
                }

                $clientSummaries[] = [
                    'user_id' => $user->id,
                    'user_name' => $user->name,
                    'email' => $user->email,
                    'services' => array_column($pendingServicesData, 'service_name'),
                    'channels' => $deliveredChannels,
                ];

                $totalNotified++;
            } catch (Throwable $e) {
                $errors[] = "User #{$user->id} ({$user->email}): " . $e->getMessage();
                Log::error("ServiceExpiryAlertEngine: Error processing user #{$user->id}: " . $e->getMessage(), [
                    'exception' => $e,
                ]);
            }
        }

        Log::info("ServiceExpiryAlertEngine: Run completed for {$todayStr}. Notified {$totalNotified} clients, {$alreadyProcessed} already processed.");

        return [
            'success' => true,
            'date' => $todayStr,
            'offsets' => $offsets,
            'total_matching_services' => $totalMatching,
            'total_clients_notified' => $totalNotified,
            'already_processed' => $alreadyProcessed,
            'channels_delivered' => [
                'email' => $totalEmail,
                'fcm' => $totalFcm,
                'onsite' => $totalOnsite,
            ],
            'clients' => $clientSummaries,
            'errors' => $errors,
        ];
    }

    /**
     * Helper to compute client's overall service expiry status (Task 4 & Task 5).
     *
     * Rules:
     * - isExpired = true ONLY when user has services and ALL of them are expired.
     * - If even one service is active, isExpired = false.
     * - If user has 0 services, isExpired = false.
     * - expiredAlert is populated when partial expiry exists (some expired, at least one active).
     *
     * @return array{
     *   isExpired: bool,
     *   expiredAlert: ?array{
     *     title: string,
     *     message: string,
     *     expired_services: array<array{id: int, name: string, end_date: ?string}>
     *   },
     *   has_services: bool,
     *   active_count: int,
     *   expired_count: int
     * }
     */
    public function getClientServiceStatus(User $user): array
    {
        $userServices = $user->userServices()
            ->where('status', '!=', 'cancelled')
            ->with('service')
            ->get();

        if ($userServices->isEmpty()) {
            return [
                'isExpired' => false,
                'expiredAlert' => null,
                'has_services' => false,
                'active_count' => 0,
                'expired_count' => 0,
            ];
        }

        $todayStr = today()->toDateString();
        $activeList = [];
        $expiredList = [];

        foreach ($userServices as $svc) {
            $endDateStr = $svc->end_date ? $svc->end_date->toDateString() : null;
            $isActive = ($svc->status === 'active') && ($endDateStr === null || $endDateStr >= $todayStr);

            if ($isActive) {
                $activeList[] = $svc;
            } else {
                $expiredList[] = $svc;
            }
        }

        $activeCount = count($activeList);
        $expiredCount = count($expiredList);

        // isExpired is true ONLY when client has services and ALL of them have expired
        $isExpired = ($activeCount === 0) && ($expiredCount > 0);

        // expiredAlert is present when partial expiry exists (at least one expired, but at least one active)
        $expiredAlert = null;
        if (! $isExpired && $expiredCount > 0 && $activeCount > 0) {
            $expiredAlert = [
                'title' => 'Service Subscription Expiry Notice',
                'message' => 'Some of your subscribed services have expired. Please contact our advisory desk for renewal.',
                'expired_services' => collect($expiredList)->map(function ($s) {
                    return [
                        'id' => $s->id,
                        'name' => $s->service_name ?: ($s->service?->name ?? 'Advisory Service'),
                        'end_date' => $s->end_date?->format('d M Y'),
                    ];
                })->values()->all(),
            ];
        }

        return [
            'isExpired' => $isExpired,
            'expiredAlert' => $expiredAlert,
            'has_services' => true,
            'active_count' => $activeCount,
            'expired_count' => $expiredCount,
        ];
    }
}
