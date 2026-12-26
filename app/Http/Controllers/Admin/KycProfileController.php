<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\KycProfileRequest;
use App\Http\Resources\KycProfileResource;
use App\Models\KycProfile;
use App\Models\User;
use App\Services\KycProfileService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class KycProfileController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'verification_status' => ['nullable', Rule::in(['pending', 'verified', 'rejected'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'pan_number', 'verification_status', 'verified_at', 'created_at'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = KycProfile::query()->with('user');

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('pan_number', 'like', "%{$search}%")
                    ->orWhere('aadhaar_number', 'like', "%{$search}%")
                    ->orWhere('aadhaar_last_four', 'like', "%{$search}%")
                    ->orWhere('father_name', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%")
                    ->orWhere('state', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%")
                            ->orWhere('phone', 'like', "%{$search}%");
                    });
            });
        }

        if ($status = $filters['verification_status'] ?? null) {
            $query->where('verification_status', $status);
        }

        $sortBy = $filters['sort_by'] ?? 'id';
        $sortDir = $filters['sort_dir'] ?? 'desc';
        $query->orderBy($sortBy, $sortDir);

        $profiles = $query->paginate($filters['per_page'] ?? 10);

        return KycProfileResource::collection($profiles)->additional(['stats' => [
            'total' => KycProfile::count(),
            'pending' => KycProfile::where('verification_status', 'pending')->count(),
            'verified' => KycProfile::where('verification_status', 'verified')->count(),
            'rejected' => KycProfile::where('verification_status', 'rejected')->count(),
        ]]);
    }

    public function eligibleUsers(Request $request)
    {
        $currentProfileUuid = $request->query('current_profile');
        $currentUser = null;

        if ($currentProfileUuid) {
            $profile = KycProfile::where('uuid', $currentProfileUuid)->first();
            if ($profile) {
                $currentUser = $profile->user_id;
            }
        }

        $users = User::query()
            ->where(function ($q) use ($currentUser) {
                $q->doesntHave('kycProfile');
                if ($currentUser) {
                    $q->orWhere('id', $currentUser);
                }
            })
            ->select(['id', 'uuid', 'name', 'email', 'phone', 'status'])
            ->orderBy('name', 'asc')
            ->limit(100)
            ->get();

        return ApiResponse::success($users);
    }

    public function store(KycProfileRequest $request, KycProfileService $service)
    {
        $profile = $service->save($request->validated());

        return ApiResponse::success(new KycProfileResource($profile), 'KYC profile created successfully.', 201);
    }

    public function show(KycProfile $kyc_profile)
    {
        $kyc_profile->load('user');

        return ApiResponse::success(new KycProfileResource($kyc_profile));
    }

    public function update(KycProfileRequest $request, KycProfile $kyc_profile, KycProfileService $service)
    {
        $oldStatus = $kyc_profile->verification_status;
        $profile = $service->save($request->validated(), $kyc_profile);

        if ($oldStatus !== $profile->verification_status) {
            $userId = $profile->user_id ?? \App\Models\User::where('email', $profile->email)->value('id');
            if ($userId) {
                if ($profile->verification_status === 'verified') {
                    if ($profile->user) {
                        $profile->user->update(['status' => 'active']);
                    }
                    \App\Models\ClientNotification::create([
                        'user_id' => $userId,
                        'type' => 'kyc_approved',
                        'title' => 'KYC Verification Approved',
                        'message' => 'Congratulations! Your SEBI Regulatory KYC verification has been officially approved by Worth Market Research Compliance. Your account and advisory channels are now fully active.',
                        'link' => '/client/kyc',
                        'data' => [
                            'target' => 'kyc',
                            'tab' => 'kyc',
                            'kyc_profile_id' => $profile->id,
                            'status' => 'verified',
                            'verified_at' => now()->toIso8601String(),
                        ],
                    ]);
                    if ($profile->user) {
                        $this->dispatchKycApprovedWithMitc($profile);
                    }
                } elseif ($profile->verification_status === 'rejected' && $profile->rejection_reason) {
                    \App\Models\ClientNotification::create([
                        'user_id' => $userId,
                        'type' => 'kyc_rejected',
                        'title' => 'KYC Verification Action Required',
                        'message' => 'Your KYC application requires attention and was not approved. Remarks: ' . $profile->rejection_reason,
                        'link' => '/client/kyc',
                        'data' => [
                            'target' => 'kyc',
                            'tab' => 'kyc',
                            'kyc_profile_id' => $profile->id,
                            'status' => 'rejected',
                            'rejection_reason' => $profile->rejection_reason,
                        ],
                    ]);
                    if ($profile->user) {
                        app(\App\Services\AuthEmailService::class)->sendKycRejected($profile->user, $profile->rejection_reason, url('/client/kyc'));
                    }
                }
            }
        }

        return ApiResponse::success(new KycProfileResource($profile), 'KYC profile updated successfully.');
    }

    public function destroy(KycProfile $kyc_profile)
    {
        $kyc_profile->delete();

        return ApiResponse::success(null, 'KYC profile deleted successfully.');
    }

    public function accept(Request $request, KycProfile $kyc_profile)
    {
        $validated = $request->validate([
            'admin_remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $kyc_profile->update([
            'verification_status' => 'verified',
            'verified_at' => now(),
            'admin_remarks' => $validated['admin_remarks'] ?? null,
            'rejection_reason' => null,
        ]);

        if ($kyc_profile->user) {
            $kyc_profile->user->update(['status' => 'active']);

            // Send KYC Approved Notification Email with MITC PDF attached
            $this->dispatchKycApprovedWithMitc($kyc_profile);
        }

        $userId = $kyc_profile->user_id ?? \App\Models\User::where('email', $kyc_profile->email)->value('id');
        if ($userId) {
            \App\Models\ClientNotification::create([
                'user_id' => $userId,
                'type' => 'kyc_approved',
                'title' => 'KYC Verification Approved',
                'message' => 'Congratulations! Your SEBI Regulatory KYC verification has been officially approved by Worth Market Research Compliance. Your account and advisory channels are now fully active.',
                'link' => '/client/kyc',
                'data' => [
                    'target' => 'kyc',
                    'tab' => 'kyc',
                    'kyc_profile_id' => $kyc_profile->id,
                    'status' => 'verified',
                    'verified_at' => now()->toIso8601String(),
                ],
            ]);
        }

        return ApiResponse::success(new KycProfileResource($kyc_profile->load('user')), 'KYC application accepted and verified.');
    }

    /**
     * Mark client's MITC as verified, generate MITC Agreement PDF, and send KYC Approved email with PDF attached.
     */
    protected function dispatchKycApprovedWithMitc(KycProfile $profile): void
    {
        if (! $profile->user) {
            return;
        }

        $attachments = [];
        $downloadUrl = null;

        try {
            $mitc = \App\Models\MitcProfile::where('user_id', $profile->user_id)->latest('id')->first();
            if ($mitc) {
                $mitc->forceFill([
                    'verification_status' => 'verified',
                    'verified_at' => $mitc->verified_at ?: now(),
                ])->save();

                $pdf = app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($mitc);
                if (! empty($pdf['full_path']) && file_exists($pdf['full_path'])) {
                    $attachments[] = [
                        'path' => $pdf['full_path'],
                        'name' => $pdf['filename'] ?? ('MITC_Agreement_' . $mitc->id . '.pdf'),
                    ];
                }
                $downloadUrl = route('mitc-agreement.download', ['mitc_profile' => $mitc->id]);
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('MITC PDF attachment skipped during KYC approval: ' . $e->getMessage());
        }

        app(\App\Services\AuthEmailService::class)->sendKycApproved(
            $profile->user,
            url('/client'),
            $attachments,
            $profile->pan_number,
            $downloadUrl
        );
    }

    public function reject(Request $request, KycProfile $kyc_profile)
    {
        $validated = $request->validate([
            'rejection_reason' => ['required', 'string', 'max:1000'],
            'admin_remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $kyc_profile->update([
            'verification_status' => 'rejected',
            'verified_at' => null,
            'rejection_reason' => $validated['rejection_reason'],
            'admin_remarks' => $validated['admin_remarks'] ?? null,
        ]);

        if ($kyc_profile->user) {
            // Send KYC Rejected Notification Email with Admin's Rejection Reason
            app(\App\Services\AuthEmailService::class)->sendKycRejected(
                $kyc_profile->user,
                $validated['rejection_reason'],
                url('/client/kyc')
            );
        }

        $userId = $kyc_profile->user_id ?? \App\Models\User::where('email', $kyc_profile->email)->value('id');
        if ($userId) {
            \App\Models\ClientNotification::create([
                'user_id' => $userId,
                'type' => 'kyc_rejected',
                'title' => 'KYC Verification Action Required',
                'message' => 'Your KYC application requires attention and was not approved. Remarks: ' . $validated['rejection_reason'],
                'link' => '/client/kyc',
                'data' => [
                    'target' => 'kyc',
                    'tab' => 'kyc',
                    'kyc_profile_id' => $kyc_profile->id,
                    'status' => 'rejected',
                    'rejection_reason' => $validated['rejection_reason'],
                ],
            ]);
        }

        return ApiResponse::success(new KycProfileResource($kyc_profile->load('user')), 'KYC application rejected.');
    }

    public function document(Request $request, KycProfile $kyc_profile, string $type)
    {
        // 1. Mandatory Admin Authentication
        abort_unless(auth('admin')->check(), 401, 'Unauthorized access to KYC document.');

        // 2. Cryptographic Token Validation (Prevents URL sharing or replay)
        $token = $request->query('token');
        $expires = (int) $request->query('expires', 0);

        if ($token || $expires) {
            $expectedToken = hash_hmac('sha256', $kyc_profile->id . '|' . $type . '|' . $expires, config('app.key'));
            if (!hash_equals($expectedToken, (string) $token) || now()->timestamp > $expires) {
                abort(403, 'Document access link is invalid or has expired.');
            }
        }

        $path = match ($type) {
            'pan' => $kyc_profile->pan_document,
            'pan-back' => $kyc_profile->pan_back_image,
            'aadhaar-front' => $kyc_profile->aadhaar_front_image,
            'aadhaar-back' => $kyc_profile->aadhaar_back_image,
            'signature' => $kyc_profile->signature_image,
            'aadhaar-photo' => $kyc_profile->aadhaar_photo_path,
            'video' => $kyc_profile->video_verification_path ?: $kyc_profile->digio_video_media_path,
            default => null,
        };

        if (!$path) {
            abort(404, 'Document not found.');
        }

        $disk = null;
        if (\Illuminate\Support\Facades\Storage::disk('local')->exists($path)) {
            $disk = 'local';
        } elseif (\Illuminate\Support\Facades\Storage::disk('public')->exists($path)) {
            $disk = 'public';
        }

        abort_unless($disk !== null, 404, 'Document not found.');

        $fullPath = \Illuminate\Support\Facades\Storage::disk($disk)->path($path);
        $mime = mime_content_type($fullPath) ?: 'application/octet-stream';

        return response()->file($fullPath, [
            'Content-Type' => $mime,
            'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
            'Pragma' => 'no-cache',
            'X-Content-Type-Options' => 'nosniff',
            'X-Robots-Tag' => 'noindex, nofollow, noarchive, nosnippet',
        ]);
    }
}
