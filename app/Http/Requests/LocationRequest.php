<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class LocationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth('admin')->check();
    }

    protected function prepareForValidation(): void
    {
        $merge = [];

        foreach (['name', 'slug', 'address', 'city', 'state', 'country', 'pincode', 'phone', 'map_url'] as $field) {
            if ($this->has($field)) {
                $val = trim((string) $this->input($field));
                $merge[$field] = $val === '' ? null : $val;
            }
        }

        if ($this->has('email')) {
            $email = trim((string) $this->input('email'));
            $merge['email'] = $email === '' ? null : strtolower($email);
        }

        foreach (['latitude', 'longitude'] as $coord) {
            if ($this->has($coord)) {
                $val = $this->input($coord);
                $merge[$coord] = ($val === '' || $val === null) ? null : (float) $val;
            }
        }

        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        $locationId = $this->route('location');

        return [
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('locations', 'slug')->ignore($locationId)],
            'address' => ['nullable', 'string', 'max:1000'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'string', 'max:20'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'phone' => ['nullable', 'string', 'max:25', 'regex:/^\+?[0-9 ()-]{7,25}$/'],
            'email' => ['nullable', 'email', 'max:255'],
            'map_url' => ['nullable', 'string', 'max:1000'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ];
    }
}
