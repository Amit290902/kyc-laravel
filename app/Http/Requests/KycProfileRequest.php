<?php

namespace App\Http\Requests;

use App\Models\KycProfile;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class KycProfileRequest extends FormRequest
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
        if ($this->has('aadhaar_number')) {
            $raw = preg_replace('/\D/', '', (string) $this->input('aadhaar_number'));
            $merge['aadhaar_number'] = $raw !== '' ? $raw : null;
            if ($raw !== '' && ! $this->has('aadhaar_last_four')) {
                $merge['aadhaar_last_four'] = substr($raw, -4);
            }
        }
        if ($this->has('aadhaar_last_four')) {
            $val = trim((string) $this->input('aadhaar_last_four'));
            $merge['aadhaar_last_four'] = $val !== '' ? $val : null;
            if ($val !== '' && strlen($val) === 12 && ! $this->has('aadhaar_number')) {
                $merge['aadhaar_number'] = $val;
                $merge['aadhaar_last_four'] = substr($val, -4);
            }
        }
        if ($this->has('email')) {
            $val = strtolower(trim((string) $this->input('email')));
            $merge['email'] = $val !== '' ? $val : null;
        }
        if ($this->has('phone')) {
            $rawPhone = preg_replace('/\D/', '', (string) $this->input('phone'));
            $merge['phone'] = (strlen($rawPhone) >= 10) ? substr($rawPhone, -10) : ($rawPhone !== '' ? $rawPhone : null);
        }
        if ($this->has('user_id') && (!$this->has('email') || !$this->has('phone'))) {
            $u = \App\Models\User::find($this->input('user_id'));
            if ($u) {
                if (!$this->has('email') && $u->email) {
                    $merge['email'] = strtolower(trim($u->email));
                }
                if (!$this->has('phone') && $u->phone) {
                    $rawUPhone = preg_replace('/\D/', '', (string) $u->phone);
                    $merge['phone'] = (strlen($rawUPhone) >= 10) ? substr($rawUPhone, -10) : $u->phone;
                }
                if (!$this->has('full_name') && $u->name) {
                    $merge['full_name'] = trim($u->name);
                }
            }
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
        $routeParam = $this->route('kyc_profile');
        $profileId = null;
        if ($routeParam instanceof KycProfile) {
            $profileId = $routeParam->id;
        } elseif (is_string($routeParam) || is_numeric($routeParam)) {
            $profileId = KycProfile::where('uuid', $routeParam)->orWhere('id', $routeParam)->value('id');
        }

        return [
            'user_id' => [
                'required',
                'integer',
                'exists:users,id',
                Rule::unique('kyc_profiles', 'user_id')->ignore($profileId),
            ],
            'full_name' => ['nullable', 'string', 'max:255', 'regex:/^[A-Za-z\s]+$/'],
            'email' => [
                'nullable',
                'email',
                'max:255',
                Rule::unique('kyc_profiles', 'email')->ignore($profileId),
            ],
            'phone' => [
                'nullable',
                'string',
                'digits:10',
                Rule::unique('kyc_profiles', 'phone')->ignore($profileId),
            ],
            'pan_number' => [
                'nullable',
                'string',
                'size:10',
                'regex:/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/',
                Rule::unique('kyc_profiles', 'pan_number')->ignore($profileId),
            ],
            'aadhaar_number' => ['nullable', 'string', 'digits:12'],
            'aadhaar_last_four' => ['nullable', 'string', 'digits:4'],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'father_name' => ['nullable', 'string', 'max:120', 'regex:/^[A-Za-z\s]+$/'],
            'address' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'string', 'max:12'],
            'verification_status' => ['required', Rule::in(['pending', 'verified', 'rejected'])],
            'verified_at' => ['nullable', 'date'],
            'rejection_reason' => [
                'nullable',
                'string',
                'max:500',
                Rule::requiredIf(fn () => $this->input('verification_status') === 'rejected'),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'user_id.unique' => 'A KYC profile already exists for this selected user.',
            'full_name.regex' => 'Full name must contain only letters and spaces (no special characters or numbers).',
            'father_name.regex' => "Father's / Guardian's name must contain only letters and spaces (no special characters or numbers).",
            'email.unique' => 'This email address is already registered with another KYC profile.',
            'phone.unique' => 'This mobile number is already registered with another KYC profile.',
            'pan_number.regex' => 'The PAN number format must be 5 letters, 4 digits, and 1 letter (e.g. ABCDE1234F).',
            'pan_number.unique' => 'This PAN number is already registered with another profile.',
            'aadhaar_number.digits' => 'The Aadhaar number must be exactly 12 digits.',
            'aadhaar_last_four.digits' => 'The Aadhaar last 4 digits must be exactly 4 numbers.',
            'date_of_birth.before_or_equal' => 'Client must be at least 18 years old.',
            'rejection_reason.required' => 'Please provide a reason for rejecting the KYC profile.',
        ];
    }
}
