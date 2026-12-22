<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class MitcProfileResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $v = '?v=' . ($this->updated_at ? $this->updated_at->timestamp : time());
        $directAgreementUrl = $this->agreement_document ? (url(Storage::disk('public')->url($this->agreement_document)) . $v) : null;

        return [
            'id' => $this->id,
            'secure_id' => secure_id($this->id),
            'uuid' => $this->uuid,
            'user_id' => $this->user_id,
            'full_name' => $this->full_name ?? $this->user?->name,
            'email' => $this->email ?? $this->user?->email,
            'phone' => $this->mobile ?? $this->user?->phone,
            'mobile' => $this->mobile ?? $this->user?->phone,
            'father_name' => $this->father_name,
            'date_of_birth' => $this->date_of_birth?->format('Y-m-d'),
            'pan_number' => $this->pan_number,
            'address' => $this->address,
            'signature_image' => $this->signature_image,
            'agreement_document' => $this->agreement_document,
            'agreement' => $this->agreement,
            'has_signature' => !empty($this->signature_image),
            'has_agreement' => true,
            'signature_url' => $this->signature_image ? $this->signedDocUrl('signature') : null,
            'agreement_url' => $this->signedDocUrl('agreement-pdf'),
            'agreement_pdf_url' => $this->signedDocUrl('agreement-pdf'),
            'download_url' => $this->signedDocUrl('agreement-pdf'),
            'file_url' => $this->signedDocUrl('agreement-pdf'),
            'agreement_preview_accepted' => (bool) $this->agreement_preview_accepted,
            'privacy_policy_accepted' => (bool) $this->privacy_policy_accepted,
            'declaration_accepted_at' => $this->declaration_accepted_at?->toIso8601String(),
            'verification_status' => $this->verification_status,
            'verified_at' => $this->verified_at?->toIso8601String(),
            'rejection_reason' => $this->rejection_reason,
            'admin_remarks' => $this->admin_remarks,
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
        $identifier = $this->uuid ?: secure_id($this->id) ?: (string) $this->id;
        $expires = now()->addMinutes(120)->timestamp;
        $token = hash_hmac('sha256', $this->id . '|' . $type . '|' . $expires, config('app.key'));

        if ($type === 'agreement-pdf') {
            return "/api/admin/mitc-profiles/{$identifier}/agreement-pdf?token={$token}&expires={$expires}";
        }

        return "/api/admin/mitc-profiles/{$identifier}/document/{$type}?token={$token}&expires={$expires}";
    }
}
