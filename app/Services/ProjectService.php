<?php

namespace App\Services;

use App\Models\Project;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProjectService
{
    public function save(array $data, ?Project $project = null): Project
    {
        $project ??= new Project;
        $oldThumbnail = $project->thumbnail;
        $newThumbnail = null;

        if (! empty($data['title']) && empty($data['slug'])) {
            $base = Str::slug($data['title']);
            $slug = $base;
            $counter = 1;
            while (Project::withTrashed()->where('slug', $slug)->where('id', '!=', $project->id ?? 0)->exists()) {
                $slug = "{$base}-{$counter}";
                $counter++;
            }
            $data['slug'] = $slug;
        }

        if (($data['thumbnail'] ?? null) instanceof UploadedFile) {
            $newThumbnail = $data['thumbnail']->store('projects', 'local');
            $data['thumbnail'] = $newThumbnail;
        } elseif ($data['remove_thumbnail'] ?? false) {
            $data['thumbnail'] = null;
        } else {
            unset($data['thumbnail']);
        }
        unset($data['remove_thumbnail']);

        try {
            $project->fill($data)->save();
        } catch (\Throwable $exception) {
            if ($newThumbnail) {
                Storage::disk('local')->delete($newThumbnail);
            }
            throw $exception;
        }

        if ($oldThumbnail && $oldThumbnail !== $project->thumbnail) {
            Storage::disk('local')->delete($oldThumbnail);
        }

        return $project->refresh();
    }
}
