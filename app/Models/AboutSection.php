<?php

namespace App\Models;

use App\Models\Concerns\HasUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class AboutSection extends Model
{
    use HasFactory, HasUuid, SoftDeletes;

    protected $table = 'about_sections';

    protected $fillable = [
        'title',
        'slug',
        'content',
        'image',
        'section_type',
        'sort_order',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::saving(function (self $model) {
            if (empty($model->slug) && ! empty($model->title)) {
                $base = Str::slug($model->title);
                $slug = $base;
                $counter = 1;
                while (static::withTrashed()->where('slug', $slug)->where('id', '!=', $model->id ?? 0)->exists()) {
                    $slug = "{$base}-{$counter}";
                    $counter++;
                }
                $model->slug = $slug;
            }
        });
    }
}
