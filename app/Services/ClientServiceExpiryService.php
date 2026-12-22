<?php

namespace App\Services;

use App\Models\User;
use App\Models\UserService;
use Carbon\CarbonInterface;

class ClientServiceExpiryService
{
    /**
     * Get unique active user IDs for given service IDs whose assignment is active and currently valid.
     *
     * @param array<int> $serviceIds
     * @param CarbonInterface|null $date
     * @return array<int>
     */
    public function getActiveClientIdsForServices(array $serviceIds, ?CarbonInterface $date = null): array
    {
        if (empty($serviceIds)) {
            return [];
        }

        $checkDate = $date ? $date->toDateString() : today()->toDateString();

        return UserService::query()
            ->whereIn('service_id', $serviceIds)
            ->where('status', 'active')
            ->where(function ($q) use ($checkDate) {
                $q->whereNull('start_date')->orWhere('start_date', '<=', $checkDate);
            })
            ->where(function ($q) use ($checkDate) {
                $q->whereNull('end_date')->orWhere('end_date', '>=', $checkDate);
            })
            ->whereHas('user', fn ($u) => $u->where('status', 'active'))
            ->pluck('user_id')
            ->unique()
            ->values()
            ->all();
    }

    /**
     * Determine comprehensive service expiry status and access payload for a client.
     * Compatible with Web Client Panel and Flutter Mobile Application.
     *
     * @param User $user
     * @param CarbonInterface|null $date
     * @return array{
     *     isExpired: bool,
     *     expiredAlert: array{message: string, services: array<array{id: int, user_service_id: int, name: string, expiryDate: string|null, status: string}>}|null,
     *     serviceAccess: array{
     *         hasActiveServices: bool,
     *         activeServicesCount: int,
     *         expiredServicesCount: int,
     *         canViewServiceMessages: bool
     *     }
     * }
     */
    public function getClientExpiryStatus(User $user, ?CarbonInterface $date = null): array
    {
        $checkDate = $date ? $date->toDateString() : today()->toDateString();

        // Retrieve all service assignments for this user
        $userServices = UserService::query()
            ->where('user_id', $user->id)
            ->with(['service:id,name', 'pricing:id,duration,price'])
            ->get();

        // If client has never been assigned any service, preserve default non-expired access
        if ($userServices->isEmpty()) {
            return [
                'isExpired' => false,
                'expiredAlert' => null,
                'serviceAccess' => [
                    'hasActiveServices' => false,
                    'activeServicesCount' => 0,
                    'expiredServicesCount' => 0,
                    'canViewServiceMessages' => true,
                ],
            ];
        }

        $activeServices = collect();
        $expiredServices = collect();

        foreach ($userServices as $assignment) {
            $isStatusActive = ($assignment->status === 'active');
            $started = ! $assignment->start_date || $assignment->start_date->toDateString() <= $checkDate;
            $notEnded = ! $assignment->end_date || $assignment->end_date->toDateString() >= $checkDate;

            if ($isStatusActive && $started && $notEnded) {
                $activeServices->push($assignment);
            } else {
                $isExpiredByDate = $assignment->end_date && $assignment->end_date->toDateString() < $checkDate;
                if ($assignment->status === 'expired' || $isExpiredByDate || (! $isStatusActive && $assignment->end_date)) {
                    $expiredServices->push($assignment);
                }
            }
        }

        $hasActive = $activeServices->isNotEmpty();
        $hasExpired = $expiredServices->isNotEmpty();
        $isAllExpired = (! $hasActive && $hasExpired);

        $expiredAlert = null;
        if ($hasExpired) {
            $servicesData = $expiredServices->map(function (UserService $us) {
                return [
                    'id' => (int) ($us->service_id ?: $us->id),
                    'user_service_id' => (int) $us->id,
                    'name' => (string) ($us->service_name ?: ($us->service?->name ?? 'Assigned Service')),
                    'expiryDate' => $us->end_date ? $us->end_date->toDateString() : null,
                    'status' => (string) $us->status,
                ];
            })->values()->all();

            $alertMessage = $hasActive
                ? 'Some of your services have expired. Please renew to continue receiving recommendations for those services.'
                : 'Your services have expired. Please contact our team to renew your services.';

            $expiredAlert = [
                'message' => $alertMessage,
                'services' => $servicesData,
            ];
        }

        return [
            'isExpired' => $isAllExpired,
            'is_expired' => $isAllExpired ? 1 : 0,
            'expiredAlert' => $expiredAlert,
            'serviceAccess' => [
                'hasActiveServices' => $hasActive,
                'activeServicesCount' => $activeServices->count(),
                'expiredServicesCount' => $expiredServices->count(),
                'canViewServiceMessages' => ! $isAllExpired,
            ],
        ];
    }
}
