<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'secure_id' => secure_id($this->id),
            'uuid' => $this->uuid,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'password' => $this->password,
            'status' => $this->status,
            'sos' => $this->sos ?? $this->getSos(),
            'profile_image' => $this->profile_image ? '/api/admin/users/'.$this->uuid.'/image' : null,
            'has_kyc' => $this->relationLoaded('kycProfile') ? ($this->kycProfile !== null) : ($this->kycProfile()->exists()),
            'kyc_status' => $this->kycProfile?->verification_status,
            'kyc' => $this->whenLoaded('kycProfile', fn () => $this->kycProfile ? new KycProfileResource($this->kycProfile) : null),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
