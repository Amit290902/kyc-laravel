<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'secure_id' => secure_id($this->id),
            'uuid' => $this->uuid,
            'title' => $this->title,
            'slug' => $this->slug,
            'short_description' => $this->short_description,
            'description' => $this->description,
            'client_name' => $this->client_name,
            'category' => $this->category,
            'thumbnail' => $this->thumbnail ? '/api/admin/projects/'.$this->uuid.'/image' : null,
            'project_url' => $this->project_url,
            'completion_date' => $this->completion_date?->format('Y-m-d'),
            'status' => $this->status,
            'sort_order' => (int) $this->sort_order,
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
            'deleted_at' => $this->deleted_at?->toIso8601String(),
        ];
    }
}
