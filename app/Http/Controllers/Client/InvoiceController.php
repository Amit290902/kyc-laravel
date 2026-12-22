<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Models\Setting;
use App\Models\User;
use App\Services\InvoicePdfService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class InvoiceController extends Controller
{
    /**
     * Retrieve approved invoices for the authenticated client.
     */
    public function invoices(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();

        // Count pending invoices to inform client if approval is in progress
        $pendingCount = Invoice::where('user_id', $user->id)
            ->where('status', 'pending')
            ->count();

        // Client only sees approved invoices
        $approvedInvoices = Invoice::with(['user.kycProfile', 'service', 'pricing'])
            ->where('user_id', $user->id)
            ->where('status', 'approved')
            ->latest('id')
            ->get();

        $items = $approvedInvoices->map(function (Invoice $inv) {
            return $this->formatInvoiceForApi($inv, false);
        });

        return ApiResponse::success([
            'has_pending' => $pendingCount > 0,
            'pending_count' => $pendingCount,
            'has_approved' => $approvedInvoices->isNotEmpty(),
            'approved_count' => $approvedInvoices->count(),
            'invoices' => $items,
        ], 'Client invoices retrieved successfully.');
    }

    /**
     * Retrieve single approved invoice details for Mobile App (Flutter) and Web.
     */
    public function showInvoice(Request $request, $invoice): JsonResponse
    {
        $inv = $this->resolveClientInvoice($request, $invoice);
        $inv->loadMissing(['user.kycProfile', 'service', 'pricing']);

        $data = $this->formatInvoiceForApi($inv, true);

        return ApiResponse::success($data, 'Invoice details retrieved successfully.');
    }

    /**
     * Download client approved invoice PDF.
     */
    public function downloadInvoicePdf(Request $request, $invoice)
    {
        $inv = $this->resolveClientInvoice($request, $invoice);

        $pdfService = app(InvoicePdfService::class);
        $pdfResult = $pdfService->generateAndSave($inv);

        if (! ($pdfResult['success'] ?? false) || empty($pdfResult['storage_path']) || ! file_exists($pdfResult['storage_path']) || filesize($pdfResult['storage_path']) < 4000) {
            $html = $pdfService->renderHtmlPreview($inv, true);
            return response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8']);
        }

        $isInline = $request->boolean('inline') || $request->boolean('view') || $request->query('view') === '1' || $request->query('inline') === '1';

        if ($isInline) {
            return response()->file(
                $pdfResult['storage_path'],
                [
                    'Content-Type' => 'application/pdf',
                    'Content-Disposition' => 'inline; filename="' . $pdfResult['file_name'] . '"',
                    'Cache-Control' => 'no-cache, private',
                    'Accept-Ranges' => 'bytes',
                ]
            );
        }

        return response()->download(
            $pdfResult['storage_path'],
            $pdfResult['file_name'],
            [
                'Content-Type' => 'application/pdf',
                'Cache-Control' => 'no-cache, private',
            ]
        );
    }

    /**
     * Preview client approved invoice HTML.
     */
    public function previewInvoiceHtml(Request $request, $invoice)
    {
        $inv = $this->resolveClientInvoice($request, $invoice);

        $pdfService = app(InvoicePdfService::class);
        $html = $pdfService->renderHtmlPreview($inv);

        return response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8']);
    }

    /**
     * Helper to resolve client invoice safely by ID, UUID, or invoice_number.
     */
    public function resolveClientInvoice(Request $request, $identifier): Invoice
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();
        abort_unless($user, 401, 'Unauthenticated.');

        if ($identifier instanceof Invoice) {
            abort_unless($identifier->user_id === $user->id && $identifier->status === 'approved', 404, 'Invoice not found or not approved.');
            return $identifier;
        }

        $query = Invoice::where('user_id', $user->id)
            ->where('status', 'approved');

        if (is_numeric($identifier)) {
            $found = (clone $query)->where('id', (int) $identifier)->first();
            if ($found) {
                return $found;
            }
        }

        $found = (clone $query)->where(function ($q) use ($identifier) {
            $q->where('uuid', $identifier)
              ->orWhere('invoice_number', $identifier);
        })->first();

        abort_unless($found, 404, 'Invoice not found or not approved.');
        return $found;
    }

    /**
     * Helper to compute exact state-based GST tax breakdown.
     */
    public function computeInvoiceTaxBreakdown(Invoice $invoice): array
    {
        $taxRate = (float) ($invoice->tax_rate ?? 18.00);
        $taxAmount = (float) ($invoice->tax_amount ?? 0.00);

        $stateMapping = [
            'jammuandkashmir' => ['name' => 'Jammu & Kashmir', 'code' => '01'],
            'jammukashmir' => ['name' => 'Jammu & Kashmir', 'code' => '01'],
            'himachalpradesh' => ['name' => 'Himachal Pradesh', 'code' => '02'],
            'punjab' => ['name' => 'Punjab', 'code' => '03'],
            'chandigarh' => ['name' => 'Chandigarh', 'code' => '04'],
            'uttarakhand' => ['name' => 'Uttarakhand', 'code' => '05'],
            'haryana' => ['name' => 'Haryana', 'code' => '06'],
            'delhi' => ['name' => 'Delhi', 'code' => '07'],
            'rajasthan' => ['name' => 'Rajasthan', 'code' => '08'],
            'uttarpradesh' => ['name' => 'Uttar Pradesh', 'code' => '09'],
            'up' => ['name' => 'Uttar Pradesh', 'code' => '09'],
            'bihar' => ['name' => 'Bihar', 'code' => '10'],
            'sikkim' => ['name' => 'Sikkim', 'code' => '11'],
            'arunachalpradesh' => ['name' => 'Arunachal Pradesh', 'code' => '12'],
            'nagaland' => ['name' => 'Nagaland', 'code' => '13'],
            'manipur' => ['name' => 'Manipur', 'code' => '14'],
            'mizoram' => ['name' => 'Mizoram', 'code' => '15'],
            'tripura' => ['name' => 'Tripura', 'code' => '16'],
            'meghalaya' => ['name' => 'Meghalaya', 'code' => '17'],
            'assam' => ['name' => 'Assam', 'code' => '18'],
            'westbengal' => ['name' => 'West Bengal', 'code' => '19'],
            'wb' => ['name' => 'West Bengal', 'code' => '19'],
            'jharkhand' => ['name' => 'Jharkhand', 'code' => '20'],
            'odisha' => ['name' => 'Odisha', 'code' => '21'],
            'orissa' => ['name' => 'Odisha', 'code' => '21'],
            'chhattisgarh' => ['name' => 'Chhattisgarh', 'code' => '22'],
            'madhyapradesh' => ['name' => 'Madhya Pradesh', 'code' => '23'],
            'mp' => ['name' => 'Madhya Pradesh', 'code' => '23'],
            'gujarat' => ['name' => 'Gujarat', 'code' => '24'],
            'damananddiu' => ['name' => 'Daman & Diu', 'code' => '25'],
            'dadraandnagarhaveli' => ['name' => 'Dadra & Nagar Haveli', 'code' => '26'],
            'maharashtra' => ['name' => 'Maharashtra', 'code' => '27'],
            'mh' => ['name' => 'Maharashtra', 'code' => '27'],
            'andhrapradesh' => ['name' => 'Andhra Pradesh', 'code' => '28'],
            'ap' => ['name' => 'Andhra Pradesh', 'code' => '28'],
            'karnataka' => ['name' => 'Karnataka', 'code' => '29'],
            'goa' => ['name' => 'Goa', 'code' => '30'],
            'lakshadweep' => ['name' => 'Lakshadweep', 'code' => '31'],
            'kerala' => ['name' => 'Kerala', 'code' => '32'],
            'tamilnadu' => ['name' => 'Tamil Nadu', 'code' => '33'],
            'tn' => ['name' => 'Tamil Nadu', 'code' => '33'],
            'puducherry' => ['name' => 'Puducherry', 'code' => '34'],
            'andamanandnicobar' => ['name' => 'Andaman & Nicobar', 'code' => '35'],
            'telangana' => ['name' => 'Telangana', 'code' => '36'],
            'ladakh' => ['name' => 'Ladakh', 'code' => '38'],
        ];

        $kyc = $invoice->user?->kycProfile;
        $rawState = trim((string) ($kyc?->state ?: 'Madhya Pradesh'));
        $normState = strtolower(preg_replace('/[^a-zA-Z]/', '', $rawState));
        $stateInfo = $stateMapping[$normState] ?? null;
        if (! $stateInfo) {
            foreach ($stateMapping as $key => $val) {
                if (str_contains($normState, $key)) {
                    $stateInfo = $val;
                    break;
                }
            }
        }

        $clientState = $stateInfo['name'] ?? ($rawState ?: 'Madhya Pradesh');
        $clientStateCode = $stateInfo['code'] ?? '23';
        $isSameState = ($clientStateCode === '23') || in_array($normState, ['madhyapradesh', 'mp']);

        if ($taxRate <= 0 || $taxAmount <= 0) {
            return [
                'has_tax' => false,
                'tax_type' => 'exempt',
                'is_same_state' => $isSameState,
                'client_state' => $clientState,
                'client_state_code' => $clientStateCode,
                'cgst_rate' => 0.0,
                'cgst_amount' => 0.0,
                'sgst_rate' => 0.0,
                'sgst_amount' => 0.0,
                'igst_rate' => 0.0,
                'igst_amount' => 0.0,
            ];
        }

        if ($isSameState) {
            $halfRate = round($taxRate / 2, 2);
            $halfAmount = round($taxAmount / 2, 2);
            return [
                'has_tax' => true,
                'tax_type' => 'cgst_sgst',
                'is_same_state' => true,
                'client_state' => $clientState,
                'client_state_code' => $clientStateCode,
                'cgst_rate' => $halfRate,
                'cgst_amount' => $halfAmount,
                'sgst_rate' => $halfRate,
                'sgst_amount' => $halfAmount,
                'igst_rate' => 0.0,
                'igst_amount' => 0.0,
            ];
        }

        return [
            'has_tax' => true,
            'tax_type' => 'igst',
            'is_same_state' => false,
            'client_state' => $clientState,
            'client_state_code' => $clientStateCode,
            'cgst_rate' => 0.0,
            'cgst_amount' => 0.0,
            'sgst_rate' => 0.0,
            'sgst_amount' => 0.0,
            'igst_rate' => round($taxRate, 2),
            'igst_amount' => round($taxAmount, 2),
        ];
    }

    /**
     * Helper to format invoice response for Mobile App (Flutter) and Web.
     */
    public function formatInvoiceForApi(Invoice $inv, bool $detailed = false): array
    {
        $taxBreakdown = $this->computeInvoiceTaxBreakdown($inv);
        $cleanInvNo = preg_replace('/[^A-Za-z0-9_-]/', '_', $inv->invoice_number);
        $fileName = 'Invoice_' . $cleanInvNo . '.pdf';

        $data = [
            'id' => $inv->id,
            'uuid' => $inv->uuid,
            'invoice_number' => $inv->invoice_number,
            'service_name' => $inv->service_name,
            'category_name' => $inv->category_name,
            'plan_name' => $inv->plan_name,
            'duration' => $inv->duration,
            'sac_code' => '998311',
            'start_date' => $inv->start_date ? $inv->start_date->format('d M Y') : null,
            'end_date' => $inv->end_date ? $inv->end_date->format('d M Y') : 'Ongoing',
            'start_date_iso' => $inv->start_date ? $inv->start_date->toDateString() : null,
            'end_date_iso' => $inv->end_date ? $inv->end_date->toDateString() : null,
            'currency' => $inv->currency ?: 'INR',
            'subtotal' => (float) $inv->subtotal,
            'formatted_subtotal' => '₹' . number_format((float) $inv->subtotal, 2),
            'tax_rate' => (float) $inv->tax_rate,
            'tax_amount' => (float) $inv->tax_amount,
            'formatted_tax' => '₹' . number_format((float) $inv->tax_amount, 2),
            'total_amount' => (float) $inv->total_amount,
            'formatted_amount' => '₹' . number_format((float) $inv->total_amount, 2),
            'formatted_total' => '₹' . number_format((float) $inv->total_amount, 2),
            'status' => 'approved',
            'created_at' => $inv->created_at ? $inv->created_at->format('d M Y') : date('d M Y'),
            'created_at_iso' => $inv->created_at ? $inv->created_at->toIso8601String() : null,
            'tax_breakdown' => $taxBreakdown,
            'pdf_url' => url('api/client/invoices/' . $inv->id . '/download-pdf'),
            'download_url' => url('api/client/invoices/' . $inv->id . '/download-pdf'),
            'pdf_view_url' => url('api/client/invoices/' . $inv->id . '/download-pdf?inline=1'),
            'preview_url' => url('api/client/invoices/' . $inv->id . '/preview-html'),
            'file_name' => $fileName,
        ];

        if ($detailed) {
            $user = $inv->user;
            $kyc = $user?->kycProfile;

            $data['company'] = $this->pdfService->getCompanyDetails();

            $data['client'] = [
                'id' => $user?->id,
                'name' => $user?->name,
                'email' => $user?->email,
                'phone' => $user?->phone,
                'pan' => $kyc?->pan_number,
                'address' => trim(implode(', ', array_filter([
                    $kyc?->address_line_1,
                    $kyc?->address_line_2,
                    $kyc?->city,
                    $kyc?->state,
                    $kyc?->pincode,
                ]))),
                'city' => $kyc?->city,
                'state' => $taxBreakdown['client_state'] ?? ($kyc?->state ?: 'Madhya Pradesh'),
                'state_code' => $taxBreakdown['client_state_code'] ?? '23',
                'pincode' => $kyc?->pincode,
            ];

            $data['service_details'] = [
                'service_id' => $inv->service_id,
                'service_pricing_id' => $inv->service_pricing_id,
                'service_name' => $inv->service_name,
                'category_name' => $inv->category_name,
                'plan_name' => $inv->plan_name,
                'duration' => $inv->duration,
                'description' => $inv->service?->description ?? null,
            ];
        }

        return $data;
    }
}
