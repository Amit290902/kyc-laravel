<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\Service;
use App\Models\ServicePricing;
use App\Models\UserService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ServiceAssignmentManager
{
    public const OVERLAP_MESSAGE = 'This service is already assigned to the client. Please remove the existing service selection and select the required services again.';

    public static function nextAvailableStartDate(int $userId, int $serviceId): ?string
    {
        $assignments = UserService::query()
            ->where('user_id', $userId)
            ->where('service_id', $serviceId)
            ->get(['end_date']);

        if ($assignments->contains(fn (UserService $assignment) => $assignment->end_date === null)) {
            return null;
        }

        $latestEndDate = $assignments->pluck('end_date')->filter()->max();
        $nextDate = $latestEndDate
            ? Carbon::parse($latestEndDate)->addDay()->toDateString()
            : today()->toDateString();

        return max(today()->toDateString(), $nextDate);
    }

    public static function assertNoDateOverlap(
        int $userId,
        int $serviceId,
        string $startDate,
        ?string $endDate,
        ?int $ignoreAssignmentId = null,
    ): void {
        $query = UserService::query()
            ->where('user_id', $userId)
            ->where('service_id', $serviceId);

        if ($ignoreAssignmentId !== null) {
            $query->where('id', '<>', $ignoreAssignmentId);
        }

        if ($endDate !== null) {
            $query->where(function ($dates) use ($endDate) {
                $dates->whereNull('start_date')->orWhereDate('start_date', '<=', $endDate);
            });
        }

        $query->where(function ($dates) use ($startDate) {
            $dates->whereNull('end_date')->orWhereDate('end_date', '>=', $startDate);
        })->lockForUpdate();

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'service_ids' => [self::OVERLAP_MESSAGE],
            ]);
        }
    }

    public static function createInvoiceForAssignment(
        UserService $assignment,
        Service $service,
        ?ServicePricing $pricing,
        float $price,
        bool $gstApplicable,
        ?int $adminId,
        ?string $notes = null,
    ): Invoice {
        $taxRate = $gstApplicable ? 18.00 : 0.00;
        $taxAmount = round(($price * $taxRate) / 100, 2);
        $duration = $pricing?->duration ?: ($service->duration ?: 'Standard');

        return Invoice::create([
            'user_id' => $assignment->user_id,
            'user_service_id' => $assignment->id,
            'service_id' => $assignment->service_id,
            'service_pricing_id' => $pricing?->id,
            'service_name' => $assignment->service_name ?: $service->name,
            'category_name' => $assignment->category_name ?: $service->category?->name,
            'plan_name' => $assignment->plan_name ?: ($pricing?->name ?: $duration),
            'duration' => $duration,
            'start_date' => $assignment->start_date,
            'end_date' => $assignment->end_date,
            'subtotal' => $price,
            'tax_rate' => $taxRate,
            'tax_amount' => $taxAmount,
            'total_amount' => round($price + $taxAmount, 2),
            'currency' => 'INR',
            'status' => 'pending',
            'created_by_admin_id' => $adminId,
            'notes' => $notes ?? $assignment->notes,
        ]);
    }
}
