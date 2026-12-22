<?php

namespace App\Services;

use App\Models\Location;
use Illuminate\Support\Str;

class LocationService
{
    public function save(array $data, ?Location $location = null): Location
    {
        $location ??= new Location;

        if (! empty($data['name']) && empty($data['slug'])) {
            $base = Str::slug($data['name']);
            $slug = $base;
            $counter = 1;
            while (Location::withTrashed()->where('slug', $slug)->where('id', '!=', $location->id ?? 0)->exists()) {
                $slug = "{$base}-{$counter}";
                $counter++;
            }
            $data['slug'] = $slug;
        }

        $location->fill($data)->save();

        return $location->refresh();
    }
}
