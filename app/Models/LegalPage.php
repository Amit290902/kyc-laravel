<?php

namespace App\Models;

use App\Models\Concerns\HasUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LegalPage extends Model
{
    use HasFactory, HasUuid;

    protected $table = 'legal_pages';

    protected $fillable = [
        'page_type',
        'title',
        'slug',
        'content',
        'version',
        'effective_date',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'effective_date' => 'date',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (self $model) {
            if (empty($model->slug)) {
                $model->slug = \Illuminate\Support\Str::slug($model->title);
            }
        });
    }

    public function scopeActive(\Illuminate\Database\Eloquent\Builder $query): \Illuminate\Database\Eloquent\Builder
    {
        return $query->whereIn('status', ['active', 'published']);
    }
}
