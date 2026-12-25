<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ClientNotification;
use App\Models\Invoice;
use App\Models\Service;
use App\Models\User;
use App\Models\UserService as AssignedUserService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class ExternalClientController extends Controller
{
    /**
     * Unified External API: Create a new Client and assign a Service in one call.
     *
     * Authenticated via static API key (Bearer / X-Api-Key) through admin.token middleware.
     */
    public function createClientAndAssignService(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:20'],
            'password' => ['nullable', 'string', 'min:6', 'max:100'],
            'status' => ['nullable', 'in:active,inactive,blocked'],
            'service_id' => ['required_without:service_name', 'nullable', 'integer', 'exists:services,id'],
            'service_name' => ['required_without:service_id', 'nullable', 'string', 'max:255'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after_or_equal:start_date'],
            'service_status' => ['nullable', 'in:active,inactive,expired,pending,cancelled'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ], [
            'email.unique' => 'A client with this email address already exists.',
            'service_id.required_without' => 'Either service_name or service_id is required.',
            'service_name.required_without' => 'Either service_name or service_id is required.',
            'end_date.after_or_equal' => 'The end_date must be on or after start_date.',
        ]);

        // Enforce unique mobile number (normalized 10-digit or exact) so duplicate client records cannot be created
        $normalizedPhone = null;
        if (! empty($validated['phone']) && trim((string) $validated['phone']) !== '') {
            $rawPhone = trim((string) $validated['phone']);
            $digits = preg_replace('/\D/', '', $rawPhone);
            $ten = strlen($digits) >= 10 ? substr($digits, -10) : $digits;
            $normalizedPhone = strlen($ten) === 10 ? $ten : $rawPhone;

            $candidates = array_values(array_unique(array_filter([$rawPhone, $digits, $ten, '+91' . $ten, '91' . $ten, '0' . $ten])));
            if (User::whereIn('phone', $candidates)->exists()) {
                throw ValidationException::withMessages([
                    'phone' => ['A client with this mobile number already exists.'],
                ]);
            }
        }

        // Resolve target Service by ID or Name (case-insensitive)
        $serviceQuery = Service::with([
            'category',
            'pricings' => fn ($q) => $q->where('status', 'active')->orderBy('sort_order', 'asc'),
        ]);

        $service = null;
        if (! empty($validated['service_id'])) {
            $service = $serviceQuery->find($validated['service_id']);
        } elseif (! empty($validated['service_name'])) {
            $serviceNameInput = trim((string) $validated['service_name']);
            $service = (clone $serviceQuery)
                ->whereRaw('LOWER(TRIM(name)) = ?', [strtolower($serviceNameInput)])
                ->first();

            if (! $service) {
                $service = (clone $serviceQuery)
                    ->where('name', 'like', '%' . $serviceNameInput . '%')
                    ->first();
            }
        }

        if (! $service) {
            throw ValidationException::withMessages([
                'service_name' => ['The specified service was not found in the system.'],
            ]);
        }

        $adminId = Auth::guard('admin')->id();
        $plainPassword = ! empty($validated['password'])
            ? (string) $validated['password']
            : (string) random_int(10000000, 99999999);

        $email = strtolower(trim($validated['email']));
        $startDate = date('Y-m-d', strtotime($validated['start_date']));
        $endDate = date('Y-m-d', strtotime($validated['end_date']));
        $clientStatus = $validated['status'] ?? 'active';
        $serviceStatus = $validated['service_status'] ?? 'active';
        $notes = $validated['notes'] ?? null;

        $result = DB::transaction(function () use (
            $validated,
            $email,
            $normalizedPhone,
            $plainPassword,
            $clientStatus,
            $service,
            $startDate,
            $endDate,
            $serviceStatus,
            $notes,
            $adminId
        ) {
            // 1. Create Client (plain password matching client auth flow)
            $user = User::create([
                'name' => trim($validated['name']),
                'email' => $email,
                'phone' => $normalizedPhone,
                'password' => $plainPassword,
                'status' => $clientStatus,
            ]);

            // 2. Assign Service with start_date & end_date
            $primaryPricing = $service->pricings->first();
            $durationStr = $primaryPricing?->duration ?: ($service->duration ?: 'Standard');
            $planNameStr = $primaryPricing?->name ?: $durationStr;

            $assignedService = AssignedUserService::create([
                'user_id' => $user->id,
                'service_id' => $service->id,
                'service_category_id' => $service->category_id,
                'service_pricing_id' => $primaryPricing?->id,
                'service_name' => $service->name,
                'category_name' => $service->category?->name,
                'plan_name' => $planNameStr,
                'start_date' => $startDate,
                'end_date' => $endDate,
                'assigned_by_admin_id' => $adminId,
                'status' => $serviceStatus,
                'notes' => $notes,
            ]);

            // 3. Auto-create pending invoice matching UserServicesController flow
            $invoice = null;
            try {
                $price = floatval($primaryPricing?->price ?? $service->price ?? 0);
                $gstApplicable = $primaryPricing ? (bool) ($primaryPricing->gst_applicable ?? true) : true;
                $taxRate = $gstApplicable ? 18.00 : 0.00;
                $taxAmount = round(($price * $taxRate) / 100, 2);
                $totalAmount = round($price + $taxAmount, 2);

                $invoice = Invoice::create([
                    'user_id' => $user->id,
                    'user_service_id' => $assignedService->id,
                    'service_id' => $service->id,
                    'service_pricing_id' => $primaryPricing?->id,
                    'service_name' => $service->name,
                    'category_name' => $service->category?->name,
                    'plan_name' => $planNameStr,
                    'duration' => $durationStr,
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'subtotal' => $price,
                    'tax_rate' => $taxRate,
                    'tax_amount' => $taxAmount,
                    'total_amount' => $totalAmount,
                    'currency' => 'INR',
                    'status' => 'pending',
                    'created_by_admin_id' => $adminId,
                    'notes' => $notes,
                ]);
            } catch (\Throwable $e) {
                Log::warning('External API: Automatic invoice creation failed: ' . $e->getMessage());
            }

            // 4. Welcome onsite notification
            try {
                ClientNotification::create([
                    'user_id' => $user->id,
                    'type' => 'welcome',
                    'title' => 'Welcome to Worth Market Research!',
                    'message' => "Your account has been created and {$service->name} has been assigned.",
                    'link' => '/client/dashboard',
                ]);
            } catch (\Throwable $e) {
                Log::warning('External API: Welcome notification skipped: ' . $e->getMessage());
            }

            return [
                'user' => $user,
                'assigned_service' => $assignedService,
                'invoice' => $invoice,
            ];
        });

        /** @var User $user */
        $user = $result['user'];
        /** @var AssignedUserService $assignedService */
        $assignedService = $result['assigned_service'];
        /** @var Invoice|null $invoice */
        $invoice = $result['invoice'];

        return ApiResponse::success([
            'client' => [
                'id' => $user->id,
                'uuid' => $user->uuid,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'password' => $plainPassword,
                'sos' => $user->sos ?? $user->getSos(),
                'status' => $user->status,
                'created_at' => $user->created_at?->toIso8601String(),
            ],
            'assigned_service' => [
                'id' => $assignedService->id,
                'service_id' => $assignedService->service_id,
                'service_name' => $assignedService->service_name,
                'category_name' => $assignedService->category_name,
                'plan_name' => $assignedService->plan_name,
                'start_date' => $assignedService->start_date?->format('Y-m-d') ?? $startDate,
                'end_date' => $assignedService->end_date?->format('Y-m-d') ?? $endDate,
                'status' => $assignedService->status,
            ],
            'invoice' => $invoice ? [
                'id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'total_amount' => (float) $invoice->total_amount,
                'status' => $invoice->status,
            ] : null,
        ], "Client '{$user->name}' created and service '{$assignedService->service_name}' assigned successfully.", 201);
    }
}
