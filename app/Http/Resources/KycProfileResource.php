<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class KycProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'secure_id' => secure_id($this->id),
            'uuid' => $this->uuid,
            'user_id' => $this->user_id,
            'full_name' => $this->full_name ?? $this->user?->name,
            'email' => $this->email ?? $this->user?->email,
            'phone' => $this->phone ?? $this->user?->phone,
            'pan_number' => $this->pan_number,
            'aadhaar_last_four' => $this->aadhaar_last_four,
            'aadhaar_number' => $this->aadhaar_number ?? $this->aadhaar_last_four,
            'date_of_birth' => $this->date_of_birth?->format('Y-m-d'),
            'gender' => $this->gender,
            'marital_status' => $this->marital_status,
            'father_name' => $this->father_name,
            'mother_name' => $this->mother_name,
            'address' => $this->address,
            'address_line2' => $this->address_line2,
            'city' => $this->city,
            'state' => $this->state,
            'pincode' => $this->pincode,
            'country' => $this->country,
            'occupation' => $this->occupation,
            'income_range' => $this->income_range,
            'experience' => $this->experience,
            'is_pep' => (bool) $this->is_pep,
            'verification_status' => $this->verification_status,
            'progress_step' => (int) ($this->progress_step ?? 1),
            'is_completed' => (bool) $this->is_completed,
            'kra_email' => $this->kra_email,
            'is_kvl_verified' => (bool) $this->is_kvl_verified,
            'is_video_verified' => (bool) $this->is_video_verified,
            'digio_request_id' => $this->digio_request_id,
            'digio_status' => $this->digio_status,
            'digio_verified_at' => $this->digio_verified_at?->toIso8601String(),
            'digio_video_status' => $this->digio_video_status,
            'digio_video_verified_at' => $this->digio_video_verified_at?->toIso8601String(),
            'verified_at' => $this->verified_at?->toIso8601String(),
            'rejection_reason' => $this->rejection_reason,
            'admin_remarks' => $this->admin_remarks,
            'has_pan_document' => !empty($this->pan_document),
            'has_pan_back' => !empty($this->pan_back_image),
            'has_aadhaar_front' => !empty($this->aadhaar_front_image),
            'has_aadhaar_back' => !empty($this->aadhaar_back_image),
            'has_signature' => !empty($this->signature_image),
            'has_aadhaar_photo' => !empty($this->aadhaar_photo_path),
            'has_video' => !empty($this->video_verification_path) || !empty($this->digio_video_media_path),
            'pan_document_url' => $this->pan_document ? $this->signedDocUrl('pan') : null,
            'pan_back_url' => $this->pan_back_image ? $this->signedDocUrl('pan-back') : null,
            'aadhaar_front_url' => $this->aadhaar_front_image ? $this->signedDocUrl('aadhaar-front') : null,
            'aadhaar_back_url' => $this->aadhaar_back_image ? $this->signedDocUrl('aadhaar-back') : null,
            'signature_url' => $this->signature_image ? $this->signedDocUrl('signature') : null,
            'aadhaar_photo_url' => $this->aadhaar_photo_path ? $this->signedDocUrl('aadhaar-photo') : null,
            'video_url' => (!empty($this->video_verification_path) || !empty($this->digio_video_media_path)) ? $this->signedDocUrl('video') : null,
            'declaration_accepted' => (bool) $this->declaration_accepted,
            'declaration_accepted_at' => $this->declaration_accepted_at?->toIso8601String(),
            'ip_address' => $this->ip_address,
            'user_agent' => $this->user_agent,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'user' => $this->when($this->relationLoaded('user') && $this->user, function () {
                return [
                    'id' => $this->user->id,
                    'uuid' => $this->user->uuid,
                    'name' => $this->user->name,
                    'email' => $this->user->email,
                    'phone' => $this->user->phone,
                    'status' => $this->user->status,
                ];
            }),
        ];
    }

    protected function signedDocUrl(string $type): string
    {
        $expires = now()->addMinutes(60)->timestamp;
        $token = hash_hmac('sha256', $this->id . '|' . $type . '|' . $expires, config('app.key'));

        return "/api/admin/kyc-profiles/{$this->uuid}/document/{$type}?token={$token}&expires={$expires}";
    }
}
