<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth('admin')->check();
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        if ($this->has('email')) {
            $merge['email'] = strtolower(trim((string) $this->input('email')));
        }
        if ($this->has('phone')) {
            $trimmedPhone = trim((string) $this->input('phone'));
            $merge['phone'] = $trimmedPhone === '' ? null : $trimmedPhone;
        }
        if ($this->has('password') && trim((string) $this->input('password')) === '') {
            $merge['password'] = null;
        }
        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        $userId = $this->route('user') instanceof \App\Models\User 
            ? $this->route('user')->id 
            : $this->route('user');

        $rules = [
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($userId)],
            'phone' => ['nullable', 'string', 'digits:10', Rule::unique('users', 'phone')->ignore($userId)->whereNull('deleted_at')],
            'password' => ['nullable', 'string', \Illuminate\Validation\Rules\Password::min(8), 'max:72'],
            'status' => ['required', Rule::in(['active', 'inactive', 'blocked'])],
            'sos' => ['nullable', 'string', 'max:64', Rule::unique('users', 'sos')->ignore($userId)],
            'profile_image' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'remove_image' => ['sometimes', 'boolean'],

            // KYC Fields
            'pan_number' => ['nullable', 'string', 'max:10'],
            'aadhaar_number' => ['nullable', 'string', 'max:20'],
            'date_of_birth' => ['nullable', 'date'],
            'gender' => ['nullable', 'string', 'max:20'],
            'marital_status' => ['nullable', 'string', 'max:30'],
            'father_name' => ['nullable', 'string', 'max:255'],
            'mother_name' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:500'],
            'address_line2' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'string', 'max:12'],
            'country' => ['nullable', 'string', 'max:50'],
            'occupation' => ['nullable', 'string', 'max:100'],
            'income_range' => ['nullable', 'string', 'max:100'],
            'experience' => ['nullable', 'string', 'max:100'],
            'is_pep' => ['sometimes', 'boolean'],
            'verification_status' => ['nullable', Rule::in(['pending', 'verified', 'rejected'])],
            'rejection_reason' => ['nullable', 'string', 'max:1000'],
            'admin_remarks' => ['nullable', 'string', 'max:1000'],
            'pan_doc' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
            'aadhaar_front' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
            'aadhaar_back' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png', 'max:10240'],
        ];

        if ($this->filled('password_confirmation')) {
            $rules['password'][] = 'confirmed';
            $rules['password_confirmation'] = ['required', 'string'];
        }

        return $rules;
    }
}
