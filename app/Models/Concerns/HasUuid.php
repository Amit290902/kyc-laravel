<?php

namespace App\Models\Concerns;

use Illuminate\Support\Str;

trait HasUuid
{
    public function initializeHasUuid(): void
    {
        $this->append('secure_id');
    }

    protected static function bootHasUuid(): void
    {
        static::creating(function ($model) {
            $model->uuid ??= (string) Str::uuid();
        });
    }

    public function getSecureIdAttribute(): string
    {
        return isset($this->attributes['id']) ? \App\Support\SecureId::encode((int) $this->attributes['id']) : '';
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public function getRouteKey(): mixed
    {
        return $this->secure_id ?: ($this->uuid ?? $this->getKey());
    }

    public function resolveRouteBinding($value, $field = null)
    {
        if ($field) {
            if ($field === 'id' && !is_numeric($value)) {
                $decoded = \App\Support\SecureId::decode($value);
                if ($decoded) {
                    return $this->where('id', $decoded)->first();
                }
            }
            return $this->where($field, $value)->first();
        }

        if (is_numeric($value)) {
            return $this->where('id', (int) $value)->first()
                ?? $this->where('uuid', $value)->first();
        }

        if (is_string($value) && strlen($value) === 10) {
            $decoded = \App\Support\SecureId::decode($value);
            if ($decoded) {
                $found = $this->where('id', $decoded)->first();
                if ($found) {
                    return $found;
                }
            }
        }

        return $this->where('uuid', $value)->first()
            ?? ($this->getConnection()->getSchemaBuilder()->hasColumn($this->getTable(), 'slug') ? $this->where('slug', $value)->first() : null);
    }
}

