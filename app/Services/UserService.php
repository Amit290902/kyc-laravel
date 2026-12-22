<?php

namespace App\Services;

use App\Models\KycProfile;
use App\Models\MitcProfile;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class UserService
{
    public function save(array $data, ?User $user = null): User
    {
        return DB::transaction(function () use ($data, $user) {
            $user ??= new User;
            $oldImage = $user->profile_image;
            $newImage = null;

            // Handle password
            if (! empty($data['password'])) {
                $userData['password'] = $data['password'];
            } elseif (! $user->exists) {
                // If creating without password, generate random 8-digit password
                $userData['password'] = (string) random_int(10000000, 99999999);
            }

            // User basic fields
            $userData['name'] = $data['name'];
            $userData['email'] = $data['email'];
            $userData['phone'] = $data['phone'] ?? null;
            $userData['status'] = $data['status'] ?? 'active';
            if (isset($data['sos']) && trim((string) $data['sos']) !== '') {
                $userData['sos'] = trim((string) $data['sos']);
            }

            // Profile image
            if (($data['profile_image'] ?? null) instanceof UploadedFile) {
                $newImage = $data['profile_image']->store('profiles', 'local');
                $userData['profile_image'] = $newImage;
            } elseif ($data['remove_image'] ?? false) {
                $userData['profile_image'] = null;
            }

            try {
                $user->fill($userData)->save();
            } catch (\Throwable $exception) {
                if ($newImage) {
                    Storage::disk('local')->delete($newImage);
                }
                throw $exception;
            }

            if ($oldImage && $oldImage !== $user->profile_image) {
                Storage::disk('local')->delete($oldImage);
            }

            // Handle KYC Profile creation / update if any KYC fields provided
            $hasKycInput = isset($data['pan_number']) || isset($data['aadhaar_number']) ||
                isset($data['date_of_birth']) || isset($data['address']) ||
                isset($data['father_name']) || isset($data['verification_status']) ||
                isset($data['pan_doc']) || isset($data['aadhaar_front']);

            if ($hasKycInput) {
                $kyc = $user->kycProfile ?? new KycProfile(['user_id' => $user->id]);

                $rawAadhaar = preg_replace('/\D/', '', $data['aadhaar_number'] ?? '');
                $aadhaarLastFour = !empty($rawAadhaar) ? substr($rawAadhaar, -4) : ($kyc->aadhaar_last_four ?? null);
                $panClean = !empty($data['pan_number']) ? strtoupper(trim($data['pan_number'])) : ($kyc->pan_number ?? null);

                $kycData = [
                    'pan_number' => $panClean,
                    'aadhaar_last_four' => $aadhaarLastFour,
                    'aadhaar_number' => $rawAadhaar ? substr($rawAadhaar, 0, 12) : ($kyc->aadhaar_number ?? null),
                    'date_of_birth' => $data['date_of_birth'] ?? $kyc->date_of_birth,
                    'gender' => $data['gender'] ?? $kyc->gender,
                    'marital_status' => $data['marital_status'] ?? $kyc->marital_status,
                    'father_name' => $data['father_name'] ?? $kyc->father_name,
                    'mother_name' => $data['mother_name'] ?? $kyc->mother_name,
                    'address' => $data['address'] ?? $kyc->address,
                    'address_line2' => $data['address_line2'] ?? $kyc->address_line2,
                    'city' => $data['city'] ?? $kyc->city,
                    'state' => $data['state'] ?? $kyc->state,
                    'pincode' => $data['pincode'] ?? $kyc->pincode,
                    'country' => $data['country'] ?? ($kyc->country ?: 'India'),
                    'occupation' => $data['occupation'] ?? $kyc->occupation,
                    'income_range' => $data['income_range'] ?? $kyc->income_range,
                    'experience' => $data['experience'] ?? $kyc->experience,
                    'is_pep' => isset($data['is_pep']) ? (bool) $data['is_pep'] : $kyc->is_pep,
                    'verification_status' => $data['verification_status'] ?? ($kyc->verification_status ?: 'pending'),
                    'rejection_reason' => $data['rejection_reason'] ?? $kyc->rejection_reason,
                    'admin_remarks' => $data['admin_remarks'] ?? $kyc->admin_remarks,
                ];

                if (($data['verification_status'] ?? null) === 'verified' && ! $kyc->verified_at) {
                    $kycData['verified_at'] = now();
                }

                // Document uploads
                if (($data['pan_doc'] ?? null) instanceof UploadedFile) {
                    $kycData['pan_document'] = $data['pan_doc']->store('kyc-docs', 'local');
                }
                if (($data['aadhaar_front'] ?? null) instanceof UploadedFile) {
                    $kycData['aadhaar_front_image'] = $data['aadhaar_front']->store('kyc-docs', 'local');
                }
                if (($data['aadhaar_back'] ?? null) instanceof UploadedFile) {
                    $kycData['aadhaar_back_image'] = $data['aadhaar_back']->store('kyc-docs', 'local');
                }

                $kyc->fill($kycData)->save();
            }

            return $user->refresh()->load('kycProfile');
        });
    }

    /**
     * Permanently force-delete a client and every related record & file across all tables.
     */
    public function forceDeleteClient(User $user): void
    {
        $userId = $user->id;
        $userEmail = $user->email;
        $rememberToken = $user->remember_token;

        // Collect all stored file paths before deleting database rows
        $filesToDelete = [];
        if (! empty($user->profile_image)) {
            $filesToDelete[] = $user->profile_image;
        }

        $kycFileColumns = [
            'pan_document',
            'pan_back_image',
            'aadhaar_front_image',
            'aadhaar_back_image',
            'signature_image',
            'aadhaar_photo_path',
            'digio_aadhaar_xml_path',
            'digio_video_media_path',
            'signed_kyc_pdf_path',
        ];

        $kycIds = [];
        if (Schema::hasTable('kyc_profiles')) {
            $kycs = KycProfile::where('user_id', $userId)->get();
            foreach ($kycs as $kyc) {
                $kycIds[] = $kyc->id;
                foreach ($kycFileColumns as $col) {
                    if (! empty($kyc->{$col})) {
                        $filesToDelete[] = $kyc->{$col};
                    }
                }
            }
        }

        if (Schema::hasTable('mitc_profiles')) {
            $mitcs = MitcProfile::withTrashed()->where('user_id', $userId)->get();
            foreach ($mitcs as $mitc) {
                if (! empty($mitc->signature_image)) {
                    $filesToDelete[] = $mitc->signature_image;
                }
            }
        }

        if (Schema::hasTable('invoices')) {
            $invoiceFiles = DB::table('invoices')
                ->where('user_id', $userId)
                ->whereNotNull('pdf_file_path')
                ->pluck('pdf_file_path')
                ->all();
            foreach ($invoiceFiles as $path) {
                if (! empty($path)) {
                    $filesToDelete[] = $path;
                }
            }
        }

        $userServiceIds = Schema::hasTable('user_services')
            ? DB::table('user_services')->where('user_id', $userId)->pluck('id')->all()
            : [];

        DB::transaction(function () use ($user, $userId, $userEmail, $kycIds, $userServiceIds) {
            if (Schema::hasTable('service_expiry_alert_logs')) {
                DB::table('service_expiry_alert_logs')
                    ->where('user_id', $userId)
                    ->when(! empty($userServiceIds), fn ($q) => $q->orWhereIn('user_service_id', $userServiceIds))
                    ->delete();
            }

            if (Schema::hasTable('user_services')) {
                DB::table('user_services')->where('user_id', $userId)->delete();
            }

            if (Schema::hasTable('client_services')) {
                DB::table('client_services')->where('user_id', $userId)->delete();
            }

            if (Schema::hasTable('invoices')) {
                DB::table('invoices')->where('user_id', $userId)->delete();
            }

            if (Schema::hasTable('admin_notifications')) {
                DB::table('admin_notifications')
                    ->where('user_id', $userId)
                    ->when(! empty($kycIds), fn ($q) => $q->orWhereIn('kyc_profile_id', $kycIds))
                    ->delete();
            }

            if (Schema::hasTable('kyc_profiles')) {
                DB::table('kyc_profiles')->where('user_id', $userId)->delete();
            }

            if (Schema::hasTable('mitc_profiles')) {
                MitcProfile::withTrashed()->where('user_id', $userId)->forceDelete();
            }

            if (Schema::hasTable('messages')) {
                DB::table('messages')->where('recipient_user_id', $userId)->delete();
            }

            if (Schema::hasTable('client_notifications')) {
                DB::table('client_notifications')->where('user_id', $userId)->delete();
            }

            if (Schema::hasTable('device_notifications')) {
                DB::table('device_notifications')->where('user_id', $userId)->delete();
            }

            if (Schema::hasTable('device_notification_tokens')) {
                DB::table('device_notification_tokens')->where('user_id', $userId)->delete();
            }

            if (Schema::hasTable('mail_send_checker')) {
                DB::table('mail_send_checker')->where('user_id', $userId)->delete();
            }

            if (Schema::hasTable('notifications')) {
                DB::table('notifications')
                    ->where('notifiable_type', User::class)
                    ->where('notifiable_id', $userId)
                    ->delete();
            }

            if (Schema::hasTable('sessions')) {
                DB::table('sessions')->where('user_id', $userId)->delete();
            }

            if (! empty($userEmail) && Schema::hasTable('password_reset_tokens')) {
                DB::table('password_reset_tokens')->where('email', $userEmail)->delete();
            }

            $user->forceDelete();
        });

        // Clean up stored files after transaction commits
        foreach (array_unique(array_filter($filesToDelete)) as $path) {
            foreach (['local', 'public'] as $disk) {
                try {
                    if (Storage::disk($disk)->exists($path)) {
                        Storage::disk($disk)->delete($path);
                    }
                } catch (\Throwable) {
                    // Ignore storage cleanup errors
                }
            }
        }

        // Clear cached client & impersonation tokens
        if (! empty($rememberToken)) {
            Cache::forget('client_token_' . $rememberToken);
            Cache::forget('impersonated_client_token_' . $rememberToken);
        }
    }
}
