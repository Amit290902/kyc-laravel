<?php

namespace App\Models;

use App\Models\Concerns\HasUuid;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Project extends Model
{
    use HasFactory, HasUuid, SoftDeletes;

    protected $table = 'projects';

    protected $fillable = [
        'title',
        'slug',
        'short_description',
        'description',
        'client_name',
        'category',
        'thumbnail',
        'project_url',
        'completion_date',
        'status',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'completion_date' => 'date',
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
