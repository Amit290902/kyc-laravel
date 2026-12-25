<?php

namespace App\Http\Controllers\Cron;

use App\Http\Controllers\Controller;
use App\Models\KycProfile;
use App\Models\MailSendChecker;
use App\Services\AuthEmailService;
use App\Services\MitcAgreementPdfService;
use App\Services\MitcProfileService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class KycMailCronController extends Controller
{
    public const TYPE_CLIENT_WELCOME_MITC = 'client_kyc_welcome_mitc';
    public const TYPE_ADMIN_KYC_MITC = 'admin_kyc_mitc_details';

    /**
     * URL Cron Endpoint: GET|POST /cron/kyc-send-mails
     * Dispatches pending Welcome + Login Credentials + KYC/MITC PDF (Client) & Client Details + MITC PDF (Admin).
     */
    public function sendPendingKycMails(
        Request $request,
        AuthEmailService $emailService,
        MitcProfileService $mitcService,
        MitcAgreementPdfService $mitcPdfService
    ): JsonResponse {
        $configuredSecret = (string) env('CRON_SECRET', '');
        if ($configuredSecret !== '') {
            $provided = (string) ($request->query('token') ?? $request->header('X-Cron-Secret') ?? '');
            if (! hash_equals($configuredSecret, $provided)) {
                return response()->json(['success' => false, 'message' => 'Unauthorized cron token.'], 401);
            }
        }

        $retryFailed = $request->boolean('retry_failed', false);
        $limit = max(1, min(200, (int) $request->integer('limit', 50)));
        $targetUserId = $request->filled('user_id') ? (int) $request->query('user_id') : null;
        $adminEmail =  'info@kyc-portal.local';
        // $adminEmail =  'mayanksarathe25@gmail.com';

        $summary = [
            'user_id_filter' => $targetUserId,
            'checked_kycs' => 0,
            'client_delivered' => 0,
            'client_failed' => 0,
            'client_skipped' => 0,
            'admin_delivered' => 0,
            'admin_failed' => 0,
            'admin_skipped' => 0,
        ];

        $kycs = KycProfile::with('user')
            ->whereIn('verification_status', ['verified', 'approved'])
            ->when($targetUserId, fn ($q) => $q->where('user_id', $targetUserId))
            ->orderBy('id')
            ->limit($limit)
            ->get();

        foreach ($kycs as $kyc) {
            $summary['checked_kycs']++;
            $user = $kyc->user;

            if (! $user) {
                continue;
            }

            $mitc = $mitcService->ensureForUserFromKyc($kyc);
            [$pdfPath, $attachments, $agreementDownloadUrl] = $this->resolvePdfAndAttachments($kyc, $mitc, $mitcPdfService);

            $clientEmail = trim((string) ($user->email ?: $kyc->email));
            $verifiedPan = $kyc->pan_number ?: ($mitc?->pan_number ?: null);

            // 1. Client Record: Welcome + Login Credentials + KYC Verified + MITC Agreement PDF
            if ($clientEmail !== '' && filter_var($clientEmail, FILTER_VALIDATE_EMAIL) && ! str_ends_with($clientEmail, '@kycportal.client')) {
                $clientTracker = MailSendChecker::acquireForSend(
                    userId: $user->id,
                    mailType: self::TYPE_CLIENT_WELCOME_MITC,
                    recipientEmail: $clientEmail,
                    recipientType: 'client',
                    referenceType: 'kyc_profile',
                    referenceId: $kyc->id,
                    subject: \App\Models\Setting::get('welcome_mail_subject') ?: 'Welcome to Worth Market Research - KYC Verified, Credentials & MITC Agreement',
                    payload: [
                        'kyc_profile_id' => $kyc->id,
                        'mitc_profile_id' => $mitc?->id,
                    ],
                    retryFailed: $retryFailed
                );

                if (! $clientTracker) {
                    $summary['client_skipped']++;
                } else {
                    try {
                        $plainPassword = 'MR@' . random_int(100000, 999999);
                        $user->update(['password' => $plainPassword]);

                        $welcomeSent = $emailService->sendWelcomeClient(
                            user: $user,
                            generatedPassword: $plainPassword,
                            loginUrl: url('/client/login'),
                            agreementPdfPath: $pdfPath,
                            agreementPdfName: 'Worth Market Research_MITC_Agreement.pdf',
                            clientDisplayName: $kyc->full_name ?: $user->name
                        );

                        $kycApprovedSent = $emailService->sendKycApproved(
                            user: $user,
                            portalUrl: url('/client'),
                            attachmentPaths: $attachments,
                            panNumber: $verifiedPan,
                            agreementDownloadUrl: $agreementDownloadUrl
                        );

                        if ($welcomeSent || $kycApprovedSent) {
                            $clientTracker->markDelivered();
                            $summary['client_delivered']++;
                        } else {
                            $clientTracker->markFailed('Client mail transport returned false.');
                            $summary['client_failed']++;
                        }
                    } catch (Throwable $e) {
                        Log::error('KycMailCronController client mail failed: ' . $e->getMessage(), ['kyc_id' => $kyc->id]);
                        $clientTracker->markFailed($e->getMessage());
                        $summary['client_failed']++;
                    }
                }
            }

            // 2. Admin Record: Client Details + MITC Agreement PDF -> info@kyc-portal.local
            $adminTracker = MailSendChecker::acquireForSend(
                userId: $user->id,
                mailType: self::TYPE_ADMIN_KYC_MITC,
                recipientEmail: $adminEmail,
                recipientType: 'admin',
                referenceType: 'kyc_profile',
                referenceId: $kyc->id,
                subject: 'New KYC & MITC Verified: ' . ($kyc->full_name ?: 'Client'),
                payload: [
                    'kyc_profile_id' => $kyc->id,
                    'mitc_profile_id' => $mitc?->id,
                    'client_email' => $clientEmail,
                ],
                retryFailed: $retryFailed
            );

            if (! $adminTracker) {
                $summary['admin_skipped']++;
            } else {
                try {
                    $adminSent = $emailService->sendAdminKycCompleted($kyc, $attachments, $adminEmail);

                    if ($adminSent) {
                        $adminTracker->markDelivered();
                        $summary['admin_delivered']++;
                    } else {
                        $adminTracker->markFailed('Admin mail transport returned false.');
                        $summary['admin_failed']++;
                    }
                } catch (Throwable $e) {
                    Log::error('KycMailCronController admin mail failed: ' . $e->getMessage(), ['kyc_id' => $kyc->id]);
                    $adminTracker->markFailed($e->getMessage());
                    $summary['admin_failed']++;
                }
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'KYC mail cron executed.',
            'summary' => $summary,
        ]);
    }

    protected function resolvePdfAndAttachments(KycProfile $kyc, $mitc, MitcAgreementPdfService $mitcPdfService): array
    {
        $pdfPath = null;
        $attachments = [];
        $agreementDownloadUrl = null;

        if ($mitc) {
            $identifier = $mitc->uuid ?: (function_exists('secure_id') ? secure_id($mitc->id) : null) ?: (string) $mitc->id;
            $expires = now()->addDays(365)->timestamp;
            $signedToken = hash_hmac('sha256', $mitc->id . '|agreement-pdf|' . $expires, config('app.key'));
            $agreementDownloadUrl = url("mitc-agreement/download/{$identifier}?token={$signedToken}&expires={$expires}&download=1");

            try {
                $result = $mitcPdfService->generateAndSave($mitc, true);
                $fullPath = $result['storage_path'] ?? $result['full_path'] ?? null;
                $relPath = $result['relative_path'] ?? $result['path'] ?? null;

                if ($fullPath && is_file($fullPath)) {
                    $pdfPath = $fullPath;
                } elseif ($relPath && Storage::disk('public')->exists($relPath)) {
                    $pdfPath = Storage::disk('public')->path($relPath);
                } elseif ($relPath && Storage::disk('local')->exists($relPath)) {
                    $pdfPath = Storage::disk('local')->path($relPath);
                }

                if (! $pdfPath && ! empty($result['pdf_binary']) && $relPath) {
                    Storage::disk('public')->put($relPath, $result['pdf_binary']);
                    $pdfPath = Storage::disk('public')->path($relPath);
                }

                if ($pdfPath && is_file($pdfPath)) {
                    $attachments[] = [
                        'path' => $pdfPath,
                        'name' => 'Worth Market Research_MITC_Agreement.pdf',
                    ];
                }
            } catch (Throwable $e) {
                Log::warning('KycMailCronController MITC PDF warning: ' . $e->getMessage(), ['kyc_id' => $kyc->id]);
            }
        }

        if (! empty($kyc->signed_kyc_pdf_path) && Storage::disk('local')->exists($kyc->signed_kyc_pdf_path)) {
            $attachments[] = [
                'path' => Storage::disk('local')->path($kyc->signed_kyc_pdf_path),
                'name' => 'Worth Market Research_Aadhaar_Signed_KYC.pdf',
            ];
        }

        return [$pdfPath, $attachments, $agreementDownloadUrl];
    }
}
