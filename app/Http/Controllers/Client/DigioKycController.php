<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\KycProfile;
use App\Models\User;
use App\Services\DigioKycService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Throwable;

class DigioKycController extends Controller
{
    public function __construct(protected DigioKycService $digio)
    {
    }

    /**
     * Initiate Digio DigiLocker KYC workflow for the authenticated client (Web & Flutter App).
     */
    public function initiate(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (! $this->digio->isConfigured()) {
            return response()->json([
                'success' => false,
                'message' => 'Digio credentials are not configured yet. Please set DIGIO_CLIENT_ID and DIGIO_CLIENT_SECRET.',
            ], 503);
        }

        $kyc = $user->kycProfile
            ?? KycProfile::where('user_id', $user->id)->first()
            ?? (! empty($user->email) ? KycProfile::where('email', $user->email)->first() : null);

        if ($kyc && in_array($kyc->verification_status, ['verified', 'approved'], true)) {
            return response()->json([
                'success' => false,
                'message' => 'Your KYC is already verified.',
            ], 409);
        }

        if (! $kyc) {
            $kyc = KycProfile::create([
                'user_id' => $user->id,
                'full_name' => $user->name ?: 'Valued Client',
                'email' => $user->email,
                'phone' => $user->phone,
                'verification_status' => 'pending',
                'ip_address' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 500),
            ]);
        }

        try {
            $session = $this->digio->createKycRequest($kyc, [
                'customer_identifier' => $request->input('customer_identifier'),
                'redirect_url' => $request->input('redirect_url'),
                'template_name' => $request->input('template_name'),
            ]);
        } catch (Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 502);
        }

        return ApiResponse::success([
            'kyc_id' => $kyc->id,
            'digio' => $session,
        ], 'Digio KYC workflow initiated.');
    }

    /**
     * Initiate Digio Video Verification (VKYC) workflow.
     */
    public function initiateVideo(Request $request): JsonResponse
    {
        $kyc = $this->resolveActiveKyc($request);
        if (! $kyc) {
            return response()->json(['success' => false, 'message' => 'KYC profile not found. Please submit the KYC form first.'], 404);
        }

        if (! $this->digio->isConfigured()) {
            return response()->json(['success' => false, 'message' => 'Digio credentials are not configured.'], 503);
        }

        try {
            $session = $this->digio->createVideoVerificationRequest($kyc, [
                'customer_identifier' => $request->input('customer_identifier'),
                'redirect_url' => $request->input('redirect_url'),
            ]);
        } catch (Throwable $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 502);
        }

        return ApiResponse::success([
            'kyc_id' => $kyc->id,
            'video' => $session,
        ], 'Digio Video Verification initiated.');
    }

    /**
     * Store live camera Video Verification recording from the client browser.
     */
    public function uploadVideo(Request $request): JsonResponse
    {
        $kyc = $this->resolveActiveKyc($request);
        if (! $kyc) {
            return response()->json(['success' => false, 'message' => 'KYC profile not found.'], 404);
        }

        $request->validate([
            'video' => ['required', 'file', 'max:25600'],
        ]);

        $file = $request->file('video');
        $ext = $file->getClientOriginalExtension() ?: 'webm';
        $path = $file->storeAs('kyc-docs', 'digio_video_' . $kyc->id . '.' . $ext, 'local');

        $kyc->update([
            'digio_video_status' => 'completed',
            'digio_video_verified_at' => $kyc->digio_video_verified_at ?? now(),
            'digio_video_media_path' => $path,
        ]);
        $kyc->refresh();
        $kyc = $this->digio->finalizeIfReady($kyc);

        return ApiResponse::success([
            'kyc_id' => $kyc->id,
            'digio_video_status' => $kyc->digio_video_status,
            'verification_status' => $kyc->verification_status,
        ], 'Video Verification completed.');
    }

    /**
     * Initiate Digio Aadhaar eSign for the client's MITC & KYC Agreement PDF.
     */
    public function initiateEsign(Request $request): JsonResponse
    {
        $kyc = $this->resolveActiveKyc($request);
        if (! $kyc) {
            return response()->json(['success' => false, 'message' => 'KYC profile not found. Please submit the KYC form first.'], 404);
        }

        if (! $this->digio->isConfigured()) {
            return response()->json(['success' => false, 'message' => 'Digio credentials are not configured.'], 503);
        }

        try {
            $session = $this->digio->createEsignRequest($kyc, [
                'customer_identifier' => $request->input('customer_identifier'),
                'redirect_url' => $request->input('redirect_url'),
            ]);
        } catch (Throwable $e) {
            return response()->json(['success' => false, 'message' => $e->getMessage()], 502);
        }

        return ApiResponse::success([
            'kyc_id' => $kyc->id,
            'esign' => $session,
        ], 'Digio Aadhaar eSign initiated.');
    }

    /**
     * Check or refresh Digio KYC, Video Verification & Aadhaar eSign status.
     */
    public function status(Request $request): JsonResponse
    {
        $kyc = $this->resolveActiveKyc($request);
        if (! $kyc) {
            return ApiResponse::success([
                'has_kyc' => false,
                'digio_status' => null,
                'digio_video_status' => null,
                'digio_esign_status' => null,
                'verification_status' => 'not_submitted',
            ]);
        }

        if ($request->boolean('sync') && $this->digio->isConfigured()) {
            if ($kyc->digio_request_id && $kyc->digio_status !== 'completed') {
                $remote = $this->digio->fetchKycResponse($kyc->digio_request_id);
                $remoteStatus = strtolower((string) ($remote['status'] ?? ''));
                if (in_array($remoteStatus, ['approved', 'completed', 'success', 'approval_pending'], true)) {
                    $kyc = $this->digio->syncCompletedKyc($kyc, $remote);
                }
            }

            if ($kyc->digio_video_request_id && $kyc->digio_video_status !== 'completed') {
                $remoteVideo = $this->digio->fetchKycResponse($kyc->digio_video_request_id);
                $remoteVideoStatus = strtolower((string) ($remoteVideo['status'] ?? ''));
                if (in_array($remoteVideoStatus, ['approved', 'completed', 'success', 'approval_pending'], true)) {
                    $kyc->update([
                        'digio_video_status' => 'completed',
                        'digio_video_verified_at' => $kyc->digio_video_verified_at ?? now(),
                    ]);
                    $kyc->refresh();
                    $kyc = $this->digio->finalizeIfReady($kyc);
                }
            }

            if ($kyc->digio_esign_doc_id && $kyc->digio_esign_status !== 'signed') {
                $remoteEsign = $this->digio->fetchEsignStatus($kyc->digio_esign_doc_id);
                $esignStatus = strtolower((string) (
                    $remoteEsign['agreement_status']
                    ?? $remoteEsign['status']
                    ?? Arr::get($remoteEsign, 'signing_parties.0.status')
                    ?? ''
                ));
                if (in_array($esignStatus, ['completed', 'signed', 'success'], true)) {
                    $kyc = $this->digio->syncCompletedEsign($kyc, $remoteEsign);
                }
            }
        }

        return ApiResponse::success([
            'has_kyc' => true,
            'kyc_id' => $kyc->id,
            'verification_status' => $kyc->verification_status,
            'digio_request_id' => $kyc->digio_request_id,
            'digio_status' => $kyc->digio_status,
            'digio_workflow_url' => $kyc->digio_workflow_url,
            'digio_verified_at' => $kyc->digio_verified_at,
            'digio_video_request_id' => $kyc->digio_video_request_id,
            'digio_video_status' => $kyc->digio_video_status,
            'digio_video_verified_at' => $kyc->digio_video_verified_at,
            'digio_esign_doc_id' => $kyc->digio_esign_doc_id,
            'digio_esign_status' => $kyc->digio_esign_status,
            'digio_esign_signed_at' => $kyc->digio_esign_signed_at,
        ]);
    }

    protected function resolveActiveKyc(Request $request): ?KycProfile
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();
        if ($user) {
            return $user->kycProfile ?? KycProfile::where('user_id', $user->id)->first();
        }

        $pendingId = $request->input('kyc_id') ?: session('pending_kyc_id');
        if ($pendingId) {
            return KycProfile::find($pendingId);
        }

        return null;
    }

    /**
     * Public Digio Webhook handler (auto-approves KYC on successful DigiLocker verification).
     */
    public function webhook(Request $request): JsonResponse
    {
        if (! $this->digio->verifyWebhookSignature($request)) {
            Log::warning('Digio webhook signature mismatch', [
                'ip' => $request->ip(),
            ]);

            return response()->json(['status' => 'invalid_signature'], 401);
        }

        $payload = $request->all();
        $event = strtoupper((string) ($payload['event'] ?? ''));
        $requestId = Arr::get($payload, 'payload.id')
            ?? Arr::get($payload, 'payload.request_id')
            ?? Arr::get($payload, 'id')
            ?? Arr::get($payload, 'request_id');
        $status = strtolower((string) (Arr::get($payload, 'payload.status') ?? Arr::get($payload, 'status') ?? ''));

        Log::info('Digio webhook received', [
            'event' => $event,
            'request_id' => $requestId,
            'status' => $status,
        ]);

        if (! $requestId) {
            return response()->json(['status' => 'ignored', 'reason' => 'missing_request_id'], 200);
        }

        $kyc = KycProfile::where('digio_request_id', $requestId)
            ->orWhere('digio_video_request_id', $requestId)
            ->orWhere('digio_esign_doc_id', $requestId)
            ->first();
        if (! $kyc) {
            Log::warning('Digio webhook: KycProfile not found', ['request_id' => $requestId]);
            return response()->json(['status' => 'ignored', 'reason' => 'kyc_not_found'], 200);
        }

        // Handle Aadhaar eSign webhook events
        $isEsignEvent = str_contains($event, 'DOC') || str_contains($event, 'ESIGN') || $kyc->digio_esign_doc_id === $requestId;
        if ($isEsignEvent) {
            if (str_contains($event, 'SIGNED') || str_contains($event, 'COMPLETED') || in_array($status, ['completed', 'signed', 'success'], true)) {
                $this->digio->syncCompletedEsign($kyc, $payload);
                return response()->json(['status' => 'processed_esign', 'kyc_id' => $kyc->id], 200);
            }
            if (str_contains($event, 'FAILED') || str_contains($event, 'EXPIRED') || in_array($status, ['failed', 'expired', 'rejected'], true)) {
                $kyc->update(['digio_esign_status' => $status ?: 'failed']);
                return response()->json(['status' => 'recorded_esign_failure', 'kyc_id' => $kyc->id], 200);
            }
        }

        // Handle separate Video Verification (VKYC) webhook events
        if ($kyc->digio_video_request_id === $requestId) {
            if (in_array($status, ['success', 'completed', 'approved'], true) || str_contains($event, 'COMPLETED')) {
                $kyc->update([
                    'digio_video_status' => 'completed',
                    'digio_video_verified_at' => $kyc->digio_video_verified_at ?? now(),
                ]);
                $kyc->refresh();
                $kyc = $this->digio->finalizeIfReady($kyc);
                return response()->json([
                    'status' => 'processed_video',
                    'kyc_id' => $kyc->id,
                    'verification_status' => $kyc->verification_status,
                ], 200);
            }
        }

        $isSuccessEvent = in_array($event, [
            'KYC_REQUEST_COMPLETED',
            'KYC.REQUEST.COMPLETED',
            'KYC.REQUEST.APPROVED',
            'KYC_REQUEST_APPROVED',
            'DOCUMENTS_PULLED_SUCCESSFULLY',
            'KYC_REQUEST_REVIEW_READY',
            'KYC.REQUEST.REVIEW.READY',
            'DIGILOCKER_REQUEST_COMPLETED',
        ], true) || in_array($status, ['success', 'completed', 'approved'], true);

        $isFailureEvent = in_array($event, [
            'KYC_REQUEST_FAILED',
            'KYC.REQUEST.FAILED',
            'KYC_REQUEST_EXPIRED',
            'KYC.REQUEST.EXPIRED',
            'KYC_REQUEST_REJECTED',
            'KYC.REQUEST.REJECTED',
            'KYC.REQUEST.TERMINATED',
        ], true) || in_array($status, ['failed', 'expired', 'rejected', 'terminated'], true);

        if ($isSuccessEvent) {
            $this->digio->syncCompletedKyc($kyc, $payload);

            return response()->json([
                'status' => 'processed',
                'kyc_id' => $kyc->id,
                'verification_status' => 'verified',
            ], 200);
        }

        if ($isFailureEvent) {
            $this->digio->markFailed($kyc, $status ?: 'failed', $payload);

            return response()->json([
                'status' => 'recorded_failure',
                'kyc_id' => $kyc->id,
            ], 200);
        }

        $kyc->update(['digio_payload' => $payload]);

        return response()->json(['status' => 'received'], 200);
    }
}
