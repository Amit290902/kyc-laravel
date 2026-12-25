<?php

namespace App\Services;

use App\Models\AdminNotification;
use App\Models\KycProfile;
use App\Models\MitcProfile;
use App\Models\Setting;
use App\Models\User;
use App\Support\MitcHelper;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MitcProfileService
{
    public function save(array $data, ?MitcProfile $profile = null): MitcProfile
    {
        $profile ??= new MitcProfile;

        // Auto-manage verified_at and rejection_reason based on verification_status
        $status = $data['verification_status'] ?? ($profile->verification_status ?? 'pending');
        if ($status === 'verified') {
            $data['verified_at'] = $data['verified_at'] ?? $profile->verified_at ?? now();
            $data['rejection_reason'] = null;
        } elseif ($status === 'rejected') {
            $data['verified_at'] = null;
        } else { // pending
            $data['verified_at'] = null;
            $data['rejection_reason'] = null;
        }

        // Handle signature upload or removal
        if (! empty($data['remove_signature'])) {
            if ($profile->signature_image) {
                Storage::disk('local')->delete($profile->signature_image);
            }
            $data['signature_image'] = null;
        } elseif (isset($data['signature_image']) && $data['signature_image'] instanceof UploadedFile) {
            if ($profile->signature_image) {
                Storage::disk('local')->delete($profile->signature_image);
            }
            $data['signature_image'] = $data['signature_image']->store('mitc-docs', 'local');
        } else {
            unset($data['signature_image']);
        }

        // Handle agreement upload or removal ("mitc jab create hoga tab usme ek new column agreement upload krne ka option aayaga. ye document ya image hogi ok")
        if (! empty($data['remove_agreement'])) {
            if ($profile->agreement_document) {
                Storage::disk('local')->delete($profile->agreement_document);
            }
            $data['agreement_document'] = null;
        } elseif (isset($data['agreement_document']) && $data['agreement_document'] instanceof UploadedFile) {
            if ($profile->agreement_document) {
                Storage::disk('local')->delete($profile->agreement_document);
            }
            $data['agreement_document'] = $data['agreement_document']->store('mitc-docs', 'local');
        } else {
            unset($data['agreement_document']);
        }

        unset($data['remove_signature'], $data['remove_agreement']);

        $profile->fill($data);
        $profile->save();

        return $profile->load('user');
    }

    /**
     * Find existing pending/under_review or verified/approved MITC profile by email or mobile.
     */
    public static function findExistingActiveMitc(?string $email, ?string $mobile, ?int $excludeProfileId = null, ?int $excludeUserId = null): ?MitcProfile
    {
        $email = !empty($email) ? strtolower(trim($email)) : null;
        $mobile = !empty($mobile) ? trim($mobile) : null;
        $rawMobile = !empty($mobile) ? preg_replace('/\D/', '', $mobile) : null;
        $last10 = !empty($rawMobile) && strlen($rawMobile) >= 10 ? substr($rawMobile, -10) : $rawMobile;

        if (empty($email) && empty($mobile) && empty($last10)) {
            return null;
        }

        // 1. Check directly in mitc_profiles
        $direct = MitcProfile::query()
            ->where(function ($q) use ($email, $mobile, $last10) {
                $hasClause = false;
                if (!empty($email)) {
                    $q->where('email', $email);
                    $hasClause = true;
                }
                if (!empty($mobile)) {
                    if ($hasClause) {
                        $q->orWhere('mobile', $mobile);
                    } else {
                        $q->where('mobile', $mobile);
                        $hasClause = true;
                    }
                    if (!empty($last10)) {
                        $q->orWhere('mobile', 'like', "%{$last10}");
                    }
                }
            })
            ->whereIn('verification_status', ['pending', 'under_review', 'verified', 'approved'])
            ->when($excludeProfileId, fn ($q) => $q->where('id', '!=', $excludeProfileId))
            ->when($excludeUserId, fn ($q) => $q->where('user_id', '!=', $excludeUserId))
            ->latest('id')
            ->first();

        if ($direct) {
            return $direct;
        }

        // 2. Check via linked user records
        $viaUser = \App\Models\User::query()
            ->where(function ($q) use ($email, $mobile, $last10) {
                $hasClause = false;
                if (!empty($email)) {
                    $q->where('email', $email);
                    $hasClause = true;
                }
                if (!empty($mobile)) {
                    if ($hasClause) {
                        $q->orWhere('phone', $mobile);
                    } else {
                        $q->where('phone', $mobile);
                        $hasClause = true;
                    }
                    if (!empty($last10)) {
                        $q->orWhere('phone', 'like', "%{$last10}");
                    }
                }
            })
            ->when($excludeUserId, fn ($q) => $q->where('id', '!=', $excludeUserId))
            ->whereHas('mitcProfile', function ($q) use ($excludeProfileId) {
                $q->whereIn('verification_status', ['pending', 'under_review', 'verified', 'approved'])
                  ->when($excludeProfileId, fn ($sq) => $sq->where('id', '!=', $excludeProfileId));
            })
            ->with('mitcProfile')
            ->first();

        return $viaUser?->mitcProfile;
    }

    /**
     * Create or update an MITC profile alongside a KYC submission when MITC consent and signature are provided.
     */
    public function createOrUpdateFromKyc(KycProfile $kyc, User $user, Request $request, bool $welcomeEmailPending = false): ?MitcProfile
    {
        $mitcAccepted = $request->boolean('mitc_accepted')
            || $request->boolean('declaration4')
            || $request->boolean('mitc_agreement');

        $signatureFile = $request->file('signature') ?? $request->file('signature_image');

        if (! $mitcAccepted && ! $signatureFile) {
            return null;
        }

        $existingMitc = $user->mitcProfile
            ?? MitcProfile::where('user_id', $user->id)->latest('id')->first();

        if ($existingMitc && in_array($existingMitc->verification_status, ['pending', 'under_review', 'verified', 'approved'], true)) {
            return $existingMitc;
        }

        $signaturePath = $signatureFile instanceof UploadedFile
            ? $signatureFile->store('mitc-docs', 'local')
            : ($existingMitc?->signature_image ?? $kyc->signature_image);

        if (empty($signaturePath)) {
            if ($mitcAccepted) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'signature' => ['Specimen signature is required when accepting the MITC agreement.'],
                ]);
            }

            return null;
        }

        $fullName = $kyc->full_name ?: ($user->name ?: 'Valued Client');
        $email = $kyc->email ?: $user->email;
        $mobile = $kyc->phone ?: $user->phone;
        $combinedAddress = self::formatCombinedAddress($kyc);

        $masterTemplate = Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();
        $agreementText = MitcHelper::replaceVariables($masterTemplate, [
            'name' => $fullName,
            'fatherName' => $kyc->father_name,
            'dob' => $kyc->date_of_birth?->format('Y-m-d') ?? '',
            'pan' => $kyc->pan_number,
            'mobile' => $mobile,
            'email' => $email,
            'address' => $combinedAddress,
            'date' => now()->format('d/m/Y'),
        ]);

        $mitc = $existingMitc ?? new MitcProfile();
        $mitc->uuid = $mitc->uuid ?? (string) Str::uuid();
        $mitc->user_id = $user->id;
        $mitc->full_name = $fullName;
        $mitc->father_name = $kyc->father_name;
        $mitc->date_of_birth = $kyc->date_of_birth;
        $mitc->mobile = $mobile;
        $mitc->email = $email;
        $mitc->pan_number = $kyc->pan_number;
        $mitc->address = $combinedAddress;
        $mitc->signature_image = $signaturePath;
        $mitc->agreement_preview_accepted = true;
        $mitc->privacy_policy_accepted = true;
        $mitc->declaration_accepted_at = now();
        $mitc->verification_status = 'pending';
        $mitc->verified_at = null;
        $mitc->rejection_reason = null;
        $mitc->ip_address = $request->ip();
        $mitc->user_agent = substr((string) $request->userAgent(), 0, 500);
        $mitc->save();

        if ($agreementText) {
            Setting::set('mitc_agreement_user_' . $mitc->id, $agreementText);
        }

        $refId = 'WM-MITC-' . str_pad((string) $mitc->id, 6, '0', STR_PAD_LEFT);

        AdminNotification::create([
            'type' => 'mitc_submission',
            'title' => 'MITC Agreement Submitted with KYC',
            'message' => "{$fullName} submitted MITC agreement alongside KYC.",
            'data' => [
                'mitc_profile_id' => $mitc->id,
                'kyc_profile_id' => $kyc->id,
                'user_id' => $user->id,
                'client_name' => $fullName,
                'email' => $email,
                'phone' => $mobile,
                'pan_number' => $kyc->pan_number,
                'reference_id' => $refId,
            ],
            'link' => "mitc/show/{$mitc->id}",
            'user_id' => $user->id,
            'is_read' => false,
        ]);

        // Generate MITC Agreement PDF and dispatch admin + client emails
        $pdfPath = null;
        $pdfName = null;
        $downloadUrl = null;
        try {
            $pdfInfo = app(MitcAgreementPdfService::class)->generateAndSave($mitc, true);
            $candidatePath = $pdfInfo['storage_path'] ?? null;
            $publicFallback = ! empty($pdfInfo['relative_path']) ? public_path('storage/' . $pdfInfo['relative_path']) : null;
            if ($candidatePath && file_exists($candidatePath)) {
                $pdfPath = $candidatePath;
            } elseif ($publicFallback && file_exists($publicFallback)) {
                $pdfPath = $publicFallback;
            }
            $pdfName = $pdfInfo['file_name'] ?? null;
            $downloadUrl = $pdfInfo['download_url'] ?? null;
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Failed to generate MITC PDF during KYC submission: ' . $e->getMessage());
        }

        // Always prefer the direct signed controller PDF endpoint so it never 404s when storage symlink is missing
        $identifier = $mitc->uuid ?: (function_exists('secure_id') ? secure_id($mitc->id) : null) ?: (string) $mitc->id;
        $expires = now()->addDays(365)->timestamp;
        $signedToken = hash_hmac('sha256', $mitc->id . '|agreement-pdf|' . $expires, config('app.key'));
        $downloadUrl = url("api/admin/mitc-profiles/{$identifier}/agreement-pdf?token={$signedToken}&expires={$expires}&download=1");

        $emailService = app(AuthEmailService::class);
        $emailService->sendMitcAgreementAdminNotification($mitc, $pdfPath, $pdfName, null, $downloadUrl);

        // Pre-Digio client MITC copy disabled: client receives WelcomeClientMail + KycApprovedMail (with Digio-verified PAN & MITC PDF) after Digio completion
        // if (! $welcomeEmailPending) {
        //     $emailService->sendMitcAgreementClientCopy($mitc, $pdfPath, $pdfName, $downloadUrl);
        // }

        return $mitc;
    }

    /**
     * Build a single clean combined address from KYC address fields without duplicating segments.
     */
    public static function formatCombinedAddress(KycProfile $kyc): string
    {
        $base = trim((string) ($kyc->address ?? ''));
        $parts = [];

        if ($base !== '') {
            $parts[] = $base;
        }

        $haystack = strtolower($base);
        foreach ([$kyc->address_line2, $kyc->city, $kyc->state, $kyc->pincode] as $segment) {
            $clean = trim((string) ($segment ?? ''));
            if ($clean === '') {
                continue;
            }
            if ($haystack !== '' && str_contains($haystack, strtolower($clean))) {
                continue;
            }
            $parts[] = $clean;
            $haystack .= ' ' . strtolower($clean);
        }

        return implode(', ', $parts);
    }

    /**
     * Sync MITC particulars, address, and agreement text with the latest verified KYC details.
     */
    public function syncAddressFromKyc(MitcProfile $mitc, KycProfile $kyc): MitcProfile
    {
        $combinedAddress = self::formatCombinedAddress($kyc);

        if (! empty($kyc->full_name)) {
            $mitc->full_name = $kyc->full_name;
        }
        if (! empty($kyc->father_name)) {
            $mitc->father_name = $kyc->father_name;
        }
        if (! empty($kyc->date_of_birth)) {
            $mitc->date_of_birth = $kyc->date_of_birth;
        }
        if (! empty($kyc->pan_number)) {
            $mitc->pan_number = strtoupper(trim((string) $kyc->pan_number));
        }
        if (! empty($kyc->phone)) {
            $mitc->mobile = $kyc->phone;
        }
        if (! empty($kyc->email)) {
            $mitc->email = $kyc->email;
        }
        if ($combinedAddress !== '') {
            $mitc->address = $combinedAddress;
        }

        $mitc->save();

        $masterTemplate = Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();
        $agreementText = MitcHelper::replaceVariables($masterTemplate, [
            'name' => $mitc->full_name,
            'fatherName' => $mitc->father_name,
            'dob' => $mitc->date_of_birth?->format('Y-m-d') ?? '',
            'pan' => $mitc->pan_number,
            'mobile' => $mitc->mobile,
            'email' => $mitc->email,
            'address' => $mitc->address,
            'date' => now()->format('d/m/Y'),
        ]);
        if ($agreementText) {
            Setting::set('mitc_agreement_user_' . $mitc->id, $agreementText);
        }

        return $mitc;
    }

    /**
     * Ensure a single MITC profile record exists for the KYC user (1 KYC + 1 MITC per user).
     */
    public function ensureForUserFromKyc(KycProfile $kyc): MitcProfile
    {
        $existingMitc = MitcProfile::where('user_id', $kyc->user_id)->latest('id')->first();
        if ($existingMitc) {
            return $existingMitc;
        }

        $user = $kyc->user;
        $fullName = $kyc->full_name ?: ($user?->name ?: 'Valued Client');
        $email = $kyc->email ?: $user?->email;
        $mobile = $kyc->phone ?: $user?->phone;
        $combinedAddress = self::formatCombinedAddress($kyc);

        $masterTemplate = Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();
        $agreementText = MitcHelper::replaceVariables($masterTemplate, [
            'name' => $fullName,
            'fatherName' => $kyc->father_name,
            'dob' => $kyc->date_of_birth?->format('Y-m-d') ?? '',
            'pan' => $kyc->pan_number,
            'mobile' => $mobile,
            'email' => $email,
            'address' => $combinedAddress,
            'date' => now()->format('d/m/Y'),
        ]);

        $mitc = new MitcProfile();
        $mitc->uuid = (string) Str::uuid();
        $mitc->user_id = $kyc->user_id;
        $mitc->full_name = $fullName;
        $mitc->father_name = $kyc->father_name;
        $mitc->date_of_birth = $kyc->date_of_birth;
        $mitc->mobile = $mobile;
        $mitc->email = $email;
        $mitc->pan_number = $kyc->pan_number;
        $mitc->address = $combinedAddress;
        $mitc->signature_image = $kyc->signature_image;
        $mitc->agreement_preview_accepted = true;
        $mitc->privacy_policy_accepted = true;
        $mitc->declaration_accepted_at = $kyc->declaration_accepted_at ?? now();
        $mitc->verification_status = 'pending';
        $mitc->ip_address = $kyc->ip_address;
        $mitc->user_agent = $kyc->user_agent;
        $mitc->save();

        if ($agreementText) {
            Setting::set('mitc_agreement_user_' . $mitc->id, $agreementText);
        }

        return $mitc;
    }
}
