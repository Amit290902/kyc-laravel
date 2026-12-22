<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MitcProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth('admin')->check();
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        if ($this->has('pan_number')) {
            $val = trim((string) $this->input('pan_number'));
            $merge['pan_number'] = $val !== '' ? strtoupper($val) : null;
        }
        if ($this->has('email')) {
            $val = trim((string) $this->input('email'));
            $merge['email'] = $val !== '' ? strtolower($val) : null;
        }
        if ($this->has('mobile')) {
            $val = trim((string) $this->input('mobile'));
            $merge['mobile'] = $val !== '' ? $val : null;
        }
        if ($this->has('rejection_reason') && trim((string) $this->input('rejection_reason')) === '') {
            $merge['rejection_reason'] = null;
        }
        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        return [
            'user_id' => [
                'nullable',
                'integer',
                'exists:users,id',
            ],
            'full_name' => ['required', 'string', 'max:255'],
            'father_name' => ['nullable', 'string', 'max:255'],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'mobile' => ['nullable', 'string', 'digits:10'],
            'email' => ['nullable', 'email', 'max:255'],
            'pan_number' => ['nullable', 'string', 'max:20'],
            'address' => ['nullable', 'string', 'max:2000'],
            'verification_status' => ['nullable', Rule::in(['pending', 'verified', 'rejected'])],
            'verified_at' => ['nullable', 'date'],
            'rejection_reason' => ['nullable', 'string', 'max:1000'],
            'admin_remarks' => ['nullable', 'string', 'max:1000'],
            'signature_image' => ['nullable'],
            'agreement_document' => ['nullable'],
            'agreement' => ['nullable', 'string'],
            'remove_signature' => ['nullable', 'boolean'],
            'remove_agreement' => ['nullable', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'date_of_birth.before_or_equal' => 'Client must be at least 18 years old.',
        ];
    }
}
