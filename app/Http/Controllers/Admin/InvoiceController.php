<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Invoice;
use App\Services\InvoicePdfService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class InvoiceController extends Controller
{
    public function __construct(
        protected InvoicePdfService $pdfService
    ) {}

    /**
     * List all invoices with filtering, metrics, and search.
     */
    public function index(Request $request): JsonResponse
    {
        $query = Invoice::query()
            ->with([
                'user:id,name,email,phone,status',
                'service:id,name',
                'pricing:id,name,duration,price',
                'approvedBy:id,name',
                'cancelledBy:id,name',
            ]);

        // Search filter (Invoice number, client name, email, phone, service name)
        if ($search = trim((string) $request->input('search', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('invoice_number', 'like', "%{$search}%")
                  ->orWhere('service_name', 'like', "%{$search}%")
                  ->orWhere('plan_name', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%")
                         ->orWhere('phone', 'like', "%{$search}%");
                  });
            });
        }

        // Status filter ('pending', 'approved', 'cancelled')
        if ($status = strtolower(trim((string) $request->input('status', '')))) {
            if (in_array($status, ['pending', 'approved', 'cancelled'], true)) {
                $query->where('status', $status);
            }
        }

        // Metrics calculations
        $totalCount = Invoice::count();
        $pendingCount = Invoice::where('status', 'pending')->count();
        $approvedCount = Invoice::where('status', 'approved')->count();
        $cancelledCount = Invoice::where('status', 'cancelled')->count();
        $totalApprovedRevenue = (float) Invoice::where('status', 'approved')->sum('total_amount');

        $perPage = min(max((int) $request->input('per_page', 25), 1), 100);
        $paginator = $query->latest('id')->paginate($perPage);

        $items = collect($paginator->items())->map(function (Invoice $inv) {
            return [
                'id' => $inv->id,
                'uuid' => $inv->uuid,
                'invoice_number' => $inv->invoice_number,
                'user_id' => $inv->user_id,
                'client_name' => $inv->user?->name ?? 'Valued Client',
                'client_email' => $inv->user?->email ?? '-',
                'client_phone' => $inv->user?->phone ?? '-',
                'service_id' => $inv->service_id,
                'service_name' => $inv->service_name,
                'category_name' => $inv->category_name,
                'plan_name' => $inv->plan_name,
                'duration' => $inv->duration,
                'start_date' => $inv->start_date ? $inv->start_date->format('Y-m-d') : null,
                'end_date' => $inv->end_date ? $inv->end_date->format('Y-m-d') : null,
                'subtotal' => (float) $inv->subtotal,
                'tax_rate' => (float) $inv->tax_rate,
                'tax_amount' => (float) $inv->tax_amount,
                'total_amount' => (float) $inv->total_amount,
                'formatted_amount' => '₹' . number_format((float) $inv->total_amount, 2),
                'currency' => $inv->currency,
                'status' => $inv->status,
                'cancellation_reason' => $inv->cancellation_reason,
                'approved_by' => $inv->approvedBy?->name,
                'approved_at' => $inv->approved_at?->format('d M Y, h:i A'),
                'cancelled_by' => $inv->cancelledBy?->name,
                'cancelled_at' => $inv->cancelled_at?->format('d M Y, h:i A'),
                'created_at' => $inv->created_at?->format('d M Y, h:i A'),
                'pdf_url' => url('api/admin/invoices/' . $inv->id . '/download-pdf'),
                'preview_url' => url('api/admin/invoices/' . $inv->id . '/preview-html'),
            ];
        });

        return ApiResponse::success([
            'metrics' => [
                'total' => $totalCount,
                'pending' => $pendingCount,
                'approved' => $approvedCount,
                'cancelled' => $cancelledCount,
                'total_revenue' => $totalApprovedRevenue,
                'formatted_revenue' => '₹' . number_format($totalApprovedRevenue, 2),
            ],
            'invoices' => $items,
            'pagination' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ], 'Invoices fetched successfully.');
    }

    /**
     * Get specific invoice details and HTML preview.
     */
    public function show(Invoice $invoice): JsonResponse
    {
        $invoice->loadMissing(['user.kycProfile', 'service', 'pricing', 'approvedBy', 'cancelledBy']);

        $htmlPreview = $this->pdfService->renderHtmlPreview($invoice);

        return ApiResponse::success([
            'invoice' => [
                'id' => $invoice->id,
                'uuid' => $invoice->uuid,
                'invoice_number' => $invoice->invoice_number,
                'user_id' => $invoice->user_id,
                'client_name' => $invoice->user?->name ?? 'Valued Client',
                'client_email' => $invoice->user?->email ?? '-',
                'client_phone' => $invoice->user?->phone ?? '-',
                'service_id' => $invoice->service_id,
                'service_name' => $invoice->service_name,
                'category_name' => $invoice->category_name,
                'plan_name' => $invoice->plan_name,
                'duration' => $invoice->duration,
                'start_date' => $invoice->start_date ? $invoice->start_date->format('Y-m-d') : null,
                'end_date' => $invoice->end_date ? $invoice->end_date->format('Y-m-d') : null,
                'subtotal' => (float) $invoice->subtotal,
                'tax_rate' => (float) $invoice->tax_rate,
                'tax_amount' => (float) $invoice->tax_amount,
                'total_amount' => (float) $invoice->total_amount,
                'formatted_amount' => '₹' . number_format((float) $invoice->total_amount, 2),
                'status' => $invoice->status,
                'cancellation_reason' => $invoice->cancellation_reason,
                'approved_by' => $invoice->approvedBy?->name,
                'approved_at' => $invoice->approved_at?->format('d M Y, h:i A'),
                'cancelled_by' => $invoice->cancelledBy?->name,
                'cancelled_at' => $invoice->cancelled_at?->format('d M Y, h:i A'),
                'created_at' => $invoice->created_at?->format('d M Y, h:i A'),
                'pdf_url' => url('api/admin/invoices/' . $invoice->id . '/download-pdf'),
            ],
            'html_preview' => $htmlPreview,
        ]);
    }

    /**
     * Approve invoice (makes it visible in client portal in real time).
     */
    public function approve(Request $request, Invoice $invoice): JsonResponse
    {
        $adminId = Auth::guard('admin')->id();

        $invoice->update([
            'status' => 'approved',
            'approved_by_admin_id' => $adminId,
            'approved_at' => now(),
            'cancelled_by_admin_id' => null,
            'cancelled_at' => null,
            'cancellation_reason' => null,
        ]);

        // Pre-generate PDF for instant client download
        try {
            $this->pdfService->generateAndSave($invoice, true);
        } catch (\Throwable $e) {}

        return ApiResponse::success([
            'id' => $invoice->id,
            'status' => 'approved',
            'approved_at' => $invoice->approved_at?->format('d M Y, h:i A'),
            'pdf_url' => url('api/admin/invoices/' . $invoice->id . '/download-pdf'),
        ], "Invoice {$invoice->invoice_number} approved successfully.");
    }

    /**
     * Cancel invoice with a reason.
     */
    public function cancel(Request $request, Invoice $invoice): JsonResponse
    {
        $request->validate([
            'reason' => ['required', 'string', 'max:1000'],
        ], [
            'reason.required' => 'Please provide a reason for cancelling this invoice.',
        ]);

        $adminId = Auth::guard('admin')->id();

        $invoice->update([
            'status' => 'cancelled',
            'cancellation_reason' => trim($request->input('reason')),
            'cancelled_by_admin_id' => $adminId,
            'cancelled_at' => now(),
        ]);

        return ApiResponse::success([
            'id' => $invoice->id,
            'status' => 'cancelled',
            'cancelled_at' => $invoice->cancelled_at?->format('d M Y, h:i A'),
            'cancellation_reason' => $invoice->cancellation_reason,
        ], "Invoice {$invoice->invoice_number} has been cancelled.");
    }

    /**
     * Direct PDF download (or printable auto-print fallback if DomPDF is not present on shared host).
     */
    public function downloadPdf(Invoice $invoice)
    {
        $pdfResult = $this->pdfService->generateAndSave($invoice);

        if (! ($pdfResult['success'] ?? false) || empty($pdfResult['storage_path']) || ! file_exists($pdfResult['storage_path']) || filesize($pdfResult['storage_path']) < 4000) {
            $html = $this->pdfService->renderHtmlPreview($invoice, true);
            return response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8']);
        }

        return response()->download(
            $pdfResult['storage_path'],
            $pdfResult['file_name'],
            ['Content-Type' => 'application/pdf']
        );
    }

    /**
     * Preview PDF directly in browser tab.
     */
    public function previewPdf(Invoice $invoice)
    {
        $pdfResult = $this->pdfService->generateAndSave($invoice);

        if (! ($pdfResult['success'] ?? false) || empty($pdfResult['storage_path']) || ! file_exists($pdfResult['storage_path']) || filesize($pdfResult['storage_path']) < 4000) {
            $html = $this->pdfService->renderHtmlPreview($invoice, false);
            return response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8']);
        }

        return response()->file(
            $pdfResult['storage_path'],
            ['Content-Type' => 'application/pdf']
        );
    }

    /**
     * Preview HTML response.
     */
    public function previewHtml(Invoice $invoice)
    {
        $html = $this->pdfService->renderHtmlPreview($invoice);

        return response($html, 200, ['Content-Type' => 'text/html']);
    }
}
