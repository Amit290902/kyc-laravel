<?php

namespace App\Services;

use App\Models\AdminNotification;
use App\Models\ClientNotification;
use App\Models\KycProfile;
use App\Models\MitcProfile;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class DigioKycService
{
    public function isEnabled(): bool
    {
        return (bool) config('services.digio.enabled', false);
    }

    public function isConfigured(): bool
    {
        return ! empty(config('services.digio.client_id'))
            && ! empty(config('services.digio.client_secret'));
    }

    /**
     * Return existing Digio session or initiate a fresh one for a pending KYC profile.
     */
    public function resumePendingSession(KycProfile $kyc): ?array
    {
        if (! $this->isEnabled() || ! $this->isConfigured()) {
            return null;
        }

        if (
            ! empty($kyc->digio_workflow_url)
            && ! empty($kyc->digio_request_id)
            && ! in_array($kyc->digio_status, ['failed', 'expired', 'rejected', 'terminated'], true)
        ) {
            return [
                'request_id' => $kyc->digio_request_id,
                'customer_identifier' => $kyc->digio_customer_identifier,
                'access_token' => $kyc->digio_access_token,
                'workflow_url' => $kyc->digio_workflow_url,
                'environment' => config('services.digio.environment', 'sandbox'),
                'template_name' => config('services.digio.template_name'),
            ];
        }

        try {
            return $this->createKycRequest($kyc);
        } catch (\Throwable $e) {
            Log::warning('Failed to resume pending Digio KYC session: ' . $e->getMessage());
            return null;
        }
    }

    public function baseUrl(): string
    {
        $configured = rtrim((string) config('services.digio.base_url'), '/');
        if ($configured !== '') {
            return $configured;
        }

        return config('services.digio.environment') === 'production'
            ? 'https://api.digio.in'
            : 'https://ext.digio.in:444';
    }

    /**
     * Initiate a Digio DigiLocker KYC workflow request for the given KYC profile.
     */
    public function createKycRequest(KycProfile $kyc, array $options = []): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('Digio credentials (DIGIO_CLIENT_ID / DIGIO_CLIENT_SECRET) are not configured.');
        }

        $customerIdentifier = trim((string) ($options['customer_identifier']
            ?? $kyc->email
            ?? $kyc->phone
            ?? $kyc->user?->email
            ?? $kyc->user?->phone
            ?? ''));

        if ($customerIdentifier === '') {
            throw new RuntimeException('Customer email or phone is required to initiate Digio KYC.');
        }

        $templateName = (string) ($options['template_name'] ?? config('services.digio.template_name', 'DIGILOCKER_AADHAAR_PAN'));
        $redirectUrl = $options['redirect_url'] ?? config('services.digio.redirect_url') ?: url('/kyc?digio_step_done=1');

        $payload = [
            'customer_identifier' => $customerIdentifier,
            'customer_name' => $kyc->full_name ?: ($kyc->user?->name ?? 'Valued Client'),
            'template_name' => $templateName,
            'notify_customer' => (bool) ($options['notify_customer'] ?? false),
            'expire_in_days' => (int) ($options['expire_in_days'] ?? config('services.digio.expire_in_days', 7)),
            'reference_id' => (string) ($kyc->uuid ?: $kyc->id),
            'options' => [
                'redirect_url' => $redirectUrl,
            ],
        ];

        if (! empty($kyc->pan_number)) {
            $payload['digilocker_document_attributes'] = [
                'PAN' => [
                    'pan_number' => strtoupper(trim($kyc->pan_number)),
                ],
            ];
        }

        $response = Http::withBasicAuth(
            (string) config('services.digio.client_id'),
            (string) config('services.digio.client_secret')
        )
            ->acceptJson()
            ->timeout(25)
            ->post($this->baseUrl() . '/client/kyc/v2/request/with_template', $payload);

        if (! $response->successful()) {
            Log::error('Digio createKycRequest failed', [
                'kyc_id' => $kyc->id,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            $message = $response->json('message')
                ?? $response->json('error_msg')
                ?? 'Failed to initiate Digio KYC workflow.';

            throw new RuntimeException($message, $response->status());
        }

        $data = $response->json() ?? [];
        $requestId = $data['id'] ?? $data['request_id'] ?? null;
        $accessToken = Arr::get($data, 'access_token.id')
            ?? $data['access_token']
            ?? null;
        $workflowUrl = $data['workflow_url']
            ?? $data['signing_url']
            ?? $this->buildFallbackWorkflowUrl($requestId, $customerIdentifier, $accessToken, $redirectUrl);

        $kyc->update([
            'digio_request_id' => $requestId,
            'digio_customer_identifier' => $customerIdentifier,
            'digio_access_token' => is_string($accessToken) ? $accessToken : null,
            'digio_workflow_url' => $workflowUrl,
            'digio_status' => 'requested',
            'digio_payload' => $data,
        ]);

        return [
            'request_id' => $requestId,
            'customer_identifier' => $customerIdentifier,
            'access_token' => is_string($accessToken) ? $accessToken : null,
            'workflow_url' => $workflowUrl,
            'environment' => config('services.digio.environment', 'sandbox'),
            'template_name' => $templateName,
            'raw' => $data,
        ];
    }

    /**
     * Fetch the completed KYC response payload from Digio.
     */
    public function fetchKycResponse(string $requestId): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('Digio credentials are not configured.');
        }

        $response = Http::withBasicAuth(
            (string) config('services.digio.client_id'),
            (string) config('services.digio.client_secret')
        )
            ->acceptJson()
            ->timeout(25)
            ->post($this->baseUrl() . "/client/kyc/v2/{$requestId}/response", []);

        if (! $response->successful()) {
            Log::warning('Digio fetchKycResponse failed', [
                'request_id' => $requestId,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
            return [];
        }

        return $response->json() ?? [];
    }

    /**
     * Download Aadhaar/PAN media or XML from Digio.
     */
    public function downloadMedia(string $mediaId, string $docType = 'AADHAAR', bool $xml = false): ?string
    {
        if (! $this->isConfigured() || $mediaId === '') {
            return null;
        }

        $query = ['doc_type' => $docType];
        if ($xml) {
            $query['xml'] = 'true';
        }

        $response = Http::withBasicAuth(
            (string) config('services.digio.client_id'),
            (string) config('services.digio.client_secret')
        )
            ->timeout(25)
            ->get($this->baseUrl() . "/client/kyc/v2/media/{$mediaId}", $query);

        if (! $response->successful() && in_array(strtoupper($docType), ['VIDEO', 'SELFIE'], true)) {
            $response = Http::withBasicAuth(
                (string) config('services.digio.client_id'),
                (string) config('services.digio.client_secret')
            )
                ->timeout(25)
                ->get($this->baseUrl() . "/client/kyc/v2/media/{$mediaId}");
        }

        if (! $response->successful()) {
            Log::warning('Digio media download failed', [
                'media_id' => $mediaId,
                'doc_type' => $docType,
                'status' => $response->status(),
            ]);
            return null;
        }

        return $response->body();
    }

    /**
     * Sync Digio verification details into KycProfile and auto-approve on completion.
     */
    public function syncCompletedKyc(KycProfile $kyc, array $webhookPayload = []): KycProfile
    {
        $remoteData = [];
        if ($kyc->digio_request_id && $this->isConfigured()) {
            $remoteData = $this->fetchKycResponse($kyc->digio_request_id);
        }

        $merged = ! empty($remoteData) ? $remoteData : $webhookPayload;
        $extracted = $this->extractVerifiedIdentity($merged);

        $updates = [
            'digio_status' => 'completed',
            'digio_verified_at' => $kyc->digio_verified_at ?? now(),
            'digio_payload' => $merged ?: $kyc->digio_payload,
            'rejection_reason' => null,
        ];

        // Track Video Verification / Liveness / Selfie if present in Digio actions
        $videoAction = $this->extractVideoVerification($merged);
        if ($videoAction['completed']) {
            $updates['digio_video_status'] = 'completed';
            $updates['digio_video_verified_at'] = $kyc->digio_video_verified_at ?? now();
            if (! empty($videoAction['media_id']) && $this->isConfigured()) {
                $videoMedia = $this->downloadMedia((string) $videoAction['media_id'], 'VIDEO', false);
                if ($videoMedia) {
                    $videoPath = 'kyc-docs/digio_video_' . $kyc->id . '.mp4';
                    Storage::disk('local')->put($videoPath, $videoMedia);
                    $updates['digio_video_media_path'] = $videoPath;
                }
            }
        }

        foreach ([
            'full_name',
            'date_of_birth',
            'gender',
            'pan_number',
            'aadhaar_last_four',
            'father_name',
        ] as $field) {
            if (! empty($extracted[$field])) {
                $updates[$field] = $extracted[$field];
            }
        }

        // Preserve user's 12-digit Aadhaar only when its last 4 digits match Digio's verified Aadhaar; otherwise overwrite with Digio masked value
        if (! empty($extracted['aadhaar_number']) && preg_match('/^\d{12}$/', (string) $extracted['aadhaar_number'])) {
            $updates['aadhaar_number'] = $extracted['aadhaar_number'];
        } elseif (! empty($extracted['aadhaar_number_masked'])) {
            $existingDigits = preg_replace('/\D/', '', (string) $kyc->aadhaar_number);
            $digioLastFour = (string) ($extracted['aadhaar_last_four'] ?? substr((string) $extracted['aadhaar_number_masked'], -4));
            if (strlen($existingDigits) !== 12 || substr($existingDigits, -4) !== $digioLastFour) {
                $updates['aadhaar_number'] = $extracted['aadhaar_number_masked'];
            }
        }

        // Overwrite full address cleanly when Digio returns verified Aadhaar address (do not leave old form city/state/pincode/line2)
        if (! empty($extracted['address'])) {
            $updates['address'] = $extracted['address'];
            $updates['address_line2'] = null;
            $updates['city'] = ! empty($extracted['city']) ? $extracted['city'] : null;
            $updates['state'] = ! empty($extracted['state']) ? $extracted['state'] : null;
            $updates['pincode'] = ! empty($extracted['pincode']) ? $extracted['pincode'] : null;
        } else {
            foreach (['city', 'state', 'pincode'] as $addrPart) {
                if (! empty($extracted[$addrPart])) {
                    $updates[$addrPart] = $extracted[$addrPart];
                }
            }
        }

        // Prefer live Selfie captured during Digio verification; fallback to Aadhaar card photo if unavailable
        $selfieSaved = false;
        $selfieAction = $this->extractSelfieVerification($merged);
        if (! empty($selfieAction['image_base64'])) {
            $decodedSelfie = base64_decode((string) $selfieAction['image_base64'], true);
            if ($decodedSelfie !== false && $decodedSelfie !== '') {
                $selfiePath = 'kyc-docs/digio_selfie_' . $kyc->id . '.jpg';
                Storage::disk('local')->put($selfiePath, $decodedSelfie);
                $updates['aadhaar_photo_path'] = $selfiePath;
                $selfieSaved = true;
            }
        } elseif (! empty($selfieAction['media_id']) && $this->isConfigured()) {
            $selfieMedia = $this->downloadMedia((string) $selfieAction['media_id'], 'SELFIE', false);
            if ($selfieMedia) {
                $selfiePath = 'kyc-docs/digio_selfie_' . $kyc->id . '.jpg';
                Storage::disk('local')->put($selfiePath, $selfieMedia);
                $updates['aadhaar_photo_path'] = $selfiePath;
                $selfieSaved = true;
            }
        }

        if (! $selfieSaved && ! empty($extracted['photo_base64'])) {
            $decoded = base64_decode((string) $extracted['photo_base64'], true);
            if ($decoded !== false && $decoded !== '') {
                $photoPath = 'kyc-docs/digio_aadhaar_photo_' . $kyc->id . '.jpg';
                Storage::disk('local')->put($photoPath, $decoded);
                $updates['aadhaar_photo_path'] = $photoPath;
            }
        }

        // Fetch Aadhaar XML and overwrite Aadhaar/PAN documents from Digio media when available
        $mediaId = $extracted['aadhaar_media_id'] ?? null;
        if ($mediaId && $this->isConfigured()) {
            $xmlContent = $this->downloadMedia((string) $mediaId, 'AADHAAR', true);
            if ($xmlContent) {
                $xmlPath = 'kyc-docs/digio_aadhaar_' . $kyc->id . '.xml';
                Storage::disk('local')->put($xmlPath, $xmlContent);
                $updates['digio_aadhaar_xml_path'] = $xmlPath;
            }

            $aadhaarDocPath = $this->storeDigioMediaFile((string) $mediaId, 'AADHAAR', 'digio_aadhaar_doc', $kyc->id);
            if ($aadhaarDocPath) {
                $updates['aadhaar_front_image'] = $aadhaarDocPath;
            }
        }

        $panMediaId = $extracted['pan_media_id'] ?? null;
        if ($panMediaId && $this->isConfigured()) {
            $panDocPath = $this->storeDigioMediaFile((string) $panMediaId, 'PAN', 'digio_pan_doc', $kyc->id);
            if ($panDocPath) {
                $updates['pan_document'] = $panDocPath;
            }
        }

        // Auto-approve only once ALL checks pass via finalizeIfReady()
        $kyc->update($updates);
        $kyc->refresh();

        // Keep users.name in sync with Digio-verified Aadhaar name so KYC, MITC & User records all match
        if (! empty($updates['full_name']) && $kyc->user && $kyc->user->name !== $updates['full_name']) {
            $kyc->user->update(['name' => $updates['full_name']]);
        }

        return $this->finalizeIfReady($kyc);
    }

    /**
     * Initiate a separate Digio Video Verification (VKYC) workflow if DIGIO_VIDEO_TEMPLATE_NAME is configured.
     */
    public function createVideoVerificationRequest(KycProfile $kyc, array $options = []): array
    {
        $templateName = trim((string) ($options['template_name'] ?? config('services.digio.video_template_name', '')));
        if ($templateName === '') {
            throw new RuntimeException('DIGIO_VIDEO_TEMPLATE_NAME is not configured.');
        }

        $customerIdentifier = trim((string) ($options['customer_identifier']
            ?? $kyc->digio_customer_identifier
            ?? $kyc->email
            ?? $kyc->phone
            ?? ''));

        if ($customerIdentifier === '') {
            throw new RuntimeException('Customer email or phone is required to initiate Video Verification.');
        }

        $redirectUrl = $options['redirect_url'] ?? config('services.digio.redirect_url') ?: url('/kyc?digio_step_done=1');
        $payload = [
            'customer_identifier' => $customerIdentifier,
            'customer_name' => $kyc->full_name ?: ($kyc->user?->name ?? 'Valued Client'),
            'template_name' => $templateName,
            'notify_customer' => false,
            'expire_in_days' => (int) config('services.digio.expire_in_days', 7),
            'reference_id' => 'VKYC-' . ($kyc->uuid ?: $kyc->id),
            'options' => [
                'redirect_url' => $redirectUrl,
            ],
        ];

        $response = Http::withBasicAuth(
            (string) config('services.digio.client_id'),
            (string) config('services.digio.client_secret')
        )
            ->acceptJson()
            ->timeout(25)
            ->post($this->baseUrl() . '/client/kyc/v2/request/with_template', $payload);

        if (! $response->successful()) {
            Log::error('Digio createVideoVerificationRequest failed', [
                'kyc_id' => $kyc->id,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);
            throw new RuntimeException(
                $response->json('message') ?? $response->json('error_msg') ?? 'Failed to initiate Digio Video Verification.',
                $response->status()
            );
        }

        $data = $response->json() ?? [];
        $requestId = $data['id'] ?? $data['request_id'] ?? null;
        $accessToken = Arr::get($data, 'access_token.id') ?? $data['access_token'] ?? null;
        $videoUrl = $data['workflow_url']
            ?? $data['signing_url']
            ?? $this->buildFallbackWorkflowUrl($requestId, $customerIdentifier, $accessToken, $redirectUrl);

        $kyc->update([
            'digio_video_request_id' => $requestId,
            'digio_video_status' => 'requested',
            'digio_video_url' => $videoUrl,
        ]);

        return [
            'request_id' => $requestId,
            'customer_identifier' => $customerIdentifier,
            'access_token' => is_string($accessToken) ? $accessToken : null,
            'workflow_url' => $videoUrl,
            'environment' => config('services.digio.environment', 'production'),
            'template_name' => $templateName,
        ];
    }

    /**
     * Initiate Aadhaar eSign via Digio for the client's MITC & KYC Agreement PDF.
     */
    public function createEsignRequest(KycProfile $kyc, array $options = []): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('Digio credentials are not configured.');
        }

        $customerIdentifier = trim((string) ($options['customer_identifier']
            ?? $kyc->digio_customer_identifier
            ?? $kyc->email
            ?? $kyc->phone
            ?? $kyc->user?->email
            ?? ''));

        if ($customerIdentifier === '') {
            throw new RuntimeException('Customer email or phone is required to initiate Aadhaar eSign.');
        }

        $pdfBinary = $this->resolveAgreementPdfBinary($kyc);
        $fileName = 'Worth Market Research_KYC_MITC_' . ($kyc->uuid ?: $kyc->id) . '.pdf';

        $payload = [
            'signers' => [
                [
                    'identifier' => $customerIdentifier,
                    'name' => $kyc->full_name ?: ($kyc->user?->name ?? 'Valued Client'),
                    'sign_type' => 'aadhaar',
                    'reason' => 'SEBI Client KYC & MITC Agreement Acceptance',
                ],
            ],
            'expire_in_days' => (int) ($options['expire_in_days'] ?? config('services.digio.expire_in_days', 7)),
            'notify_signers' => false,
            'send_sign_link' => false,
            'display_on_page' => 'all',
            'file_name' => $fileName,
            'file_data' => base64_encode($pdfBinary),
        ];

        $response = Http::withBasicAuth(
            (string) config('services.digio.client_id'),
            (string) config('services.digio.client_secret')
        )
            ->acceptJson()
            ->timeout(30)
            ->post($this->baseUrl() . '/v2/client/document/uploadpdf', $payload);

        if (! $response->successful()) {
            Log::error('Digio createEsignRequest failed', [
                'kyc_id' => $kyc->id,
                'status' => $response->status(),
                'body' => $response->body(),
            ]);

            throw new RuntimeException(
                $response->json('message') ?? $response->json('error_msg') ?? 'Failed to initiate Digio Aadhaar eSign.',
                $response->status()
            );
        }

        $data = $response->json() ?? [];
        $docId = $data['id'] ?? $data['document_id'] ?? null;
        $accessToken = Arr::get($data, 'access_token.id')
            ?? Arr::get($data, 'signing_parties.0.access_token.id')
            ?? $data['access_token']
            ?? null;
        $redirectUrl = $options['redirect_url'] ?? config('services.digio.redirect_url') ?: url('/kyc?digio_step_done=1');
        $signingUrl = $data['signing_url']
            ?? Arr::get($data, 'signing_parties.0.authentication_url')
            ?? $this->buildFallbackEsignUrl($docId, $customerIdentifier, $accessToken, $redirectUrl);

        $kyc->update([
            'digio_esign_doc_id' => $docId,
            'digio_esign_access_token' => is_string($accessToken) ? $accessToken : null,
            'digio_esign_status' => 'requested',
            'digio_esign_url' => $signingUrl,
        ]);

        return [
            'document_id' => $docId,
            'customer_identifier' => $customerIdentifier,
            'access_token' => is_string($accessToken) ? $accessToken : null,
            'signing_url' => $signingUrl,
            'environment' => config('services.digio.environment', 'production'),
            'raw' => $data,
        ];
    }

    /**
     * Fetch Aadhaar eSign document status from Digio.
     */
    public function fetchEsignStatus(string $documentId): array
    {
        if (! $this->isConfigured() || $documentId === '') {
            return [];
        }

        $response = Http::withBasicAuth(
            (string) config('services.digio.client_id'),
            (string) config('services.digio.client_secret')
        )
            ->acceptJson()
            ->timeout(25)
            ->get($this->baseUrl() . "/v2/client/document/{$documentId}");

        if (! $response->successful()) {
            Log::warning('Digio fetchEsignStatus failed', [
                'document_id' => $documentId,
                'status' => $response->status(),
            ]);
            return [];
        }

        return $response->json() ?? [];
    }

    /**
     * Download the Aadhaar-signed PDF from Digio.
     */
    public function downloadSignedDocument(string $documentId): ?string
    {
        if (! $this->isConfigured() || $documentId === '') {
            return null;
        }

        $response = Http::withBasicAuth(
            (string) config('services.digio.client_id'),
            (string) config('services.digio.client_secret')
        )
            ->timeout(30)
            ->get($this->baseUrl() . '/v2/client/document/download', [
                'document_id' => $documentId,
            ]);

        if (! $response->successful()) {
            Log::warning('Digio downloadSignedDocument failed', [
                'document_id' => $documentId,
                'status' => $response->status(),
            ]);
            return null;
        }

        return $response->body();
    }

    /**
     * Sync completed Aadhaar eSign, download signed PDF, and finalize KYC + MITC if all checks pass.
     */
    public function syncCompletedEsign(KycProfile $kyc, array $payload = []): KycProfile
    {
        if ($kyc->digio_esign_doc_id && $this->isConfigured() && empty($kyc->signed_kyc_pdf_path)) {
            $signedBinary = $this->downloadSignedDocument($kyc->digio_esign_doc_id);
            if ($signedBinary && str_starts_with($signedBinary, '%PDF')) {
                $signedPath = 'kyc-docs/digio_signed_kyc_' . $kyc->id . '.pdf';
                Storage::disk('local')->put($signedPath, $signedBinary);
                $kyc->signed_kyc_pdf_path = $signedPath;
            }
        }

        $kyc->digio_esign_status = 'signed';
        $kyc->digio_esign_signed_at = $kyc->digio_esign_signed_at ?? now();
        $kyc->save();
        $kyc->refresh();

        return $this->finalizeIfReady($kyc);
    }

    /**
     * Check whether Digio KYC (and any initiated Video/eSign steps) are verified.
     */
    public function isFullyVerified(KycProfile $kyc): bool
    {
        if ($kyc->digio_status !== 'completed') {
            return false;
        }

        if (! empty($kyc->digio_video_request_id) && $kyc->digio_video_status !== 'completed') {
            return false;
        }

        if (! empty($kyc->digio_esign_doc_id) && $kyc->digio_esign_status !== 'signed') {
            return false;
        }

        return true;
    }

    /**
     * Auto-approve BOTH KYC and MITC (1 KYC + 1 MITC per user) once Aadhaar + Video + eSign are all verified.
     */
    public function finalizeIfReady(KycProfile $kyc): KycProfile
    {
        if (! $this->isFullyVerified($kyc)) {
            return $kyc;
        }

        $wasVerified = $kyc->verification_status === 'verified';

        $kyc->update([
            'verification_status' => 'verified',
            'verified_at' => $kyc->verified_at ?? now(),
            'rejection_reason' => null,
            'admin_remarks' => $kyc->admin_remarks ?: 'Auto-approved via Digio Aadhaar KYC, Video Verification & Aadhaar eSign.',
        ]);
        $kyc->refresh();

        if ($kyc->user && $kyc->user->status !== 'active') {
            $kyc->user->update(['status' => 'active']);
        }

        // Ensure single MITC record exists for this user, sync verified Aadhaar address, and approve alongside KYC
        $mitcService = app(MitcProfileService::class);
        $mitc = $mitcService->ensureForUserFromKyc($kyc);
        $mitc = $mitcService->syncAddressFromKyc($mitc, $kyc);
        if ($mitc->verification_status !== 'verified') {
            $mitc->update([
                'verification_status' => 'verified',
                'verified_at' => $mitc->verified_at ?? now(),
                'rejection_reason' => null,
                'admin_remarks' => $mitc->admin_remarks ?: 'Auto-approved alongside Digio KYC, Video Verification & Aadhaar eSign.',
            ]);
        }

        if (! $wasVerified) {
            $this->recordAutoApprovalNotifications($kyc);
        }

        return $kyc;
    }

    public function markFailed(KycProfile $kyc, string $status = 'failed', array $payload = []): KycProfile
    {
        $kyc->update([
            'digio_status' => $status,
            'digio_payload' => $payload ?: $kyc->digio_payload,
        ]);

        return $kyc->refresh();
    }

    public function verifyWebhookSignature(Request $request): bool
    {
        $secret = (string) config('services.digio.webhook_secret', '');
        if ($secret === '') {
            return true;
        }

        $signature = (string) ($request->header('X-Digio-Checksum')
            ?? $request->header('X-Digio-Signature')
            ?? '');

        if ($signature === '') {
            return false;
        }

        $computed = hash_hmac('sha256', $request->getContent(), $secret);

        return hash_equals($computed, $signature);
    }

    /**
     * Normalize Aadhaar & PAN attributes across Digio response shapes.
     */
    protected function extractVerifiedIdentity(array $data): array
    {
        $result = [];

        // Check actions[] or execution_request / digilocker_details
        $actions = Arr::get($data, 'actions', []);
        $aadhaarDetails = Arr::get($data, 'payload.aadhaar')
            ?? Arr::get($data, 'aadhaar')
            ?? Arr::get($data, 'details.aadhaar')
            ?? [];
        $panDetails = Arr::get($data, 'payload.pan')
            ?? Arr::get($data, 'pan')
            ?? Arr::get($data, 'details.pan')
            ?? [];

        if (is_array($actions)) {
            foreach ($actions as $action) {
                $type = strtoupper((string) ($action['type'] ?? $action['action_ref'] ?? ''));
                $details = $action['details'] ?? $action['execution_result'] ?? [];
                if (! is_array($details)) {
                    continue;
                }
                if (is_array($details['aadhaar'] ?? null)) {
                    $aadhaarDetails = array_merge($aadhaarDetails, $details['aadhaar']);
                } elseif (str_contains($type, 'DIGILOCKER') || str_contains($type, 'AADHAAR')) {
                    $aadhaarDetails = array_merge($aadhaarDetails, $details);
                }
                if (is_array($details['pan'] ?? null)) {
                    $panDetails = array_merge($panDetails, $details['pan']);
                } elseif (str_contains($type, 'PAN')) {
                    $panDetails = array_merge($panDetails, $details);
                }
            }
        }

        $name = $aadhaarDetails['name'] ?? $panDetails['name'] ?? Arr::get($data, 'customer_name');
        if (! empty($name)) {
            $result['full_name'] = trim((string) $name);
        }

        $dob = $aadhaarDetails['dob'] ?? $panDetails['dob'] ?? null;
        if (! empty($dob)) {
            $parsedDob = date_create((string) $dob);
            if ($parsedDob) {
                $result['date_of_birth'] = $parsedDob->format('Y-m-d');
            }
        }

        if (! empty($aadhaarDetails['gender'])) {
            $result['gender'] = trim((string) $aadhaarDetails['gender']);
        }

        if (! empty($aadhaarDetails['care_of']) || ! empty($aadhaarDetails['father_name'])) {
            $result['father_name'] = trim((string) ($aadhaarDetails['father_name'] ?? $aadhaarDetails['care_of']));
        }

        $address = $aadhaarDetails['current_address']
            ?? $aadhaarDetails['permanent_address']
            ?? $aadhaarDetails['address']
            ?? null;
        $addressDetails = $aadhaarDetails['current_address_details']
            ?? $aadhaarDetails['permanent_address_details']
            ?? null;

        if (is_array($address)) {
            $result['address'] = trim(implode(', ', array_filter([
                $address['house'] ?? null,
                $address['street'] ?? null,
                $address['locality'] ?? null,
                $address['vtc'] ?? null,
            ])));
            $result['city'] = $address['district_or_city'] ?? $address['dist'] ?? $address['city'] ?? null;
            $result['state'] = $address['state'] ?? null;
            $result['pincode'] = $address['pincode'] ?? $address['pc'] ?? null;
        } elseif (is_string($address) && trim($address) !== '') {
            $result['address'] = trim($address);
        }

        if (is_array($addressDetails)) {
            $result['city'] = $result['city'] ?? ($addressDetails['district_or_city'] ?? $addressDetails['dist'] ?? $addressDetails['city'] ?? $addressDetails['vtc'] ?? null);
            $result['state'] = $result['state'] ?? ($addressDetails['state'] ?? null);
            $result['pincode'] = $result['pincode'] ?? ($addressDetails['pincode'] ?? $addressDetails['pc'] ?? null);
        }

        if (! empty($result['address']) && (empty($result['city']) || empty($result['state']) || empty($result['pincode']))) {
            $parts = array_values(array_filter(array_map('trim', explode(',', (string) $result['address'])), static fn ($p) => $p !== ''));
            if (! empty($parts)) {
                $last = end($parts);
                if (preg_match('/\b(\d{6})\b/', $last, $pinMatch)) {
                    $result['pincode'] = $result['pincode'] ?? $pinMatch[1];
                    $cleanedLast = trim(preg_replace('/[-,\s]*\b\d{6}\b/', '', $last));
                    array_pop($parts);
                    if ($cleanedLast !== '') {
                        $parts[] = $cleanedLast;
                    }
                }
                if (empty($result['state']) && count($parts) >= 1) {
                    $candidateState = array_pop($parts);
                    if ($candidateState !== '' && ! is_numeric($candidateState)) {
                        $result['state'] = $candidateState;
                    }
                }
                if (empty($result['city']) && count($parts) >= 1) {
                    $candidateCity = array_pop($parts);
                    if ($candidateCity !== '' && ! is_numeric($candidateCity)) {
                        $result['city'] = $candidateCity;
                    }
                }
            }
        }

        $aadhaarNum = $aadhaarDetails['id_number'] ?? $aadhaarDetails['aadhaar_number'] ?? null;
        if (! empty($aadhaarNum)) {
            $digits = preg_replace('/\D/', '', (string) $aadhaarNum);
            if (strlen($digits) === 12) {
                $result['aadhaar_number'] = $digits;
                $result['aadhaar_last_four'] = substr($digits, -4);
            } elseif (strlen($digits) >= 4) {
                $lastFour = substr($digits, -4);
                $result['aadhaar_last_four'] = $lastFour;
                $result['aadhaar_number_masked'] = 'XXXXXXXX' . $lastFour;
            }
        }

        $panNum = $panDetails['id_number'] ?? $panDetails['pan_number'] ?? null;
        if (! empty($panNum)) {
            $result['pan_number'] = strtoupper(trim((string) $panNum));
        }

        $photo = $aadhaarDetails['image'] ?? $aadhaarDetails['photo'] ?? $aadhaarDetails['photo_base64'] ?? null;
        if (! empty($photo) && is_string($photo)) {
            $result['photo_base64'] = preg_replace('/^data:image\/\w+;base64,/', '', $photo);
        }

        $result['aadhaar_media_id'] = $aadhaarDetails['file_id'] ?? $aadhaarDetails['media_id'] ?? null;
        $result['pan_media_id'] = $panDetails['file_id'] ?? $panDetails['media_id'] ?? null;

        return $result;
    }

    /**
     * Download a Digio media file (PDF/image) and store it in local kyc-docs storage.
     */
    protected function storeDigioMediaFile(string $mediaId, string $docType, string $prefix, int $kycId): ?string
    {
        $binary = $this->downloadMedia($mediaId, $docType, false);
        if (! $binary) {
            return null;
        }

        $ext = 'jpg';
        if (str_starts_with($binary, '%PDF')) {
            $ext = 'pdf';
        } elseif (str_starts_with($binary, "\x89PNG")) {
            $ext = 'png';
        }

        $path = "kyc-docs/{$prefix}_{$kycId}.{$ext}";
        Storage::disk('local')->put($path, $binary);

        return $path;
    }

    protected function buildFallbackWorkflowUrl(?string $requestId, string $customerIdentifier, mixed $accessToken, ?string $redirectUrl = null): ?string
    {
        if (! $requestId) {
            return null;
        }

        $host = config('services.digio.environment') === 'production'
            ? 'https://app.digio.in'
            : 'https://ext.digio.in';

        $token = is_string($accessToken) ? $accessToken : '';
        $redirect = urlencode($redirectUrl ?: config('services.digio.redirect_url') ?: url('/kyc?digio_step_done=1'));

        return "{$host}/#/gateway/login/{$requestId}/{$token}/{$customerIdentifier}?redirect_url={$redirect}";
    }

    protected function buildFallbackEsignUrl(?string $docId, string $customerIdentifier, mixed $accessToken, ?string $redirectUrl = null): ?string
    {
        if (! $docId) {
            return null;
        }

        $host = config('services.digio.environment') === 'production'
            ? 'https://app.digio.in'
            : 'https://ext.digio.in';

        $token = is_string($accessToken) ? $accessToken : '';
        $redirect = urlencode($redirectUrl ?: config('services.digio.redirect_url') ?: url('/kyc?digio_step_done=1'));

        return "{$host}/#/gateway/login/{$docId}/{$token}/{$customerIdentifier}?redirect_url={$redirect}";
    }

    protected function extractVideoVerification(array $data): array
    {
        $actions = Arr::get($data, 'actions', []);
        if (! is_array($actions)) {
            return ['completed' => false, 'media_id' => null];
        }

        $fallbackSelfie = null;
        foreach ($actions as $action) {
            if (! is_array($action)) {
                continue;
            }
            $type = strtoupper((string) ($action['type'] ?? $action['action_ref'] ?? ''));
            $status = strtolower((string) ($action['status'] ?? ''));
            $details = $action['details'] ?? $action['execution_result'] ?? [];
            $mediaId = is_array($details)
                ? ($details['file_id'] ?? $details['media_id'] ?? $details['video_id'] ?? $details['video_file_id'] ?? $details['recording_id'] ?? $action['file_id'] ?? $action['media_id'] ?? null)
                : ($action['file_id'] ?? $action['media_id'] ?? null);
            $completed = in_array($status, ['approved', 'completed', 'success', 'approval_pending'], true) || ! empty($mediaId);

            if (str_contains($type, 'VIDEO') || str_contains($type, 'VKYC')) {
                return [
                    'completed' => $completed,
                    'media_id' => $mediaId,
                ];
            }

            if ($fallbackSelfie === null && (str_contains($type, 'SELFIE') || str_contains($type, 'LIVENESS'))) {
                $fallbackSelfie = [
                    'completed' => $completed,
                    'media_id' => $mediaId,
                ];
            }
        }

        return $fallbackSelfie ?? ['completed' => false, 'media_id' => null];
    }

    protected function extractSelfieVerification(array $data): array
    {
        $actions = Arr::get($data, 'actions', []);
        if (! is_array($actions)) {
            return ['media_id' => null, 'image_base64' => null];
        }

        foreach ($actions as $action) {
            if (! is_array($action)) {
                continue;
            }
            $type = strtoupper((string) ($action['type'] ?? $action['action_ref'] ?? ''));
            if (! str_contains($type, 'SELFIE') && ! str_contains($type, 'LIVENESS')) {
                continue;
            }

            $details = $action['details'] ?? $action['execution_result'] ?? [];
            $imageBase64 = is_array($details)
                ? ($details['image'] ?? $details['photo'] ?? $details['photo_base64'] ?? $details['selfie'] ?? null)
                : null;
            $mediaId = is_array($details)
                ? ($details['file_id'] ?? $details['media_id'] ?? $details['image_id'] ?? $action['file_id'] ?? $action['media_id'] ?? null)
                : ($action['file_id'] ?? $action['media_id'] ?? null);

            if (! empty($imageBase64) || ! empty($mediaId)) {
                return [
                    'media_id' => $mediaId,
                    'image_base64' => $imageBase64,
                ];
            }
        }

        return ['media_id' => null, 'image_base64' => null];
    }

    protected function resolveAgreementPdfBinary(KycProfile $kyc): string
    {
        $mitc = MitcProfile::where('user_id', $kyc->user_id)->latest('id')->first();
        if ($mitc) {
            $result = app(MitcAgreementPdfService::class)->generateAndSave($mitc, true);
            if (! empty($result['pdf_binary'])) {
                return (string) $result['pdf_binary'];
            }
            $storagePath = $result['storage_path'] ?? null;
            if ($storagePath && file_exists($storagePath)) {
                return (string) file_get_contents($storagePath);
            }
            $relativePath = $result['relative_path'] ?? null;
            if ($relativePath && Storage::disk('public')->exists($relativePath)) {
                return (string) Storage::disk('public')->get($relativePath);
            }
        }

        $html = '<html><body style="font-family: DejaVu Sans, sans-serif; padding: 24px;">'
            . '<h2>Worth Market Research — SEBI Client KYC &amp; MITC Consent</h2>'
            . '<p><strong>Client Name:</strong> ' . e($kyc->full_name) . '</p>'
            . '<p><strong>Email:</strong> ' . e($kyc->email) . '</p>'
            . '<p><strong>Mobile:</strong> ' . e($kyc->phone) . '</p>'
            . '<p><strong>PAN:</strong> ' . e($kyc->pan_number ?: 'N/A') . '</p>'
            . '<p><strong>Date:</strong> ' . now()->format('d M Y, h:i A') . '</p>'
            . '<p>I hereby confirm that my KYC details are accurate and I accept the Most Important Terms &amp; Conditions (MITC) of Worth Market Research.</p>'
            . '</body></html>';

        return Pdf::loadHTML($html)->output();
    }

    protected function buildEmailPdfAttachments(KycProfile $kyc): array
    {
        $attachments = [];

        $mitc = MitcProfile::where('user_id', $kyc->user_id)->latest('id')->first();
        if ($mitc) {
            try {
                $result = app(MitcAgreementPdfService::class)->generateAndSave($mitc, true);
                $mitcFile = $result['storage_path'] ?? null;
                $publicFallback = ! empty($result['relative_path']) ? public_path('storage/' . $result['relative_path']) : null;

                $resolvedPath = null;
                if ($mitcFile && file_exists($mitcFile)) {
                    $resolvedPath = $mitcFile;
                } elseif ($publicFallback && file_exists($publicFallback)) {
                    $resolvedPath = $publicFallback;
                } elseif (! empty($result['relative_path']) && Storage::disk('public')->exists($result['relative_path'])) {
                    $resolvedPath = Storage::disk('public')->path($result['relative_path']);
                }

                $pdfBinary = $result['pdf_binary'] ?? null;
                if ($resolvedPath || ! empty($pdfBinary)) {
                    $attachments[] = [
                        'path' => $resolvedPath,
                        'data' => $pdfBinary,
                        'name' => $result['file_name'] ?? 'Worth Market Research_MITC_Agreement.pdf',
                    ];
                }
            } catch (\Throwable $e) {
                Log::warning('Failed to attach MITC PDF: ' . $e->getMessage());
            }
        }

        if (! empty($kyc->signed_kyc_pdf_path) && Storage::disk('local')->exists($kyc->signed_kyc_pdf_path)) {
            $attachments[] = [
                'path' => Storage::disk('local')->path($kyc->signed_kyc_pdf_path),
                'name' => 'Worth Market Research_Aadhaar_Signed_KYC.pdf',
            ];
        }

        return $attachments;
    }

    protected function recordAutoApprovalNotifications(KycProfile $kyc): void
    {
        $clientName = $kyc->full_name ?: ($kyc->user?->name ?? 'Client');

        AdminNotification::create([
            'type' => 'kyc_approved',
            'title' => 'KYC Auto-Approved via Digio',
            'message' => "Client {$clientName}'s KYC has been verified and auto-approved via Digio DigiLocker.",
            'data' => [
                'kyc_profile_id' => $kyc->id,
                'user_id' => $kyc->user_id,
                'client_name' => $clientName,
                'digio_request_id' => $kyc->digio_request_id,
            ],
            'link' => "kyc/show/{$kyc->id}",
            'user_id' => $kyc->user_id,
            'is_read' => false,
        ]);

        if ($kyc->user_id) {
            ClientNotification::create([
                'user_id' => $kyc->user_id,
                'type' => 'kyc_approved',
                'title' => 'KYC Verified via Digio',
                'message' => 'Your Aadhaar and PAN KYC verification via Digio DigiLocker is complete and approved.',
                'data' => [
                    'kyc_profile_id' => $kyc->id,
                    'digio_request_id' => $kyc->digio_request_id,
                ],
            ]);
        }
    }
}
