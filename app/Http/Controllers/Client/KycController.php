<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Client\Concerns\InteractsWithClientRecords;
use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\KycProfile;
use App\Models\User;
use App\Services\KycProfileService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class KycController extends Controller
{
    use InteractsWithClientRecords;

    /**
     * Fetch user's KYC Verification Details (Index KYC).
     */
    public function kyc(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = Auth::guard('web')->user();

        if ($user) {
            $this->ensureKycLinked($user);
        }

        $kyc = $user ? ($user->kycProfile ?? KycProfile::where('user_id', $user->id)->first()) : null;

        return ApiResponse::success($this->formatKycStatusResponse($kyc, $user));
    }

    /**
     * Submit KYC from Client Portal or Mobile App (Create KYC).
     */
    public function submitKyc(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            $isImpersonating = $request->hasSession() && $request->session()->get('impersonated_by_admin');
            if (! $isImpersonating) {
                Auth::guard('web')->logout();
                return response()->json([
                    'success' => false,
                    'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
                ], 403);
            }
        }

        $user->unsetRelation('kycProfile');
        $kyc = $user->kycProfile ?? KycProfile::where('user_id', $user->id)->first();

        // If already verified, lock from edits; if pending and Digio is enabled, resume Digio verification
        if ($kyc && in_array($kyc->verification_status, ['verified', 'approved'], true)) {
            $msg = 'Your KYC is already verified and approved.';
            return response()->json([
                'success' => false,
                'message' => $msg,
                'errors' => [
                    'already_submitted' => [$msg],
                ],
            ], 403);
        }

        if ($kyc && in_array($kyc->verification_status, ['pending', 'under_review'], true)) {
            $digioResume = app(\App\Services\DigioKycService::class)->resumePendingSession($kyc);
            if ($digioResume && ! empty($digioResume['workflow_url'])) {
                $responseData = $this->formatKycStatusResponse($kyc, $user);
                $responseData['resumed'] = true;
                $responseData['digio'] = $digioResume;

                return ApiResponse::success($responseData, 'Redirecting to complete your pending Digio KYC verification.');
            }

            $msg = 'Your KYC verification is currently under review. Form details cannot be edited until reviewed.';
            return response()->json([
                'success' => false,
                'message' => $msg,
                'errors' => [
                    'already_submitted' => [$msg],
                ],
            ], 403);
        }

        return $this->saveKyc($request, $user, false);
    }

    /**
     * Update KYC Details & Documents (Update KYC).
     * Reuses KYC engine, allowing updating draft/rejected or pending KYC.
     */
    public function updateKyc(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();

        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            $isImpersonating = $request->hasSession() && $request->session()->get('impersonated_by_admin');
            if (! $isImpersonating) {
                Auth::guard('web')->logout();
                return response()->json([
                    'success' => false,
                    'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
                ], 403);
            }
        }

        $user->unsetRelation('kycProfile');
        $kyc = $user->kycProfile ?? KycProfile::where('user_id', $user->id)->first();

        // If already verified, lock from edits under SEBI regulations
        if ($kyc && $kyc->verification_status === 'verified') {
            return response()->json([
                'message' => 'Your KYC is already verified and approved. Details are permanently locked under SEBI regulations.',
            ], 403);
        }

        return $this->saveKyc($request, $user, true);
    }

    /**
     * Core KYC Persistence logic (shared across create & update).
     */
    protected function saveKyc(Request $request, User $user, bool $isUpdate = false): JsonResponse
    {
        $hasPanOnRecord = (bool) ($user->kycProfile?->pan_document);
        $hasAadhaarFrontOnRecord = (bool) ($user->kycProfile?->aadhaar_front_image);

        $panDocRule = (! $isUpdate && ! $hasPanOnRecord)
            ? ['required_without_all:pan_document,pan_front,pan_card', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240']
            : ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'];

        $aadhaarFrontRule = (! $isUpdate && ! $hasAadhaarFrontOnRecord)
            ? ['required_without_all:aadhaar_front_document,aadhaar_front_image,aadhaar_front', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240']
            : ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'];

        $nameRule = ['nullable', 'string', 'max:255', 'regex:/^[A-Za-z\s]+$/'];
        $panRule = ['nullable', 'string', 'regex:/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/'];
        $aadhaarRule = ['nullable', 'string', 'max:30', function ($attribute, $value, $fail) {
            $digits = preg_replace('/\D/', '', (string) $value);
            if (strlen($digits) !== 12) {
                $fail('The Aadhaar number must be exactly 12 digits.');
            }
        }];

        $validated = $request->validate([
            'fullName' => $nameRule,
            'full_name' => $nameRule,
            'name' => $nameRule,
            'fatherName' => $nameRule,
            'father_name' => $nameRule,
            'fatherSpouseName' => $nameRule,
            'motherName' => $nameRule,
            'mother_name' => $nameRule,
            'dob' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'gender' => ['nullable', 'string', 'max:20'],
            'maritalStatus' => ['nullable', 'string', 'max:30'],
            'marital_status' => ['nullable', 'string', 'max:30'],
            'mobile' => ['nullable', 'string', 'digits:10'],
            'phone' => ['nullable', 'string', 'digits:10'],
            'email' => ['nullable', 'email', 'max:255'],
            'pan' => $panRule,
            'pan_number' => $panRule,
            'panNumber' => $panRule,
            'aadhaar' => $aadhaarRule,
            'aadhaar_number' => $aadhaarRule,
            'aadhaarNumber' => $aadhaarRule,
            'address' => ['nullable', 'string', 'max:1000'],
            'address1' => ['nullable', 'string', 'max:500'],
            'address2' => ['nullable', 'string', 'max:500'],
            'address_line2' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'string', 'max:12'],
            'pin_code' => ['nullable', 'string', 'max:12'],
            'country' => ['nullable', 'string', 'max:50'],
            'occupation' => ['nullable', 'string', 'max:100'],
            'incomeRange' => ['nullable', 'string', 'max:100'],
            'income_range' => ['nullable', 'string', 'max:100'],
            'income' => ['nullable', 'string', 'max:100'],
            'annualIncome' => ['nullable', 'string', 'max:100'],
            'experience' => ['nullable', 'string', 'max:100'],
            'tradingExperience' => ['nullable', 'string', 'max:100'],
            'is_pep' => ['nullable'],
            'pep' => ['nullable'],
            'panDoc' => $panDocRule,
            'pan_document' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'pan_front' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'pan_card' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'panBack' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'pan_back_image' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'pan_back_document' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'pan_back' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaarFront' => $aadhaarFrontRule,
            'aadhaar_front_document' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaar_front_image' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaar_front' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaarBack' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaar_back_document' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaar_back_image' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaar_back' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'signature' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:10240'],
            'signature_image' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:10240'],
            'declaration4' => ['nullable'],
            'mitc_accepted' => ['nullable'],
        ], [
            'panDoc.required_without_all' => 'Please upload your PAN Card document.',
            'aadhaarFront.required_without_all' => 'Please upload your Aadhaar Card Front document.',
            'fullName.regex' => 'Full name must contain only letters and spaces (no special characters or numbers).',
            'full_name.regex' => 'Full name must contain only letters and spaces (no special characters or numbers).',
            'name.regex' => 'Full name must contain only letters and spaces (no special characters or numbers).',
            'fatherName.regex' => "Father's / Spouse's name must contain only letters and spaces (no special characters or numbers).",
            'father_name.regex' => "Father's / Spouse's name must contain only letters and spaces (no special characters or numbers).",
            'fatherSpouseName.regex' => "Father's / Spouse's name must contain only letters and spaces (no special characters or numbers).",
            'motherName.regex' => "Mother's name must contain only letters and spaces (no special characters or numbers).",
            'mother_name.regex' => "Mother's name must contain only letters and spaces (no special characters or numbers).",
            'pan.regex' => 'PAN number must be 10 characters: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).',
            'pan_number.regex' => 'PAN number must be 10 characters: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).',
            'panNumber.regex' => 'PAN number must be 10 characters: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).',
            'mobile.digits' => 'Mobile number must be exactly 10 digits.',
            'phone.digits' => 'Mobile number must be exactly 10 digits.',
            'dob.before_or_equal' => 'You must be at least 18 years old to complete KYC verification.',
            'date_of_birth.before_or_equal' => 'You must be at least 18 years old to complete KYC verification.',
        ]);

        $fullName = $request->input('fullName', $request->input('full_name', $request->input('name', $user->kycProfile?->full_name ?? $user->name)));
        $fatherName = $request->input('fatherSpouseName', $request->input('fatherName', $request->input('father_name', $user->kycProfile?->father_name)));
        $motherName = $request->input('motherName', $request->input('mother_name', $user->kycProfile?->mother_name));
        $mobile = $request->input('mobile', $request->input('phone', $user->kycProfile?->phone ?? $user->phone));
        $email = $request->input('email', $user->kycProfile?->email ?? $user->email);

        // Check if another active KYC profile exists with this email or mobile
        $excludeKycId = ($user->kycProfile?->verification_status === 'rejected') ? $user->kycProfile->id : null;
        $existingActiveKyc = KycProfileService::findExistingActiveKyc($email, $mobile, $excludeKycId, $user->id);
        if ($existingActiveKyc) {
            $msg = 'You have already submitted your KYC application. Please log in to your client portal for more information.';
            return response()->json([
                'success' => false,
                'message' => $msg,
                'errors' => [
                    'already_submitted' => [$msg],
                    'email' => [$msg],
                    'phone' => [$msg],
                    'mobile' => [$msg],
                ],
            ], 422);
        }

        $panInput = $request->input('pan', $request->input('pan_number', $request->input('panNumber')));
        $panClean = ! empty($panInput) ? strtoupper(trim((string) $panInput)) : ($user->kycProfile?->pan_number);

        $aadhaarInput = $request->input('aadhaar', $request->input('aadhaar_number', $request->input('aadhaarNumber')));
        $rawAadhaar = preg_replace('/\D/', '', (string) $aadhaarInput);
        $aadhaarNumber = ! empty($rawAadhaar) ? substr($rawAadhaar, 0, 12) : ($user->kycProfile?->aadhaar_number);
        $aadhaarLastFour = ! empty($rawAadhaar) ? substr($rawAadhaar, -4) : ($user->kycProfile?->aadhaar_last_four);

        $dob = $request->input('dob', $request->input('date_of_birth', $user->kycProfile?->date_of_birth));
        $address = $request->input('address1', $request->input('address', $user->kycProfile?->address));
        $address2 = $request->input('address2', $request->input('address_line2', $user->kycProfile?->address_line2));
        $city = $request->input('city', $user->kycProfile?->city);
        $state = $request->input('state', $user->kycProfile?->state);
        $pincode = $request->input('pincode', $request->input('pin_code', $user->kycProfile?->pincode));
        $country = $request->input('country', $user->kycProfile?->country ?? 'India');
        $occupation = $request->input('occupation', $user->kycProfile?->occupation);
        $income = $request->input('incomeRange', $request->input('income_range', $request->input('income', $request->input('annualIncome', $user->kycProfile?->income_range))));
        $experience = $request->input('experience', $request->input('tradingExperience', $user->kycProfile?->experience));
        $pepInput = $request->input('is_pep', $request->input('pep', $user->kycProfile?->is_pep));
        $isPep = in_array(strtolower((string) $pepInput), ['1', 'true', 'yes'], true);

        // Update User Profile details if changed
        if (! empty($fullName) && $fullName !== $user->name) {
            $user->name = $fullName;
        }
        if (! empty($mobile) && empty($user->phone)) {
            $user->phone = $mobile;
        }
        $user->save();

        $kycData = [
            'user_id' => $user->id,
            'full_name' => $fullName,
            'email' => $email,
            'phone' => $mobile,
            'pan_number' => $panClean,
            'aadhaar_number' => $aadhaarNumber,
            'aadhaar_last_four' => $aadhaarLastFour,
            'date_of_birth' => $dob,
            'gender' => $request->input('gender', $user->kycProfile?->gender),
            'marital_status' => $request->input('maritalStatus', $request->input('marital_status', $user->kycProfile?->marital_status)),
            'father_name' => $fatherName,
            'mother_name' => $motherName,
            'address' => $address,
            'address_line2' => $address2,
            'city' => $city,
            'state' => $state,
            'pincode' => $pincode,
            'country' => $country ?: 'India',
            'occupation' => $occupation,
            'income_range' => $income,
            'experience' => $experience,
            'is_pep' => $isPep,
            'declaration_accepted' => true,
            'declaration_accepted_at' => now(),
            'verification_status' => 'pending',
            'rejection_reason' => null,
            'admin_remarks' => null,
            'verified_at' => null,
        ];

        if ($request->hasFile('panDoc')) {
            $kycData['pan_document'] = $request->file('panDoc')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('pan_document')) {
            $kycData['pan_document'] = $request->file('pan_document')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('pan_front')) {
            $kycData['pan_document'] = $request->file('pan_front')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('pan_card')) {
            $kycData['pan_document'] = $request->file('pan_card')->store('kyc-docs', 'local');
        }

        if ($request->hasFile('panBack')) {
            $kycData['pan_back_image'] = $request->file('panBack')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('pan_back_image')) {
            $kycData['pan_back_image'] = $request->file('pan_back_image')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('pan_back_document')) {
            $kycData['pan_back_image'] = $request->file('pan_back_document')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('pan_back')) {
            $kycData['pan_back_image'] = $request->file('pan_back')->store('kyc-docs', 'local');
        }

        if ($request->hasFile('aadhaarFront')) {
            $kycData['aadhaar_front_image'] = $request->file('aadhaarFront')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('aadhaar_front_document')) {
            $kycData['aadhaar_front_image'] = $request->file('aadhaar_front_document')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('aadhaar_front_image')) {
            $kycData['aadhaar_front_image'] = $request->file('aadhaar_front_image')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('aadhaar_front')) {
            $kycData['aadhaar_front_image'] = $request->file('aadhaar_front')->store('kyc-docs', 'local');
        }

        if ($request->hasFile('aadhaarBack')) {
            $kycData['aadhaar_back_image'] = $request->file('aadhaarBack')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('aadhaar_back_document')) {
            $kycData['aadhaar_back_image'] = $request->file('aadhaar_back_document')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('aadhaar_back_image')) {
            $kycData['aadhaar_back_image'] = $request->file('aadhaar_back_image')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('aadhaar_back')) {
            $kycData['aadhaar_back_image'] = $request->file('aadhaar_back')->store('kyc-docs', 'local');
        }

        if ($request->hasFile('signature')) {
            $kycData['signature_image'] = $request->file('signature')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('signature_image')) {
            $kycData['signature_image'] = $request->file('signature_image')->store('kyc-docs', 'local');
        }

        $existingKyc = $user->kycProfile
            ?? KycProfile::where('user_id', $user->id)->first()
            ?? (! empty($user->email) ? KycProfile::where('email', $user->email)->first() : null);

        if ($existingKyc) {
            $existingKyc->update($kycData);
            $kyc = $existingKyc;
        } else {
            $kyc = KycProfile::create($kycData);
        }

        $notifName = ! empty($fullName) ? $fullName : $user->name;
        AdminNotification::create([
            'type' => 'kyc_submission',
            'title' => $existingKyc ? 'KYC Profile Re-submitted' : 'KYC Profile Submitted',
            'message' => "Client {$notifName} has " . ($existingKyc ? 'updated and re-submitted' : 'submitted') . " KYC documents for review.",
            'data' => [
                'kyc_profile_id' => $kyc->id,
                'user_id' => $user->id,
                'client_name' => $notifName,
                'email' => $user->email,
            ],
            'link' => "kyc/show/{$kyc->id}",
        ]);

        $mitcProfile = app(\App\Services\MitcProfileService::class)->createOrUpdateFromKyc($kyc, $user, $request);

        $digioSession = null;
        $digioService = app(\App\Services\DigioKycService::class);
        if ($digioService->isEnabled() && $digioService->isConfigured()) {
            try {
                $digioSession = $digioService->createKycRequest($kyc);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Digio auto-init on KYC submit failed: ' . $e->getMessage());
            }
        }

        $responseData = $this->formatKycStatusResponse($kyc->fresh(), $user);
        if ($mitcProfile) {
            $responseData['mitc_created'] = true;
            $responseData['mitc_id'] = $mitcProfile->id;
        }
        if ($digioSession) {
            $responseData['digio'] = $digioSession;
        }

        return ApiResponse::success(
            $responseData,
            $isUpdate ? 'KYC documents updated successfully. Verification is currently under review.' : 'KYC documents submitted successfully. Verification is currently under review.'
        );
    }

    /**
     * Download or view client's own KYC document securely.
     */
    public function kycDocument(Request $request, string $type)
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        if (in_array($user->status, ['inactive', 'blocked'], true)) {
            $isImpersonating = $request->hasSession() && $request->session()->get('impersonated_by_admin');
            if (! $isImpersonating) {
                Auth::guard('web')->logout();
                return response()->json([
                    'success' => false,
                    'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
                ], 403);
            }
        }

        $user->unsetRelation('kycProfile');
        $kyc = $user->kycProfile ?? KycProfile::where('user_id', $user->id)->first() ?? KycProfile::where('email', $user->email)->first();
        if (! $kyc) {
            return response()->json(['message' => 'No KYC profile found for this account.'], 404);
        }

        $path = match ($type) {
            'pan', 'pan-doc', 'pan_document' => $kyc->pan_document,
            'pan-back', 'pan_back', 'pan_back_image' => $kyc->pan_back_image,
            'aadhaar-front', 'aadhaar_front', 'aadhaar_front_image' => $kyc->aadhaar_front_image,
            'aadhaar-back', 'aadhaar_back', 'aadhaar_back_image' => $kyc->aadhaar_back_image,
            'signature', 'signature-image', 'signature_image' => $kyc->signature_image,
            default => null,
        };

        if (! $path) {
            return response()->json(['message' => 'Requested document not found.'], 404);
        }

        $disk = null;
        if (Storage::disk('local')->exists($path)) {
            $disk = 'local';
        } elseif (Storage::disk('public')->exists($path)) {
            $disk = 'public';
        }

        if (! $disk) {
            return response()->json(['message' => 'Document file not found on storage.'], 404);
        }

        $fullPath = Storage::disk($disk)->path($path);
        $mime = mime_content_type($fullPath) ?: 'application/octet-stream';

        return response()->file($fullPath, [
            'Content-Type' => $mime,
            'Cache-Control' => 'no-store, private',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
