<?php

namespace App\Services;

use App\Models\Service;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class ServiceService
{
    public function save(array $data, ?Service $service = null): Service
    {
        $service ??= new Service;
        $oldImage = $service->image;
        $newImage = null;

        if (($data['image'] ?? null) instanceof UploadedFile) {
            $newImage = $data['image']->store('services', 'local');
            $data['image'] = $newImage;
        } elseif ($data['remove_image'] ?? false) {
            $data['image'] = null;
        } else {
            unset($data['image']);
        }
        unset($data['remove_image']);

        try {
            $service->fill($data)->save();
        } catch (\Throwable $exception) {
            if ($newImage) {
                Storage::disk('local')->delete($newImage);
            }
            throw $exception;
        }

        if ($oldImage && $oldImage !== $service->image) {
            Storage::disk('local')->delete($oldImage);
        }

        return $service->refresh()->load('category');
    }
}
