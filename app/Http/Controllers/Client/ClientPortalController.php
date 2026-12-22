<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Message;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * ClientPortalController (Unified Gateway / Facade)
 *
 * For full architectural modularity and consistency with the Admin panel,
 * each module is now encapsulated into its own dedicated controller:
 * - AuthController
 * - DashboardController
 * - ProfileController
 * - KycController
 * - MitcController
 * - NotificationController
 * - MessageController
 * - InvoiceController
 * - DeviceNotificationTokenController
 *
 * This controller delegates to the dedicated controllers ensuring 100% backward compatibility
 * for any legacy calls or routes referencing ClientPortalController.
 */
class ClientPortalController extends Controller
{
    // Authentication & Session
    public function csrf(): JsonResponse { return app(AuthController::class)->csrf(); }
    public function register(Request $request): JsonResponse { return app(AuthController::class)->register($request); }
    public function directLogin(Request $request): JsonResponse { return app(AuthController::class)->directLogin($request); }
    public function login(Request $request): JsonResponse { return app(AuthController::class)->login($request); }
    public function sendOtp(Request $request): JsonResponse { return app(AuthController::class)->sendOtp($request); }
    public function verifyOtp(Request $request): JsonResponse { return app(AuthController::class)->verifyOtp($request); }
    public function resendOtp(Request $request): JsonResponse { return app(AuthController::class)->resendOtp($request); }
    public function logout(Request $request): JsonResponse { return app(AuthController::class)->logout($request); }

    // Client Profile
    public function me(Request $request): JsonResponse { return app(ProfileController::class)->me($request); }
    public function updateProfile(Request $request): JsonResponse { return app(ProfileController::class)->updateProfile($request); }
    public function profileImage(Request $request) { return app(ProfileController::class)->profileImage($request); }

    // Dashboard
    public function dashboard(Request $request): JsonResponse { return app(DashboardController::class)->dashboard($request); }

    // KYC Verification
    public function kyc(Request $request): JsonResponse { return app(KycController::class)->kyc($request); }
    public function submitKyc(Request $request): JsonResponse { return app(KycController::class)->submitKyc($request); }
    public function updateKyc(Request $request): JsonResponse { return app(KycController::class)->updateKyc($request); }
    public function kycDocument(Request $request, string $type) { return app(KycController::class)->kycDocument($request, $type); }

    // MITC Agreement
    public function mitcProfile(Request $request): JsonResponse { return app(MitcController::class)->mitcProfile($request); }
    public function mitcTemplate(): JsonResponse { return app(MitcController::class)->mitcTemplate(); }
    public function submitMitc(Request $request): JsonResponse { return app(MitcController::class)->submitMitc($request); }
    public function downloadMitcAgreement(Request $request) { return app(MitcController::class)->downloadMitcAgreement($request); }
    public function mitcDocument(Request $request, string $type) { return app(MitcController::class)->mitcDocument($request, $type); }

    // Notifications
    public function notifications(Request $request): JsonResponse { return app(NotificationController::class)->notifications($request); }
    public function markNotificationRead(Request $request, int $id): JsonResponse { return app(NotificationController::class)->markNotificationRead($request, $id); }
    public function markAllNotificationsRead(Request $request): JsonResponse { return app(NotificationController::class)->markAllNotificationsRead($request); }
    public function clearAllNotifications(Request $request): JsonResponse { return app(NotificationController::class)->clearAllNotifications($request); }

    // Messages
    public function messages(Request $request): JsonResponse { return app(MessageController::class)->messages($request); }
    public function markMessageRead(Request $request, Message $message): JsonResponse { return app(MessageController::class)->markMessageRead($request, $message); }

    // Invoices
    public function invoices(Request $request): JsonResponse { return app(InvoiceController::class)->invoices($request); }
    public function showInvoice(Request $request, $invoice): JsonResponse { return app(InvoiceController::class)->showInvoice($request, $invoice); }
    public function downloadInvoicePdf(Request $request, $invoice) { return app(InvoiceController::class)->downloadInvoicePdf($request, $invoice); }
    public function previewInvoiceHtml(Request $request, $invoice) { return app(InvoiceController::class)->previewInvoiceHtml($request, $invoice); }
}
