<?php

namespace App\Services;

use App\Models\ServiceCategory;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class ServiceCategoryService
{
    public function save(array $data, ?ServiceCategory $category = null): ServiceCategory
    {
        $category ??= new ServiceCategory;
        $oldImage = $category->image;
        $newImage = null;

        if (($data['image'] ?? null) instanceof UploadedFile) {
            $newImage = $data['image']->store('service-categories', 'local');
            $data['image'] = $newImage;
        } elseif ($data['remove_image'] ?? false) {
            $data['image'] = null;
        } else {
            unset($data['image']);
        }
        unset($data['remove_image']);

        try {
            $category->fill($data)->save();
        } catch (\Throwable $exception) {
            if ($newImage) {
                Storage::disk('local')->delete($newImage);
            }
            throw $exception;
        }

        if ($oldImage && $oldImage !== $category->image) {
            Storage::disk('local')->delete($oldImage);
        }

        return $category->refresh()->loadCount('services');
    }
}
