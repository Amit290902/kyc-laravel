<?php

namespace App\Http\Requests;

use App\Models\Service;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth('admin')->check();
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        if ($this->has('name')) {
            $merge['name'] = trim((string) $this->input('name'));
        }
        if ($this->has('slug')) {
            $val = trim((string) $this->input('slug'));
            $merge['slug'] = $val !== '' ? Str::slug($val) : null;
        } elseif ($this->filled('name')) {
            $merge['slug'] = Str::slug($this->input('name'));
        }
        if ($this->has('category_id')) {
            $val = $this->input('category_id');
            $merge['category_id'] = ($val === '' || $val === 'null' || $val === null) ? null : (int) $val;
        }
        if ($this->has('features') && is_string($this->input('features'))) {
            $decoded = json_decode($this->input('features'), true);
            $merge['features'] = is_array($decoded) ? $decoded : array_filter(array_map('trim', explode("\n", $this->input('features'))));
        }
        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        $routeParam = $this->route('service');
        $serviceId = null;
        if ($routeParam instanceof Service) {
            $serviceId = $routeParam->id;
        } elseif (is_string($routeParam) || is_numeric($routeParam)) {
            $serviceId = Service::where('uuid', $routeParam)->orWhere('id', $routeParam)->value('id');
        }

        return [
            'category_id' => ['nullable', 'integer', 'exists:service_categories,id'],
            'name' => ['required', 'string', 'max:150'],
            'slug' => [
                'required',
                'string',
                'max:170',
                Rule::unique('services', 'slug')->ignore($serviceId),
            ],
            'short_description' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,svg', 'max:2048'],
            'remove_image' => ['sometimes', 'boolean'],
            'icon' => ['nullable', 'string', 'max:80'],
            'features' => ['nullable', 'array'],
            'features.*' => ['nullable', 'string', 'max:255'],
            'price' => ['nullable', 'numeric', 'min:0'],
            'duration' => ['nullable', 'string', 'max:60'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
