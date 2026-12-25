<?php

namespace App\Http\Controllers\Client\Concerns;

use App\Models\KycProfile;
use App\Models\MitcProfile;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

trait InteractsWithClientRecords
{
    /**
     * Ensure any matching KYC profile is linked to the authenticated user.
     */
    protected function ensureKycLinked(User $user): void
    {
        $cleanEmail = strtolower(trim((string) $user->email));
        $rawPhone = preg_replace('/\D/', '', (string) $user->phone);
        $last10Phone = strlen($rawPhone) >= 10 ? substr($rawPhone, -10) : $rawPhone;
        $mitcPan = $user->mitcProfile?->pan_number;

        if (! $user->kycProfile) {
            $matchingKyc = KycProfile::where('user_id', $user->id);
            if (! empty($cleanEmail)) {
                $matchingKyc->orWhereRaw('LOWER(email) = ?', [$cleanEmail]);
            }
            if (! empty($last10Phone)) {
                $matchingKyc->orWhere('phone', 'LIKE', '%' . $last10Phone);
            }
            if (! empty($mitcPan)) {
                $matchingKyc->orWhere('pan_number', $mitcPan);
            }
            $found = $matchingKyc->latest()->first();
            if ($found) {
                $found->update(['user_id' => $user->id, 'email' => $user->email ?: $found->email]);
            }
        }
        $user->unsetRelation('kycProfile');
        $user->load('kycProfile');
    }

    /**
     * Ensure any matching MITC profile (from web public submission or flutter mobile app) is linked to this user.
     */
    protected function ensureMitcLinked(User $user): ?MitcProfile
    {
        $cleanEmail = strtolower(trim((string) $user->email));
        $rawPhone = preg_replace('/\D/', '', (string) $user->phone);
        $last10Phone = strlen($rawPhone) >= 10 ? substr($rawPhone, -10) : $rawPhone;
        $kycPan = $user->kycProfile?->pan_number;

        $matchingMitc = MitcProfile::where('user_id', $user->id);
        if (! empty($cleanEmail)) {
            $matchingMitc->orWhereRaw('LOWER(email) = ?', [$cleanEmail]);
        }
        if (! empty($last10Phone)) {
            $matchingMitc->orWhere('mobile', 'LIKE', '%' . $last10Phone);
        }
        if (! empty($kycPan)) {
            $matchingMitc->orWhere('pan_number', $kycPan);
        }

        $mitc = $matchingMitc->latest()->first();
        if ($mitc) {
            $updates = [];
            if ($mitc->user_id !== $user->id) {
                $updates['user_id'] = $user->id;
            }
            if (empty($mitc->email) && ! empty($user->email)) {
                $updates['email'] = $user->email;
            }
            if (! empty($updates)) {
                $mitc->update($updates);
            }

            // Sync user profile fields if empty
            $userUpdates = [];
            if (empty($user->name) && ! empty($mitc->full_name)) {
                $userUpdates['name'] = $mitc->full_name;
            }
            if (empty($user->phone) && ! empty($mitc->mobile)) {
                $userUpdates['phone'] = $mitc->mobile;
            }
            if (! empty($userUpdates)) {
                $user->update($userUpdates);
            }
        }

        $user->unsetRelation('mitcProfile');
        $user->load('mitcProfile');

        return $mitc;
    }

    /**
     * Master synchronization between User, KYC and MITC records across all platforms.
     */
    protected function syncUserRecords(User $user): void
    {
        $this->ensureKycLinked($user);
        $this->ensureMitcLinked($user);
        $this->ensureKycLinked($user);
    }

    /**
     * Helper to format secure document URLs for authenticated client.
     */
    protected function formatKycDocuments(?KycProfile $kyc, ?User $user = null): ?array
    {
        if (! $kyc) {
            return null;
        }

        if ($user && empty($user->remember_token)) {
            $newToken = Str::random(64);
            $user->forceFill(['remember_token' => $newToken])->save();
            Cache::put('client_token_' . $newToken, $user->id, now()->addDays(90));
        }

        $token = $user?->remember_token;
        $tokenQuery = $token ? ('?token=' . urlencode($token)) : '';

        return [
            'pan_document' => $kyc->pan_document,
            'pan_document_url' => $kyc->pan_document ? url('api/client/kyc/document/pan' . $tokenQuery) : null,
            'pan_back_image' => $kyc->pan_back_image,
            'pan_back_url' => $kyc->pan_back_image ? url('api/client/kyc/document/pan-back' . $tokenQuery) : null,
            'pan_back_image_url' => $kyc->pan_back_image ? url('api/client/kyc/document/pan-back' . $tokenQuery) : null,
            'aadhaar_front_image' => $kyc->aadhaar_front_image,
            'aadhaar_front_url' => $kyc->aadhaar_front_image ? url('api/client/kyc/document/aadhaar-front' . $tokenQuery) : null,
            'aadhaar_front_image_url' => $kyc->aadhaar_front_image ? url('api/client/kyc/document/aadhaar-front' . $tokenQuery) : null,
            'aadhaar_back_image' => $kyc->aadhaar_back_image,
            'aadhaar_back_url' => $kyc->aadhaar_back_image ? url('api/client/kyc/document/aadhaar-back' . $tokenQuery) : null,
            'aadhaar_back_image_url' => $kyc->aadhaar_back_image ? url('api/client/kyc/document/aadhaar-back' . $tokenQuery) : null,
            'has_pan_document' => (bool) $kyc->pan_document,
            'has_pan_back' => (bool) $kyc->pan_back_image,
            'has_aadhaar_front' => (bool) $kyc->aadhaar_front_image,
            'has_aadhaar_back' => (bool) $kyc->aadhaar_back_image,
        ];
    }

    /**
     * Build rich, standardized KYC status and response payload for Mobile App (Flutter) and Client Portal.
     * Accurately reflects lifecycle: Not Submitted -> Under Review (pending) -> Verified / Rejected.
     */
    protected function formatKycStatusResponse(?KycProfile $kyc, ?User $user = null): array
    {
        $hasKyc = (bool) $kyc;
        $rawStatus = $kyc?->verification_status ?? 'not_submitted';

        $isUnderReview = ($rawStatus === 'pending');
        $isVerified = ($rawStatus === 'verified');
        $isApproved = $isVerified;
        $isRejected = ($rawStatus === 'rejected');
        $isNotSubmitted = ! $hasKyc || ($rawStatus === 'not_submitted');

        $statusTitle = match ($rawStatus) {
            'verified' => 'Verified',
            'pending' => 'Under Review',
            'rejected' => 'Action Required',
            default => 'Not Done',
        };

        $statusSubtitle = match ($rawStatus) {
            'verified' => 'SEBI Verified',
            'pending' => 'Verification In Review',
            'rejected' => 'Documents Rejected',
            default => 'Pending Submission',
        };

        $statusMessage = match ($rawStatus) {
            'verified' => 'Congratulations! Your SEBI Regulatory KYC verification has been officially approved by Worth Market Research Compliance. Your account and advisory channels are fully active.',
            'pending' => 'Your regulatory KYC documents have been securely received and are currently under review by our compliance team. Once approved by the administrator, your advisory channels will be unlocked.',
            'rejected' => 'Your submitted KYC documentation requires immediate attention. Reason: ' . ($kyc?->rejection_reason ?: 'Documents were illegible, mismatched, or incomplete.') . ' Please update your records and resubmit.',
            default => 'Complete your one-time regulatory KYC identity verification to access institutional market recommendations and advisory broadcasts.',
        };

        $progressPercent = match ($rawStatus) {
            'verified' => 100,
            'pending' => 50,
            'rejected' => 15,
            default => 0,
        };

        $step = match ($rawStatus) {
            'verified' => 3,
            'pending' => 2,
            'rejected' => 1,
            default => 1,
        };

        $badgeColor = match ($rawStatus) {
            'verified' => 'success',
            'pending' => 'warning',
            'rejected' => 'danger',
            default => 'gray',
        };

        $refId = $kyc ? ('WM-KYC-' . str_pad((string) $kyc->id, 6, '0', STR_PAD_LEFT)) : null;

        $timeline = [
            [
                'step' => 1,
                'title' => 'Digital Intake & Automated Validation',
                'description' => 'Identity proofs and address documents uploaded and securely encrypted.',
                'status' => $hasKyc ? 'completed' : 'pending',
                'is_completed' => $hasKyc,
                'is_current' => ! $hasKyc,
            ],
            [
                'step' => 2,
                'title' => 'Compliance Officer Review & KRA Verification',
                'description' => 'Our SEBI-certified compliance desk cross-references documents with NSDL & UIDAI. Expected turnaround: 2 to 4 business hours.',
                'status' => $isVerified ? 'completed' : ($isUnderReview ? 'in_progress' : ($isRejected ? 'rejected' : 'pending')),
                'is_completed' => $isVerified,
                'is_current' => $isUnderReview,
            ],
            [
                'step' => 3,
                'title' => 'Research Access & Advisory Activation',
                'description' => 'Advisory channels and trading recommendations unlocked.',
                'status' => $isVerified ? 'completed' : 'pending',
                'is_completed' => $isVerified,
                'is_current' => false,
            ],
        ];

        $documents = $this->formatKycDocuments($kyc, $user);

        return [
            'has_kyc' => $hasKyc,
            'status' => $rawStatus, // 'pending' | 'verified' | 'rejected' | 'not_submitted'
            'verification_status' => $rawStatus,
            'status_key' => $isUnderReview ? 'under_review' : ($isVerified ? 'approved' : $rawStatus),
            'status_label' => $statusTitle, // 'Under Review' | 'Verified' | 'Action Required' | 'Not Done'
            'status_title' => $statusTitle,
            'status_subtitle' => $statusSubtitle,
            'status_message' => $statusMessage,
            'badge_color' => $badgeColor,
            'progress_percent' => $progressPercent,
            'progress_percentage' => $progressPercent,
            'step' => $step,
            'reference_id' => $refId,
            'referenceId' => $refId,
            'is_under_review' => $isUnderReview,
            'under_review' => $isUnderReview,
            'is_pending' => $isUnderReview,
            'is_verified' => $isVerified,
            'is_approved' => $isApproved,
            'is_rejected' => $isRejected,
            'is_not_submitted' => $isNotSubmitted,
            'can_submit' => $isNotSubmitted || $isRejected,
            'can_edit' => $isNotSubmitted || $isRejected,
            'can_resubmit' => $isRejected,
            'can_trade' => $isVerified,
            'advisory_unlocked' => $isVerified,
            'rejection_reason' => $kyc?->rejection_reason,
            'admin_remarks' => $kyc?->admin_remarks,
            'verified_at' => $kyc?->verified_at?->toIso8601String(),
            'rejected_at' => $kyc?->rejected_at?->toIso8601String(),
            'timeline' => $timeline,
            'documents' => $documents,
            'profile' => $kyc ? array_merge($kyc->toArray(), $documents ?: []) : null,
            'kyc' => $kyc ? array_merge($kyc->toArray(), $documents ?: []) : null,
        ];
    }
}
