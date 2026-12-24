<?php

namespace App\Services;

use App\Mail\AdminKycCompletedMail;
use App\Mail\LoginOtpMail;
use App\Mail\MitcAgreementSubmittedMail;
use App\Mail\ResetPasswordMail;
use App\Mail\WelcomeClientMail;
use App\Models\MitcProfile;
use App\Mail\KycApprovedMail;
use App\Mail\KycRejectedMail;
use App\Mail\MitcApprovedMail;
use App\Mail\MitcRejectedMail;
use App\Models\Admin;
use App\Models\KycProfile;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class AuthEmailService
{
    /**
     * Send login OTP to Admin.
     */
    public function sendAdminLoginOtp(Admin $admin, string $otp, int $lifetimeMinutes = 10): bool
    {
        $targetEmail = $admin->email;

        // If the admin is super_admin (or configured super admin email), route OTP to SUPER_ADMIN_OTP_EMAIL
        $superAdminEmail = (string) config('admin.super_admin_email', env('SUPER_ADMIN_EMAIL', 'worthmarketresearch@gmail.com'));
        if ($admin->role === 'super_admin' || strtolower((string) $admin->email) === strtolower($superAdminEmail)) {
            $configuredOtpEmail = config('admin.super_admin_otp_email', env('SUPER_ADMIN_OTP_EMAIL', 'Priyankasingh191982@gmail.com'));
            if (! empty($configuredOtpEmail)) {
                $targetEmail = $configuredOtpEmail;
            }
        }

        try {
            Mail::to($targetEmail)->send(
                new LoginOtpMail(
                    otp: $otp,
                    lifetimeMinutes: $lifetimeMinutes,
                    recipientName: $admin->name ?? ($admin->role === 'super_admin' ? 'Super Administrator' : 'Administrator')
                )
            );
            Log::info("Admin login OTP email dispatched to {$targetEmail} for admin account {$admin->email}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send admin login OTP email to {$targetEmail}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send login OTP to Client.
     */
    public function sendClientLoginOtp(User $user, string $otp, int $lifetimeMinutes = 10): bool
    {
        try {
            Mail::to($user->email)->send(
                new LoginOtpMail(
                    otp: $otp,
                    lifetimeMinutes: $lifetimeMinutes,
                    recipientName: $user->name ?? 'Valued Client'
                )
            );
            Log::info("Client login OTP email dispatched to {$user->email}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send client login OTP email to {$user->email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send KYC Registration Welcome Email to newly registered Client (with optional MITC Agreement PDF).
     */
    public function sendWelcomeClient(
        User $user,
        string $generatedPassword,
        ?string $loginUrl = null,
        ?string $agreementPdfPath = null,
        ?string $agreementPdfName = null,
        ?string $clientDisplayName = null
    ): bool {
        $resolvedLoginUrl = $loginUrl ?: url('/client/login');
        $resolvedName = trim((string) ($clientDisplayName ?: $user->name ?: 'Valued Client'));

        $rawSubject = \App\Models\Setting::get('welcome_mail_subject');
        $subjectTemplate = (is_string($rawSubject) && trim($rawSubject) !== '')
            ? $rawSubject
            : \App\Support\WelcomeMailHelper::getDefaultSubject();

        $rawContent = \App\Models\Setting::get('welcome_mail_content');
        $bodyTemplate = (is_string($rawContent) && trim($rawContent) !== '')
            ? $rawContent
            : \App\Support\WelcomeMailHelper::getDefaultTemplate();

        $templateData = [
            'client_name' => $resolvedName,
            'email' => (string) $user->email,
            'password' => $generatedPassword,
            'login_url' => $resolvedLoginUrl,
        ];

        $resolvedSubject = \App\Support\WelcomeMailHelper::replaceVariables($subjectTemplate, $templateData);
        $resolvedBodyText = \App\Support\WelcomeMailHelper::replaceVariables($bodyTemplate, $templateData);
        $welcomeBodyHtml = \App\Support\WelcomeMailHelper::formatAsHtml($resolvedBodyText);

        try {
            Mail::to($user->email)->send(
                new WelcomeClientMail(
                    clientName: $resolvedName,
                    email: $user->email,
                    generatedPassword: $generatedPassword,
                    loginUrl: $resolvedLoginUrl,
                    agreementPdfPath: $agreementPdfPath,
                    agreementPdfName: $agreementPdfName,
                    customSubject: $resolvedSubject,
                    welcomeBodyHtml: $welcomeBodyHtml
                )
            );
            Log::info("Registration welcome email dispatched to {$user->email}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send welcome email to {$user->email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send MITC Agreement PDF notification to compliance admin (info@worthmarketresearch.in).
     */
    public function sendMitcAgreementAdminNotification(
        MitcProfile $mitc,
        ?string $pdfPath = null,
        ?string $pdfName = null,
        ?string $adminEmail = null,
        ?string $downloadUrl = null
    ): bool {
        $target = $adminEmail ?: (string) config('mail.admin_compliance_email', 'info@worthmarketresearch.in');
        if ($target === '') {
            return false;
        }

        $refId = 'MV-MITC-' . str_pad((string) $mitc->id, 6, '0', STR_PAD_LEFT);

        try {
            Mail::to($target)->send(
                new MitcAgreementSubmittedMail(
                    clientName: $mitc->full_name ?: 'Valued Client',
                    clientEmail: (string) $mitc->email,
                    clientPhone: $mitc->mobile,
                    panNumber: $mitc->pan_number,
                    referenceId: $refId,
                    forAdmin: true,
                    agreementPdfPath: $pdfPath,
                    agreementPdfName: $pdfName,
                    downloadUrl: $downloadUrl
                )
            );
            Log::info("MITC admin agreement email dispatched to {$target} for {$refId}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send MITC admin agreement email to {$target}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send MITC Agreement PDF copy to an existing client when Welcome email was not sent.
     */
    public function sendMitcAgreementClientCopy(
        MitcProfile $mitc,
        ?string $pdfPath = null,
        ?string $pdfName = null,
        ?string $downloadUrl = null
    ): bool {
        if (empty($mitc->email) || ! filter_var($mitc->email, FILTER_VALIDATE_EMAIL)) {
            return false;
        }

        $refId = 'MV-MITC-' . str_pad((string) $mitc->id, 6, '0', STR_PAD_LEFT);

        try {
            Mail::to($mitc->email)->send(
                new MitcAgreementSubmittedMail(
                    clientName: $mitc->full_name ?: 'Valued Client',
                    clientEmail: (string) $mitc->email,
                    clientPhone: $mitc->mobile,
                    panNumber: $mitc->pan_number,
                    referenceId: $refId,
                    forAdmin: false,
                    agreementPdfPath: $pdfPath,
                    agreementPdfName: $pdfName,
                    downloadUrl: $downloadUrl
                )
            );
            Log::info("MITC client agreement email dispatched to {$mitc->email} for {$refId}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send MITC client agreement email to {$mitc->email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send Password Reset Link to user or admin.
     */
    public function sendPasswordReset(string $email, string $token, string $name = 'Valued User', int $validityMinutes = 5): bool
    {
        $resetUrl = url('/reset-password/' . $token . '?email=' . urlencode($email));

        try {
            Mail::to($email)->send(
                new ResetPasswordMail(
                    name: $name,
                    resetUrl: $resetUrl,
                    validityMinutes: $validityMinutes
                )
            );
            Log::info("Password reset email dispatched to {$email}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send password reset email to {$email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send KYC Approved notification email to client (with optional MITC/signed PDF attachments).
     */
    public function sendKycApproved(
        User $user,
        ?string $portalUrl = null,
        array $attachmentPaths = [],
        ?string $panNumber = null,
        ?string $agreementDownloadUrl = null
    ): bool {
        $resolvedPortalUrl = $portalUrl ?: url('/client');

        try {
            Mail::to($user->email)->send(
                new KycApprovedMail(
                    clientName: $user->name ?? 'Valued Client',
                    email: $user->email,
                    portalUrl: $resolvedPortalUrl,
                    attachmentPaths: $attachmentPaths,
                    panNumber: $panNumber,
                    agreementDownloadUrl: $agreementDownloadUrl
                )
            );
            Log::info("KYC Approved email dispatched to {$user->email}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send KYC Approved email to {$user->email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send completed KYC & MITC Agreement PDF notification to Admin (info@worthmarketresearch.in).
     */
    public function sendAdminKycCompleted(KycProfile $kyc, array $attachmentPaths = [], ?string $adminEmail = null): bool
    {
        $recipient = $adminEmail ?: (config('services.digio.admin_email') ?: 'info@worthmarketresearch.in');

        try {
            Mail::to($recipient)->send(
                new AdminKycCompletedMail(
                    kyc: $kyc,
                    attachmentPaths: $attachmentPaths
                )
            );
            Log::info("Admin KYC & MITC completed email dispatched to {$recipient}", ['kyc_id' => $kyc->id]);
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send Admin KYC completed email to {$recipient}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send KYC Rejected notification email to client with stated reason.
     */
    public function sendKycRejected(User $user, string $rejectionReason, ?string $kycUrl = null): bool
    {
        $resolvedKycUrl = $kycUrl ?: url('/client/kyc');

        try {
            Mail::to($user->email)->send(
                new KycRejectedMail(
                    clientName: $user->name ?? 'Valued Client',
                    email: $user->email,
                    rejectionReason: $rejectionReason,
                    kycUrl: $resolvedKycUrl
                )
            );
            Log::info("KYC Rejected email dispatched to {$user->email} with reason: {$rejectionReason}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send KYC Rejected email to {$user->email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send MITC Approved notification email to client.
     */
    public function sendMitcApproved(string $clientName, string $email, ?string $portalUrl = null, ?string $referenceId = null, ?string $panNumber = null, ?string $brandName = null): bool
    {
        $resolvedPortalUrl = $portalUrl ?: url('/client/mitc');
        $resolvedBrand = $brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');

        try {
            Mail::to($email)->send(
                new MitcApprovedMail(
                    clientName: $clientName,
                    email: $email,
                    portalUrl: $resolvedPortalUrl,
                    referenceId: $referenceId,
                    panNumber: $panNumber,
                    brandName: $resolvedBrand
                )
            );
            Log::info("MITC Approved email dispatched to {$email}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send MITC Approved email to {$email}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Send MITC Rejected notification email to client with the exact admin reason.
     */
    public function sendMitcRejected(string $clientName, string $email, string $rejectionReason, ?string $reapplyUrl = null, ?string $referenceId = null, ?string $brandName = null): bool
    {
        $resolvedReapplyUrl = $reapplyUrl ?: url('/mitc');
        $resolvedBrand = $brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');

        try {
            Mail::to($email)->send(
                new MitcRejectedMail(
                    clientName: $clientName,
                    email: $email,
                    rejectionReason: $rejectionReason,
                    reapplyUrl: $resolvedReapplyUrl,
                    referenceId: $referenceId,
                    brandName: $resolvedBrand
                )
            );
            Log::info("MITC Rejected email dispatched to {$email} with admin remark: {$rejectionReason}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send MITC Rejected email to {$email}: " . $e->getMessage());
            return false;
        }
    }
}
