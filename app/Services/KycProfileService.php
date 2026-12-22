<?php

namespace App\Services;

use App\Models\KycProfile;

class KycProfileService
{
    public function save(array $data, ?KycProfile $profile = null): KycProfile
    {
        $profile ??= new KycProfile;

        // Auto-manage verified_at and rejection_reason based on verification_status
        $status = $data['verification_status'] ?? $profile->verification_status;
        if ($status === 'verified') {
            $data['verified_at'] = $data['verified_at'] ?? $profile->verified_at ?? now();
            $data['rejection_reason'] = null;
        } elseif ($status === 'rejected') {
            $data['verified_at'] = null;
        } else { // pending
            $data['verified_at'] = null;
            $data['rejection_reason'] = null;
        }

        $profile->fill($data);

        if ($profile->user_id && (empty($profile->email) || empty($profile->phone) || empty($profile->full_name))) {
            $u = $profile->user ?? \App\Models\User::find($profile->user_id);
            if ($u) {
                if (empty($profile->email) && $u->email) {
                    $profile->email = strtolower(trim($u->email));
                }
                if (empty($profile->phone) && $u->phone) {
                    $profile->phone = trim($u->phone);
                }
                if (empty($profile->full_name) && $u->name) {
                    $profile->full_name = trim($u->name);
                }
            }
        }

        $profile->save();

        return $profile->load('user');
    }

    /**
     * Find existing pending/under_review or verified/approved KYC profile by email or phone.
     */
    public static function findExistingActiveKyc(?string $email, ?string $phone, ?int $excludeProfileId = null, ?int $excludeUserId = null): ?KycProfile
    {
        $email = !empty($email) ? strtolower(trim($email)) : null;
        $phone = !empty($phone) ? trim($phone) : null;
        $rawPhone = !empty($phone) ? preg_replace('/\D/', '', $phone) : null;
        $last10 = !empty($rawPhone) && strlen($rawPhone) >= 10 ? substr($rawPhone, -10) : $rawPhone;

        if (empty($email) && empty($phone) && empty($last10)) {
            return null;
        }

        // 1. Check directly in kyc_profiles
        $direct = KycProfile::query()
            ->where(function ($q) use ($email, $phone, $last10) {
                $hasClause = false;
                if (!empty($email)) {
                    $q->where('email', $email);
                    $hasClause = true;
                }
                if (!empty($phone)) {
                    if ($hasClause) {
                        $q->orWhere('phone', $phone);
                    } else {
                        $q->where('phone', $phone);
                        $hasClause = true;
                    }
                    if (!empty($last10)) {
                        $q->orWhere('phone', 'like', "%{$last10}");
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
            ->where(function ($q) use ($email, $phone, $last10) {
                $hasClause = false;
                if (!empty($email)) {
                    $q->where('email', $email);
                    $hasClause = true;
                }
                if (!empty($phone)) {
                    if ($hasClause) {
                        $q->orWhere('phone', $phone);
                    } else {
                        $q->where('phone', $phone);
                        $hasClause = true;
                    }
                    if (!empty($last10)) {
                        $q->orWhere('phone', 'like', "%{$last10}");
                    }
                }
            })
            ->when($excludeUserId, fn ($q) => $q->where('id', '!=', $excludeUserId))
            ->whereHas('kycProfile', function ($q) use ($excludeProfileId) {
                $q->whereIn('verification_status', ['pending', 'under_review', 'verified', 'approved'])
                  ->when($excludeProfileId, fn ($sq) => $sq->where('id', '!=', $excludeProfileId));
            })
            ->with('kycProfile')
            ->first();

        return $viaUser?->kycProfile;
    }
}
