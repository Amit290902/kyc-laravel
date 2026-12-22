<?php

namespace App\Models;

use App\Models\Concerns\HasUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class MitcProfile extends Model
{
    use HasFactory, HasUuid, SoftDeletes;

    protected $table = 'mitc_profiles';

    protected $fillable = [
        'user_id',
        'full_name',
        'father_name',
        'date_of_birth',
        'mobile',
        'email',
        'pan_number',
        'address',
        'signature_image',
        'agreement_document',
        'agreement',
        'agreement_preview_accepted',
        'privacy_policy_accepted',
        'declaration_accepted_at',
        'verification_status',
        'verified_at',
        'rejection_reason',
        'admin_remarks',
        'ip_address',
        'user_agent',
    ];

    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'verified_at' => 'datetime',
            'declaration_accepted_at' => 'datetime',
            'agreement_preview_accepted' => 'boolean',
            'privacy_policy_accepted' => 'boolean',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
