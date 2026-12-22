<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Attachment extends Model
{
    protected $table = 'attachments';

    protected $fillable = [
        'group_id',
        'file_path',
        'file_url',
        'file_name',
        'file_type',
        'file_size',
    ];

    protected $appends = [
        'full_url',
    ];

    public function getFullUrlAttribute(): ?string
    {
        return $this->file_url ? url($this->file_url) : null;
    }

    public function messages(): HasMany
    {
        return $this->hasMany(Message::class, 'group_id', 'group_id');
    }
}
