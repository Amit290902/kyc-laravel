<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Jobs\SendFirebaseMessage;
use App\Models\Message;
use App\Models\User;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class MessageController extends Controller
{
    public function dashboard(): JsonResponse
    {
        $adminId = (int) Auth::guard('admin')->id();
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

        return ApiResponse::success([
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
            'recent' => $this->groupedMessagesQuery($adminId)->limit(8)->get(),
        ]);
    }

    /**
     * Return company credentials and API settings for external CRM integrations.
     */
    public function companyDetails(): JsonResponse
    {
        $admin = Auth::guard('admin')->user();
        if (! $admin) {
            return ApiResponse::error('Unauthorized', 401);
        }
        $adminId = (int) $admin->id;
        $base = Message::where('sender_admin_id', $adminId);

        $totalBroadcasts = (clone $base)->distinct('group_id')->count('group_id');
        $totalDelivered = (clone $base)->count();
        $totalRead = (clone $base)->whereNotNull('read_at')->count();
        $totalActiveClients = User::where('status', 'active')->count();

        $envToken = trim((string) config('services.external_api.token', ''));

        return ApiResponse::success([
            'company_details' => [
                'company_id' => 'MR_' . str_pad((string) $adminId, 4, '0', STR_PAD_LEFT),
                'company_name' => \App\Models\Setting::get('site_name', \App\Models\Setting::get('company_name', 'Moneyara Research')),
                'admin_name' => $admin->name,
                'admin_email' => $admin->email,
                'secure_key' => $envToken !== '' ? $envToken : $admin->getApiKey(),
                'total_active_clients' => $totalActiveClients,
                'total_broadcasts' => $totalBroadcasts,
                'total_delivered' => $totalDelivered,
                'total_read' => $totalRead,
                'api_endpoint' => url('/api/v1/send-message'),
                'get_messages_endpoint' => url('/api/v1/get-messages'),
            ]
        ], 'Company details fetched successfully');
    }

    public function recipients(Request $request): JsonResponse
    {
        $query = User::query()->select('id', 'uuid', 'name', 'email', 'status')
            ->where('status', 'active')->orderBy('name');

        if ($search = trim((string) $request->query('search'))) {
            $query->where(function ($builder) use ($search) {
                $builder->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        return ApiResponse::success($query->limit(200)->get());
    }

    public function index(Request $request): JsonResponse
    {
        $admin = Auth::guard('admin')->user();
        $adminId = $admin?->id;
        $isSuperAdmin = $admin && $admin->role === 'super_admin';

        // If ungrouped=1 or view=all is requested (for the dedicated Messages cards tab)
        if ($request->query('ungrouped') === '1' || $request->query('view') === 'all') {
            $query = Message::query()
                ->with(['recipient:id,uuid,name,email,phone,status']);

            // Show all messages to admins (sender_admin_id filter commented out per request)
            // if (! $isSuperAdmin && $adminId) {
            //     $query->where('sender_admin_id', $adminId);
            // }

            if ($search = trim((string) $request->query('search'))) {
                $query->where(function ($builder) use ($search) {
                    $builder->where('subject', 'like', "%{$search}%")
                        ->orWhere('message', 'like', "%{$search}%")
                        ->orWhereHas('recipient', function ($q) use ($search) {
                            $q->where('name', 'like', "%{$search}%")
                                ->orWhere('email', 'like', "%{$search}%")
                                ->orWhere('phone', 'like', "%{$search}%");
                        });
                });
            }

            if ($status = trim((string) $request->query('status'))) {
                if ($status === 'read') {
                    $query->whereNotNull('read_at');
                } elseif ($status === 'unread') {
                    $query->whereNull('read_at');
                }
            }

            $query->orderByDesc('sent_at')->orderByDesc('id');

            return response()->json($query->paginate(min(max((int) $request->query('per_page', 15), 5), 100)));
        }

        // Default: Grouped by broadcast group_id (for Send Messages side panel history)
        $query = Message::query();
        // Show all broadcast groups to admins (sender_admin_id filter commented out per request)
        // if (! $isSuperAdmin && $adminId) {
        //     $query->where('sender_admin_id', $adminId);
        // }

        if ($search = trim((string) $request->query('search'))) {
            $query->where(function ($builder) use ($search) {
                $builder->where('subject', 'like', "%{$search}%")
                    ->orWhere('message', 'like', "%{$search}%");
            });
        }

        $query->select([
            'group_id',
            DB::raw('MIN(id) as id'),
            DB::raw('MAX(subject) as subject'),
            DB::raw('MAX(message) as message'),
            DB::raw('MAX(attachment) as attachment'),
            DB::raw('COUNT(*) as recipient_count'),
            DB::raw('SUM(CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END) as read_count'),
            DB::raw('SUM(CASE WHEN read_at IS NULL THEN 1 ELSE 0 END) as unread_count'),
            DB::raw('MAX(sent_at) as sent_at'),
        ])->groupBy('group_id')->orderByDesc(DB::raw('MAX(sent_at)'));

        return response()->json($query->paginate(min(max((int) $request->query('per_page', 15), 5), 100)));
    }

    /**
     * Get active main services with their pricing packages and count of currently active subscribed clients.
     */
    public function services(): JsonResponse
    {
        $today = today()->toDateString();

        $services = \App\Models\Service::query()
            ->where('status', 'active')
            ->whereHas('pricings', fn ($q) => $q->where('status', 'active'))
            ->with([
                'category:id,name',
                'pricings' => fn ($q) => $q->where('status', 'active')->orderBy('sort_order', 'asc')->orderBy('id', 'asc'),
            ])
            ->orderBy('sort_order', 'asc')
            ->orderBy('id', 'asc')
            ->get()
            ->map(function ($s) use ($today) {
                // Count active clients whose subscription is currently valid (start_date <= today <= end_date)
                $activeClientsCount = \App\Models\UserService::query()
                    ->where('service_id', $s->id)
                    ->where('status', 'active')
                    ->where(function ($q) use ($today) {
                        $q->whereNull('start_date')->orWhere('start_date', '<=', $today);
                    })
                    ->where(function ($q) use ($today) {
                        $q->whereNull('end_date')->orWhere('end_date', '>=', $today);
                    })
                    ->whereHas('user', fn ($u) => $u->where('status', 'active'))
                    ->distinct('user_id')
                    ->count('user_id');

                return [
                    'id' => $s->id,
                    'name' => $s->name,
                    'slug' => $s->slug,
                    'category_id' => $s->category_id,
                    'category_name' => $s->category?->name ?? 'General',
                    'short_description' => $s->short_description,
                    'active_clients_count' => $activeClientsCount,
                    'pricings' => $s->pricings->map(fn ($p) => [
                        'id' => $p->id,
                        'name' => $p->name,
                        'duration' => $p->duration,
                        'price' => $p->price,
                        'price_display' => $p->price_display,
                    ]),
                ];
            });

        return ApiResponse::success($services, 'Services retrieved successfully.');
    }

    /**
     * External CRM API v1 endpoint: send messages by comma-separated/array mobile numbers
     * (and/or service_id), strictly verifying active & non-expired service subscriptions.
     * Never falls back to "all" clients.
     */
    public function sendExternal(Request $request): JsonResponse
    {
        $rawMobiles = $request->input('mobile')
            ?? $request->input('mobiles')
            ?? $request->input('mobile_numbers')
            ?? $request->input('phones')
            ?? $request->input('phone');

        $hasMobiles = is_array($rawMobiles)
            ? ! empty(array_filter($rawMobiles, fn ($v) => trim((string) $v) !== ''))
            : trim((string) $rawMobiles) !== '';

        $hasServiceIds = ! empty($request->input('service_ids')) && is_array($request->input('service_ids'));
        $rawServiceId = $request->input('service_id');
        $hasServiceId = ! empty($rawServiceId);

        if (! $hasMobiles && ! $hasServiceIds && ! $hasServiceId) {
            return response()->json([
                'success' => false,
                'message' => 'The mobile (comma-separated mobile numbers) or service_id field is required. Messages can only be sent to clients with active, non-expired services.',
                'errors' => [
                    'mobile' => ['The mobile field (comma-separated numbers or array) is required.'],
                ],
            ], 422);
        }

        return $this->store($request);
    }

    /**
     * Parse comma/newline-separated string or array of mobile numbers into unique lookup variants
     * and resolve active client IDs whose service subscription is active & not expired.
     *
     * @param array|string $rawMobiles
     * @param array<int> $serviceIds
     * @return array{valid_user_ids: array<int>, matched_count: int, total_numbers: int}
     */
    protected function resolveActiveUsersByMobiles(array|string $rawMobiles, array $serviceIds = []): array
    {
        $tokens = [];
        if (is_array($rawMobiles)) {
            foreach ($rawMobiles as $item) {
                if (is_string($item) || is_numeric($item)) {
                    $parts = preg_split('/[\s,;]+/', trim((string) $item), -1, PREG_SPLIT_NO_EMPTY);
                    if ($parts) {
                        array_push($tokens, ...$parts);
                    }
                }
            }
        } else {
            $parts = preg_split('/[\s,;]+/', trim((string) $rawMobiles), -1, PREG_SPLIT_NO_EMPTY);
            if ($parts) {
                $tokens = $parts;
            }
        }

        $tokens = array_values(array_unique(array_filter(array_map('trim', $tokens))));
        if (empty($tokens)) {
            return ['valid_user_ids' => [], 'matched_count' => 0, 'total_numbers' => 0];
        }

        $lookupVariants = [];
        $tenDigitTargets = [];

        foreach ($tokens as $tok) {
            $lookupVariants[$tok] = true;
            $digits = preg_replace('/\D/', '', $tok);
            if ($digits !== '') {
                $lookupVariants[$digits] = true;
                if (strlen($digits) >= 10) {
                    $ten = substr($digits, -10);
                    $tenDigitTargets[$ten] = true;
                    $lookupVariants[$ten] = true;
                    $lookupVariants['+91' . $ten] = true;
                    $lookupVariants['91' . $ten] = true;
                    $lookupVariants['0' . $ten] = true;
                    $lookupVariants['+91 ' . $ten] = true;
                }
            }
        }

        $matchedUsersMap = [];
        $allVariants = array_keys($lookupVariants);

        // Batch exact/common IN queries (safe from MySQL 65,535 placeholder limit even for 1,00,000+ numbers)
        foreach (array_chunk($allVariants, 1000) as $chunk) {
            $rows = User::query()
                ->where('status', 'active')
                ->whereIn('phone', $chunk)
                ->get(['id', 'phone']);

            foreach ($rows as $row) {
                $matchedUsersMap[(int) $row->id] = true;
                $rowDigits = preg_replace('/\D/', '', (string) $row->phone);
                if (strlen($rowDigits) >= 10) {
                    unset($tenDigitTargets[substr($rowDigits, -10)]);
                }
            }
        }

        // Normalized fallback only for any remaining 10-digit numbers stored with hyphens/spaces
        if (! empty($tenDigitTargets)) {
            $remainingTens = array_keys($tenDigitTargets);
            foreach (array_chunk($remainingTens, 500) as $tenChunk) {
                $placeholders = implode(',', array_fill(0, count($tenChunk), '?'));
                $rows = User::query()
                    ->where('status', 'active')
                    ->whereNotNull('phone')
                    ->whereRaw(
                        "RIGHT(REPLACE(REPLACE(REPLACE(REPLACE(phone, '+', ''), ' ', ''), '-', ''), '(', ''), 10) IN ({$placeholders})",
                        $tenChunk
                    )
                    ->get(['id']);

                foreach ($rows as $row) {
                    $matchedUsersMap[(int) $row->id] = true;
                }
            }
        }

        $matchedUserIds = array_keys($matchedUsersMap);
        if (empty($matchedUserIds)) {
            return [
                'valid_user_ids' => [],
                'matched_count' => 0,
                'total_numbers' => count($tokens),
            ];
        }

        $today = today()->toDateString();
        $validUserMap = [];

        foreach (array_chunk($matchedUserIds, 1000) as $idChunk) {
            $ids = \App\Models\UserService::query()
                ->whereIn('user_id', $idChunk)
                ->where('status', 'active')
                ->when(! empty($serviceIds), fn ($q) => $q->whereIn('service_id', $serviceIds))
                ->where(function ($q) use ($today) {
                    $q->whereNull('start_date')->orWhere('start_date', '<=', $today);
                })
                ->where(function ($q) use ($today) {
                    $q->whereNull('end_date')->orWhere('end_date', '>=', $today);
                })
                ->pluck('user_id')
                ->all();

            foreach ($ids as $uid) {
                $validUserMap[(int) $uid] = true;
            }
        }

        return [
            'valid_user_ids' => array_keys($validUserMap),
            'matched_count' => count($matchedUserIds),
            'total_numbers' => count($tokens),
        ];
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mobile' => ['nullable'],
            'mobiles' => ['nullable'],
            'mobile_numbers' => ['nullable'],
            'phones' => ['nullable'],
            'phone' => ['nullable'],
            'service_id' => ['nullable'],
            'service_ids' => ['nullable', 'array'],
            'service_ids.*' => ['integer', 'exists:services,id'],
            'audience' => ['nullable', Rule::in(['all', 'selected', 'service', 'mobile'])],
            'user_ids' => ['nullable', 'array', 'max:500'],
            'user_ids.*' => ['integer', 'exists:users,id'],
            'subject' => ['nullable', 'string', 'max:500'],
            'message' => ['required', 'string', 'max:10000'],
            'image' => ['nullable', 'file', 'image', 'mimes:jpeg,jpg,png,gif,webp', 'max:10240'],
        ]);

        $adminId = Auth::guard('admin')->id();
        $today = today()->toDateString();
        $targetSubject = trim($validated['subject'] ?? '');
        $mobileStats = null;

        // Normalize service IDs: support multi-select array `service_ids`, single `service_id`, or comma-separated string
        $serviceIds = [];
        if (! empty($validated['service_ids']) && is_array($validated['service_ids'])) {
            $serviceIds = array_values(array_filter(array_map('intval', $validated['service_ids'])));
        } elseif (! empty($validated['service_id'])) {
            if (is_array($validated['service_id'])) {
                $serviceIds = array_values(array_filter(array_map('intval', $validated['service_id'])));
            } elseif (is_string($validated['service_id']) && str_contains($validated['service_id'], ',')) {
                $serviceIds = array_values(array_filter(array_map('intval', explode(',', $validated['service_id']))));
            } else {
                $serviceIds = array_values(array_filter([(int) $validated['service_id']]));
            }
        }

        // Check if mobile number(s) provided (comma-separated string or array)
        $rawMobiles = $request->input('mobile')
            ?? $request->input('mobiles')
            ?? $request->input('mobile_numbers')
            ?? $request->input('phones')
            ?? $request->input('phone');

        $hasMobiles = is_array($rawMobiles)
            ? ! empty(array_filter($rawMobiles, fn ($v) => trim((string) $v) !== ''))
            : trim((string) $rawMobiles) !== '';

        // 1. Target by Mobile Number(s) - Verifies each client's service is active & not expired
        if ($hasMobiles) {
            $mobileStats = $this->resolveActiveUsersByMobiles($rawMobiles, $serviceIds);

            if (empty($targetSubject)) {
                $targetSubject = Str::limit(strip_tags($validated['message']), 60, '...') ?: 'Moneyara Advisory';
            }

            $validIds = $mobileStats['valid_user_ids'];
            if (! empty($validated['user_ids'])) {
                $allowedSet = array_flip(array_map('intval', $validated['user_ids']));
                $validIds = array_values(array_filter($validIds, fn ($id) => isset($allowedSet[$id])));
            }

            if (empty($validIds)) {
                return response()->json([
                    'success' => false,
                    'message' => 'No active clients with a valid, non-expired service found for the provided mobile number(s). Expired or unsubscribed clients were skipped.',
                    'data' => [
                        'total_numbers_received' => $mobileStats['total_numbers'],
                        'matched_clients_count' => $mobileStats['matched_count'],
                        'eligible_active_count' => 0,
                        'skipped_count' => $mobileStats['total_numbers'],
                    ],
                ], 422);
            }

            $users = collect($validIds)->map(fn ($id) => (object) ['id' => $id]);
        // 2. Target by Main Service(s) - Supports Multi-Select with unique client deduplication
        } elseif (! empty($serviceIds)) {
            $services = \App\Models\Service::whereIn('id', $serviceIds)->get();
            if ($services->isEmpty()) {
                return response()->json(['message' => 'Selected service(s) not found.'], 422);
            }

            if (empty($targetSubject)) {
                $targetSubject = ! empty($validated['message'])
                    ? Str::limit(strip_tags($validated['message']), 60, '...')
                    : 'Moneyara Advisory';
            }

            // Centralized service expiry validation: only clients with active, non-expired subscription receive message
            // Deduplicated across multiple selected services
            $validUserIds = app(\App\Services\ClientServiceExpiryService::class)->getActiveClientIdsForServices($serviceIds);

            $users = User::query()
                ->where('status', 'active')
                ->whereIn('id', $validUserIds)
                ->when(! empty($validated['user_ids']), fn ($q) => $q->whereIn('id', $validated['user_ids']))
                ->get(['id']);

            if ($users->isEmpty()) {
                $serviceNames = $services->pluck('name')->implode(', ');
                return response()->json([
                    'message' => "No active clients with a currently valid subscription found for selected service(s): \"{$serviceNames}\". Clients whose plan has expired or not yet started are skipped.",
                ], 422);
            }
        } else {
            // Fallback for direct user targeting or external API
            if (empty($targetSubject)) {
                $targetSubject = ! empty($validated['message'])
                    ? Str::limit(strip_tags($validated['message']), 60, '...')
                    : 'Moneyara Advisory';
            }

            $users = User::query()->where('status', 'active')
                ->when(($validated['audience'] ?? 'all') === 'selected', fn ($query) => $query->whereIn('id', $validated['user_ids'] ?? []))
                ->get(['id']);

            if ($users->isEmpty()) {
                return response()->json(['message' => 'No active recipients were selected.'], 422);
            }
        }

        $groupId = (string) Str::uuid();
        $sentAt = now();

        // Handle optional instant attachment upload if provided with the message creation
        $attachmentData = null;
        $attachmentUrl = null;
        if ($request->hasFile('image')) {
            $file = $request->file('image');
            $fileName = $file->getClientOriginalName();
            $fileType = $file->getClientMimeType();
            $fileSize = $file->getSize();

            $storedPath = $file->store('attachments/messages', 'public');
            $attachmentUrl = '/storage/' . $storedPath;

            $attachmentData = \App\Models\Attachment::create([
                'group_id' => $groupId,
                'file_path' => $storedPath,
                'file_url' => $attachmentUrl,
                'file_name' => $fileName,
                'file_type' => $fileType,
                'file_size' => $fileSize,
            ]);
        }

        DB::transaction(function () use ($users, $targetSubject, $validated, $adminId, $groupId, $sentAt, $attachmentUrl) {
            foreach ($users->chunk(250) as $chunk) {
                $messages = [];

                foreach ($chunk as $user) {
                    $messages[] = [
                        'group_id' => $groupId,
                        'sender_admin_id' => $adminId,
                        'recipient_user_id' => $user->id,
                        'subject' => $targetSubject,
                        'message' => trim($validated['message']),
                        'attachment' => $attachmentUrl,
                        'status' => 'sent',
                        'sent_at' => $sentAt,
                        'created_at' => $sentAt,
                        'updated_at' => $sentAt,
                    ];
                }

                Message::insert($messages);
            }
        });

        // Persisted messages remain the source of truth; push delivery runs after commit.
        $recipientUserIds = $users->pluck('id')->all();
        try {
            $pushPayload = [
                'type' => 'message',
                'group_id' => $groupId,
                'link' => '/client/messages',
                'click_action' => 'FLUTTER_NOTIFICATION_CLICK',
            ];

            if ($attachmentUrl) {
                $pushPayload['attachment'] = url($attachmentUrl);
                $pushPayload['image'] = url($attachmentUrl);
            }

            // Firebase notification title is fixed to "Moneyara Research" and body contains only the entered message as per Task 3
            foreach (array_chunk($recipientUserIds, 1000) as $pushChunk) {
                SendFirebaseMessage::dispatch(
                    $pushChunk,
                    'Moneyara Research',
                    trim($validated['message']),
                    $pushPayload
                );
            }
        } catch (\Throwable $e) {
            Log::warning('Firebase notification dispatch failed: ' . $e->getMessage(), [
                'group_id' => $groupId,
                'exception' => $e,
            ]);
        }

        $responseData = [
            'group_id' => $groupId,
            'subject' => $targetSubject,
            'recipient_count' => $users->count(),
            'attachment' => $attachmentData,
            'attachment_url' => $attachmentUrl ? url($attachmentUrl) : null,
            'firebase' => [
                'queued' => true,
                'recipient_count' => count($recipientUserIds),
            ],
        ];

        if ($mobileStats !== null) {
            $responseData['total_numbers_received'] = $mobileStats['total_numbers'];
            $responseData['matched_clients_count'] = $mobileStats['matched_count'];
            $responseData['skipped_count'] = max(0, $mobileStats['total_numbers'] - $users->count());
        }

        return ApiResponse::success($responseData, "Broadcast sent successfully to {$users->count()} active client(s).");
    }

    /**
     * Global REST API for external CRM integrations:
     * Retrieve broadcast messages for a client authenticated via their SOS key.
     */
    public function getMessages(Request $request): JsonResponse
    {
        $sos = trim((string) (
            $request->query('sos')
            ?? $request->input('sos')
            ?? $request->header('X-SOS')
            ?? $request->header('X-User-SOS')
            ?? ''
        ));

        // If bearer token looks like an SOS key or if no sos provided
        $bearer = $request->bearerToken();
        if (empty($sos) && ! empty($bearer)) {
            if (str_starts_with($bearer, 'SOS_') || strlen($bearer) >= 16) {
                if (User::where('sos', $bearer)->exists()) {
                    $sos = $bearer;
                }
            }
        }

        $user = null;

        if (! empty($sos)) {
            $user = User::where('sos', $sos)->first();
            if (! $user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid SOS authentication key. No client record found matching the provided SOS.',
                ], 401);
            }
        } else {
            // Support Admin Bearer token inspecting a specific user
            $admin = Auth::guard('admin')->user();
            if ($admin) {
                $targetUserId = $request->query('user_id') ?? $request->input('user_id');
                if ($targetUserId) {
                    $user = User::find($targetUserId);
                    if (! $user) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Target user account not found.',
                        ], 404);
                    }
                } else {
                    return response()->json([
                        'success' => false,
                        'message' => 'Please provide the client "sos" key (or "user_id" for admin) to retrieve messages.',
                    ], 422);
                }
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Authentication failed. Please provide the client "sos" key via parameter (?sos=...), body {"sos": "..."}, or X-SOS header.',
                ], 401);
            }
        }

        // Base query for messages for this user
        $query = Message::query()
            ->where('recipient_user_id', $user->id)
            ->with('sender:id,name,email');

        // Optional search filter
        if ($search = trim((string) ($request->query('search') ?? $request->input('search') ?? ''))) {
            $query->where(function ($b) use ($search) {
                $b->where('subject', 'like', "%{$search}%")
                  ->orWhere('message', 'like', "%{$search}%");
            });
        }

        // Optional status filter ('read', 'unread')
        $status = strtolower(trim((string) ($request->query('status') ?? $request->input('status') ?? '')));
        if ($status === 'read') {
            $query->whereNotNull('read_at');
        } elseif ($status === 'unread') {
            $query->whereNull('read_at');
        }

        // Optional auto-mark as read
        if ($request->boolean('mark_read') || $request->input('mark_all_read') == '1') {
            Message::where('recipient_user_id', $user->id)
                ->whereNull('read_at')
                ->update(['read_at' => now(), 'status' => 'read']);
        }

        // Metrics for this client
        $totalMessages = Message::where('recipient_user_id', $user->id)->count();
        $unreadMessages = Message::where('recipient_user_id', $user->id)->whereNull('read_at')->count();
        $readMessages = Message::where('recipient_user_id', $user->id)->whereNotNull('read_at')->count();

        $perPage = min(max((int) ($request->query('per_page') ?? $request->input('per_page') ?? 25), 1), 100);
        $paginator = $query->latest('sent_at')->paginate($perPage);

        $formattedMessages = collect($paginator->items())->map(function (Message $msg) {
            return [
                'id' => $msg->id,
                'group_id' => $msg->group_id,
                'subject' => $msg->subject ?? '',
                'title' => $msg->subject ?? '',
                'message' => $msg->message,
                'attachment' => $msg->attachment ? url($msg->attachment) : null,
                'sender' => $msg->sender?->name ?? 'Moneyara Research',
                'status' => $msg->read_at ? 'read' : ($msg->status ?: 'delivered'),
                'is_read' => $msg->read_at !== null,
                'sent_at' => $msg->sent_at?->toIso8601String(),
                'sent_at_formatted' => $msg->sent_at?->format('d M Y, h:i A'),
                'read_at' => $msg->read_at?->toIso8601String(),
            ];
        });

        return response()->json([
            'success' => true,
            'message' => 'Broadcast messages fetched successfully.',
            'data' => [
                'client' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'sos' => $user->sos,
                    'status' => $user->status,
                ],
                'metrics' => [
                    'total' => $totalMessages,
                    'unread' => $unreadMessages,
                    'read' => $readMessages,
                ],
                'messages' => $formattedMessages,
                'pagination' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'has_more' => $paginator->hasMorePages(),
                ],
            ],
        ]);
    }

    /**
     * Upload an image attachment for a broadcast message group.
     * The image is saved once in storage and linked to all recipients of that group.
     */
    public function uploadAttachment(Request $request, string $groupId): JsonResponse
    {
        $messages = Message::where('group_id', $groupId)->get();
        if ($messages->isEmpty()) {
            return ApiResponse::error('Broadcast message group not found.', 404);
        }

        $request->validate([
            'image' => ['required', 'file', 'image', 'mimes:jpeg,jpg,png,gif,webp', 'max:10240'],
        ], [
            'image.required' => 'Please select an image file to upload.',
            'image.file' => 'The uploaded file is invalid.',
            'image.image' => 'Only image files (PNG, JPG, JPEG, WEBP, GIF) are allowed as attachments.',
            'image.mimes' => 'Only image files (PNG, JPG, JPEG, WEBP, GIF) are allowed as attachments.',
            'image.max' => 'Attachment image size cannot exceed 10 MB.',
        ]);

        $file = $request->file('image');
        $fileName = $file->getClientOriginalName();
        $fileType = $file->getClientMimeType();
        $fileSize = $file->getSize();

        // Check if there is an existing attachment to delete old file
        $existing = \App\Models\Attachment::where('group_id', $groupId)->first();
        if ($existing && $existing->file_path && \Illuminate\Support\Facades\Storage::disk('public')->exists($existing->file_path)) {
            \Illuminate\Support\Facades\Storage::disk('public')->delete($existing->file_path);
        }

        // Store file once in storage/app/public/attachments/messages
        $storedPath = $file->store('attachments/messages', 'public');
        $fileUrl = '/storage/' . $storedPath;

        // Save single record in attachments table for this group_id
        $attachment = \App\Models\Attachment::updateOrCreate(
            ['group_id' => $groupId],
            [
                'file_path' => $storedPath,
                'file_url' => $fileUrl,
                'file_name' => $fileName,
                'file_type' => $fileType,
                'file_size' => $fileSize,
            ]
        );

        // Update all related messages for this group_id so all clients get the same attachment URL
        Message::where('group_id', $groupId)->update(['attachment' => $fileUrl]);

        return ApiResponse::success([
            'group_id' => $groupId,
            'attachment' => $attachment,
            'file_url' => url($fileUrl),
            'full_url' => url($fileUrl),
            'relative_url' => $fileUrl,
        ], 'Attachment image uploaded and linked successfully.');
    }

    /**
     * Get attachment info for a broadcast group.
     */
    public function getAttachment(string $groupId): JsonResponse
    {
        $attachment = \App\Models\Attachment::where('group_id', $groupId)->first();
        if (! $attachment) {
            return ApiResponse::error('Attachment not found for this message group.', 404);
        }

        return ApiResponse::success([
            'group_id' => $groupId,
            'attachment' => $attachment,
            'file_url' => url($attachment->file_url),
            'full_url' => url($attachment->file_url),
            'file_name' => $attachment->file_name,
            'file_type' => $attachment->file_type,
            'file_size' => $attachment->file_size,
        ], 'Attachment retrieved successfully.');
    }

    /**
     * Delete attachment from storage and DB for a broadcast group.
     */
    public function deleteAttachment(string $groupId): JsonResponse
    {
        $existing = \App\Models\Attachment::where('group_id', $groupId)->first();
        if ($existing) {
            if ($existing->file_path && \Illuminate\Support\Facades\Storage::disk('public')->exists($existing->file_path)) {
                \Illuminate\Support\Facades\Storage::disk('public')->delete($existing->file_path);
            }
            $existing->delete();
        }

        Message::where('group_id', $groupId)->update(['attachment' => null]);

        return ApiResponse::success(['group_id' => $groupId], 'Attachment removed successfully.');
    }

    private function groupedMessagesQuery(int $adminId)
    {
        return Message::query()
            ->where('sender_admin_id', $adminId)
            ->select([
                'group_id',
                DB::raw('MIN(id) as id'),
                DB::raw('MAX(subject) as subject'),
                DB::raw('MAX(message) as message'),
                DB::raw('MAX(attachment) as attachment'),
                DB::raw('COUNT(*) as recipient_count'),
                DB::raw('SUM(CASE WHEN read_at IS NOT NULL THEN 1 ELSE 0 END) as read_count'),
                DB::raw('SUM(CASE WHEN read_at IS NULL THEN 1 ELSE 0 END) as unread_count'),
                DB::raw('MAX(sent_at) as sent_at'),
            ])
            ->groupBy('group_id')
            ->orderByDesc(DB::raw('MAX(sent_at)'));
    }
}