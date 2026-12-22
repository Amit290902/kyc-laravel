<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AboutSectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth('admin')->check();
    }

    protected function prepareForValidation(): void
    {
        $merge = [];

        foreach (['title', 'slug', 'content', 'section_type'] as $field) {
            if ($this->has($field)) {
                $val = trim((string) $this->input($field));
                $merge[$field] = $val === '' ? null : $val;
            }
        }

        if ($this->has('sort_order')) {
            $val = $this->input('sort_order');
            $merge['sort_order'] = ($val === '' || $val === null) ? 0 : (int) $val;
        }

        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        $aboutSectionId = $this->route('about_section');

        return [
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['nullable', 'string', 'max:255', Rule::unique('about_sections', 'slug')->ignore($aboutSectionId)],
            'content' => ['nullable', 'string'],
            'image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
            'remove_image' => ['sometimes', 'boolean'],
            'section_type' => ['nullable', 'string', 'max:100'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999999'],
            'status' => ['required', Rule::in(['active', 'inactive'])],
        ];
    }
}
