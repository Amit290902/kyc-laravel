<?php

namespace App\Http\Requests;

use App\Models\ServiceCategory;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ServiceCategoryRequest extends FormRequest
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
        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        $routeParam = $this->route('service_category');
        $categoryId = null;
        if ($routeParam instanceof ServiceCategory) {
            $categoryId = $routeParam->id;
        } elseif (is_string($routeParam) || is_numeric($routeParam)) {
            $categoryId = ServiceCategory::where('uuid', $routeParam)->orWhere('id', $routeParam)->value('id');
        }

        return [
            'name' => ['required', 'string', 'max:120'],
            'slug' => [
                'required',
                'string',
                'max:140',
                Rule::unique('service_categories', 'slug')->ignore($categoryId),
            ],
            'description' => ['nullable', 'string', 'max:1000'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp,svg', 'max:2048'],
            'remove_image' => ['sometimes', 'boolean'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
            'sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }
}
