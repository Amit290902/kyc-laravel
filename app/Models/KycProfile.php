<?php

namespace App\Models;

use App\Models\Concerns\HasUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class KycProfile extends Model
{
    use HasFactory, HasUuid;

    protected $table = 'kyc_profiles';

    protected $fillable = [
        'user_id',
        'full_name',
        'email',
        'phone',
        'pan_number',
        'aadhaar_last_four',
        'aadhaar_number',
        'date_of_birth',
        'gender',
        'marital_status',
        'father_name',
        'mother_name',
        'address',
        'address_line2',
        'city',
        'state',
        'pincode',
        'country',
        'occupation',
        'income_range',
        'experience',
        'is_pep',
        'pan_document',
        'pan_back_image',
        'aadhaar_front_image',
        'aadhaar_back_image',
        'signature_image',
        'aadhaar_photo_path',
        'digio_aadhaar_xml_path',
        'declaration_accepted',
        'declaration_accepted_at',
        'ip_address',
        'user_agent',
        'verification_status',
        'progress_step',
        'is_completed',
        'kra_email',
        'is_kvl_verified',
        'is_video_verified',
        'video_verification_path',
        'kra_payload',
        'digio_request_id',
        'digio_customer_identifier',
        'digio_access_token',
        'digio_workflow_url',
        'digio_status',
        'digio_verified_at',
        'digio_payload',
        'digio_video_request_id',
        'digio_video_status',
        'digio_video_url',
        'digio_video_verified_at',
        'digio_video_media_path',
        'digio_esign_doc_id',
        'digio_esign_access_token',
        'digio_esign_status',
        'digio_esign_url',
        'digio_esign_signed_at',
        'signed_kyc_pdf_path',
        'completion_emails_sent_at',
        'verified_at',
        'rejection_reason',
        'admin_remarks',
    ];

    protected $casts = [
        'date_of_birth' => 'date:Y-m-d',
        'verified_at' => 'datetime',
        'digio_verified_at' => 'datetime',
        'digio_video_verified_at' => 'datetime',
        'digio_esign_signed_at' => 'datetime',
        'completion_emails_sent_at' => 'datetime',
        'digio_payload' => 'array',
        'declaration_accepted_at' => 'datetime',
        'is_pep' => 'boolean',
        'declaration_accepted' => 'boolean',
        'progress_step' => 'integer',
        'is_completed' => 'boolean',
        'is_kvl_verified' => 'boolean',
        'is_video_verified' => 'boolean',
        'kra_payload' => 'array',
    ];

    protected $appends = [
        'pan_document_url',
        'pan_back_url',
        'pan_back_image_url',
        'aadhaar_front_url',
        'aadhaar_front_image_url',
        'aadhaar_back_url',
        'aadhaar_back_image_url',
        'signature_url',
        'signature_image_url',
        'has_pan_document',
        'has_pan_back',
        'has_aadhaar_front',
        'has_aadhaar_back',
        'has_signature',
    ];

    public function getHasPanDocumentAttribute(): bool
    {
        return ! empty($this->pan_document);
    }

    public function getHasPanBackAttribute(): bool
    {
        return ! empty($this->pan_back_image);
    }

    public function getHasAadhaarFrontAttribute(): bool
    {
        return ! empty($this->aadhaar_front_image);
    }

    public function getHasAadhaarBackAttribute(): bool
    {
        return ! empty($this->aadhaar_back_image);
    }

    public function getHasSignatureAttribute(): bool
    {
        return ! empty($this->signature_image);
    }

    public function getSignatureUrlAttribute(): ?string
    {
        return $this->signature_image ? url('api/client/kyc/document/signature') : null;
    }

    public function getSignatureImageUrlAttribute(): ?string
    {
        return $this->getSignatureUrlAttribute();
    }

    public function getPanDocumentUrlAttribute(): ?string
    {
        return $this->pan_document ? url('api/client/kyc/document/pan') : null;
    }

    public function getPanBackUrlAttribute(): ?string
    {
        return $this->pan_back_image ? url('api/client/kyc/document/pan-back') : null;
    }

    public function getPanBackImageUrlAttribute(): ?string
    {
        return $this->getPanBackUrlAttribute();
    }

    public function getAadhaarFrontUrlAttribute(): ?string
    {
        return $this->aadhaar_front_image ? url('api/client/kyc/document/aadhaar-front') : null;
    }

    public function getAadhaarFrontImageUrlAttribute(): ?string
    {
        return $this->getAadhaarFrontUrlAttribute();
    }

    public function getAadhaarBackUrlAttribute(): ?string
    {
        return $this->aadhaar_back_image ? url('api/client/kyc/document/aadhaar-back') : null;
    }

    public function getAadhaarBackImageUrlAttribute(): ?string
    {
        return $this->getAadhaarBackUrlAttribute();
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
