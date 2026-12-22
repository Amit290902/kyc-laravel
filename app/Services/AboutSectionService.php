<?php

namespace App\Services;

use App\Models\AboutSection;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class AboutSectionService
{
    public function save(array $data, ?AboutSection $aboutSection = null): AboutSection
    {
        $aboutSection ??= new AboutSection;
        $oldImage = $aboutSection->image;
        $newImage = null;

        if (! empty($data['title']) && empty($data['slug'])) {
            $base = Str::slug($data['title']);
            $slug = $base;
            $counter = 1;
            while (AboutSection::withTrashed()->where('slug', $slug)->where('id', '!=', $aboutSection->id ?? 0)->exists()) {
                $slug = "{$base}-{$counter}";
                $counter++;
            }
            $data['slug'] = $slug;
        }

        if (($data['image'] ?? null) instanceof UploadedFile) {
            $newImage = $data['image']->store('about_sections', 'local');
            $data['image'] = $newImage;
        } elseif ($data['remove_image'] ?? false) {
            $data['image'] = null;
        } else {
            unset($data['image']);
        }
        unset($data['remove_image']);

        try {
            $aboutSection->fill($data)->save();
        } catch (\Throwable $exception) {
            if ($newImage) {
                Storage::disk('local')->delete($newImage);
            }
            throw $exception;
        }

        if ($oldImage && $oldImage !== $aboutSection->image) {
            Storage::disk('local')->delete($oldImage);
        }

        return $aboutSection->refresh();
    }
}
