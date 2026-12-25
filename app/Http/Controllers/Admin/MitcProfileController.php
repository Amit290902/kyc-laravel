<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\MitcProfileRequest;
use App\Http\Resources\MitcProfileResource;
use App\Models\ClientNotification;
use App\Models\MitcProfile;
use App\Models\Setting;
use App\Models\User;
use App\Services\AuthEmailService;
use App\Services\MitcAgreementPdfService;
use App\Services\MitcProfileService;
use App\Support\ApiResponse;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class MitcProfileController extends Controller
{
    public function index(Request $request)
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'verification_status' => ['nullable', Rule::in(['pending', 'verified', 'rejected'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
            'sort_by' => ['nullable', Rule::in(['id', 'pan_number', 'verification_status', 'verified_at', 'created_at', 'full_name'])],
            'sort_dir' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        $query = MitcProfile::query()->with('user');

        if ($search = $filters['search'] ?? null) {
            $query->where(function ($q) use ($search) {
                $q->where('full_name', 'like', "%{$search}%")
                    ->orWhere('pan_number', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('mobile', 'like', "%{$search}%")
                    ->orWhere('father_name', 'like', "%{$search}%")
                    ->orWhere('address', 'like', "%{$search}%")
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

        return MitcProfileResource::collection($profiles)->additional(['stats' => [
            'total' => MitcProfile::count(),
            'pending' => MitcProfile::where('verification_status', 'pending')->count(),
            'verified' => MitcProfile::where('verification_status', 'verified')->count(),
            'rejected' => MitcProfile::where('verification_status', 'rejected')->count(),
        ]]);
    }

    public function eligibleUsers(Request $request)
    {
        $users = User::query()
            ->select(['id', 'uuid', 'name', 'email', 'phone', 'status'])
            ->orderBy('name', 'asc')
            ->limit(100)
            ->get();

        return ApiResponse::success($users);
    }

    public function store(MitcProfileRequest $request, MitcProfileService $service)
    {
        $profile = $service->save($request->validated());

        // Pre-generate dynamic agreement PDF if admin didn't upload a manual custom file
        if (! ($request->file('agreement_document') instanceof \Illuminate\Http\UploadedFile)) {
            try {
                app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($profile, true);
                $profile->refresh();
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Error generating MITC agreement PDF on store: ' . $e->getMessage());
            }
        }

        return ApiResponse::success(new MitcProfileResource($profile), 'MITC profile created successfully.', 201);
    }

    public function show(MitcProfile $mitc_profile)
    {
        $mitc_profile->load('user');

        return ApiResponse::success(new MitcProfileResource($mitc_profile));
    }

    public function update(MitcProfileRequest $request, MitcProfile $mitc_profile, MitcProfileService $service)
    {
        $oldStatus = $mitc_profile->verification_status;
        $profile = $service->save($request->validated(), $mitc_profile);

        // Instantly re-generate dynamic agreement PDF with updated values (name, father name, pan, address, mobile, email, etc.)
        // unless admin uploaded a manual custom agreement file
        if (! ($request->file('agreement_document') instanceof \Illuminate\Http\UploadedFile)) {
            try {
                app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($profile, true);
                $profile->refresh();
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Error regenerating MITC agreement PDF on update: ' . $e->getMessage());
            }
        }

        if ($oldStatus !== $profile->verification_status) {
            $clientEmail = $profile->user?->email ?: $profile->email;
            $clientName = $profile->full_name ?: ($profile->user?->name ?: 'Valued Client');
            $userId = $profile->user_id ?? \App\Models\User::where('email', $profile->email)->value('id');

            if ($profile->verification_status === 'verified') {
                if ($clientEmail) {
                    app(AuthEmailService::class)->sendMitcApproved(
                        clientName: $clientName,
                        email: $clientEmail,
                        portalUrl: url('/client/mitc'),
                        referenceId: 'WM-MITC-' . str_pad((string) $profile->id, 6, '0', STR_PAD_LEFT),
                        panNumber: $profile->pan_number
                    );
                }
                if ($userId) {
                    ClientNotification::create([
                        'user_id' => $userId,
                        'type' => 'mitc_approved',
                        'title' => 'MITC Agreement Verified & Approved',
                        'message' => 'Congratulations! Your Most Important Terms and Conditions (MITC) compliance agreement has been officially approved by Worth Market Research Compliance.',
                        'link' => '/client/mitc',
                        'data' => [
                            'target' => 'mitc',
                            'tab' => 'mitc',
                            'mitc_profile_id' => $profile->id,
                            'status' => 'verified',
                            'verified_at' => now()->toIso8601String(),
                        ],
                    ]);
                }
            } elseif ($profile->verification_status === 'rejected') {
                $reason = $profile->rejection_reason ?: 'Document or signature clarification needed.';
                if ($clientEmail) {
                    app(AuthEmailService::class)->sendMitcRejected(
                        clientName: $clientName,
                        email: $clientEmail,
                        rejectionReason: $reason,
                        reapplyUrl: url('/mitc'),
                        referenceId: 'WM-MITC-' . str_pad((string) $profile->id, 6, '0', STR_PAD_LEFT)
                    );
                }
                if ($userId) {
                    ClientNotification::create([
                        'user_id' => $userId,
                        'type' => 'mitc_rejected',
                        'title' => 'MITC Agreement Revision Required',
                        'message' => 'Your MITC compliance submission was not approved. Remarks: ' . $reason,
                        'link' => '/client/mitc',
                        'data' => [
                            'target' => 'mitc',
                            'tab' => 'mitc',
                            'mitc_profile_id' => $profile->id,
                            'status' => 'rejected',
                            'rejection_reason' => $reason,
                        ],
                    ]);
                }
            }
        }

        return ApiResponse::success(new MitcProfileResource($profile), 'MITC profile updated successfully.');
    }

    public function destroy(MitcProfile $mitc_profile)
    {
        $mitc_profile->delete();

        return ApiResponse::success(null, 'MITC profile deleted successfully.');
    }

    public function accept(Request $request, MitcProfile $mitc_profile)
    {
        $validated = $request->validate([
            'admin_remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $mitc_profile->update([
            'verification_status' => 'verified',
            'verified_at' => now(),
            'admin_remarks' => $validated['admin_remarks'] ?? null,
            'rejection_reason' => null,
        ]);

        $mitc_profile->load('user');
        $clientEmail = $mitc_profile->user?->email ?: $mitc_profile->email;
        $clientName = $mitc_profile->full_name ?: ($mitc_profile->user?->name ?: 'Valued Client');

        if ($clientEmail) {
            app(AuthEmailService::class)->sendMitcApproved(
                clientName: $clientName,
                email: $clientEmail,
                portalUrl: url('/client/mitc'),
                referenceId: 'WM-MITC-' . str_pad((string) $mitc_profile->id, 6, '0', STR_PAD_LEFT),
                panNumber: $mitc_profile->pan_number
            );
        }

        $userId = $mitc_profile->user_id;
        if (! $userId) {
            $user = null;
            if ($mitc_profile->email) {
                $user = \App\Models\User::whereRaw('LOWER(email) = ?', [strtolower(trim($mitc_profile->email))])->first();
            }
            if (! $user && $mitc_profile->mobile) {
                $rawPhone = preg_replace('/\D/', '', $mitc_profile->mobile);
                $last10 = strlen($rawPhone) >= 10 ? substr($rawPhone, -10) : $rawPhone;
                $user = \App\Models\User::where('phone', 'LIKE', '%' . $last10)->first();
            }
            if (! $user && $mitc_profile->pan_number) {
                $kyc = \App\Models\KycProfile::where('pan_number', $mitc_profile->pan_number)->first();
                if ($kyc && $kyc->user_id) {
                    $user = \App\Models\User::find($kyc->user_id);
                }
            }
            if ($user) {
                $mitc_profile->update(['user_id' => $user->id]);
                $userId = $user->id;
            }
        }

        if ($userId) {
            ClientNotification::create([
                'user_id' => $userId,
                'type' => 'mitc_approved',
                'title' => 'MITC Agreement Verified & Approved',
                'message' => 'Congratulations! Your Most Important Terms and Conditions (MITC) compliance agreement has been officially approved by Worth Market Research Compliance.',
                'link' => '/client/mitc',
                'data' => [
                    'target' => 'mitc',
                    'tab' => 'mitc',
                    'mitc_profile_id' => $mitc_profile->id,
                    'status' => 'verified',
                    'verified_at' => now()->toIso8601String(),
                ],
            ]);

            try {
                $clientUser = \App\Models\User::find($userId);
                if ($clientUser) {
                    app(\App\Services\FirebaseNotificationService::class)->sendToUser(
                        $clientUser,
                        'MITC Agreement Verified & Approved',
                        'Congratulations! Your Most Important Terms and Conditions (MITC) compliance agreement has been officially approved.',
                        [
                            'type' => 'mitc_approved',
                            'target' => 'mitc',
                            'tab' => 'mitc',
                            'mitc_profile_id' => (string) $mitc_profile->id,
                            'status' => 'verified',
                        ]
                    );
                }
            } catch (\Throwable $e) {}
        }

        try {
            app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($mitc_profile, true);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Error pre-generating approved MITC PDF: ' . $e->getMessage());
        }

        return ApiResponse::success(new MitcProfileResource($mitc_profile), 'MITC agreement accepted and verified.');
    }

    public function reject(Request $request, MitcProfile $mitc_profile)
    {
        $validated = $request->validate([
            'rejection_reason' => ['required', 'string', 'max:1000'],
            'admin_remarks' => ['nullable', 'string', 'max:1000'],
        ]);

        $mitc_profile->update([
            'verification_status' => 'rejected',
            'verified_at' => null,
            'rejection_reason' => $validated['rejection_reason'],
            'admin_remarks' => $validated['admin_remarks'] ?? null,
        ]);

        $mitc_profile->load('user');
        $clientEmail = $mitc_profile->user?->email ?: $mitc_profile->email;
        $clientName = $mitc_profile->full_name ?: ($mitc_profile->user?->name ?: 'Valued Client');

        if ($clientEmail) {
            app(AuthEmailService::class)->sendMitcRejected(
                clientName: $clientName,
                email: $clientEmail,
                rejectionReason: $validated['rejection_reason'],
                reapplyUrl: url('/mitc'),
                referenceId: 'WM-MITC-' . str_pad((string) $mitc_profile->id, 6, '0', STR_PAD_LEFT)
            );
        }

        $userId = $mitc_profile->user_id;
        if (! $userId) {
            $user = null;
            if ($mitc_profile->email) {
                $user = \App\Models\User::whereRaw('LOWER(email) = ?', [strtolower(trim($mitc_profile->email))])->first();
            }
            if (! $user && $mitc_profile->mobile) {
                $rawPhone = preg_replace('/\D/', '', $mitc_profile->mobile);
                $last10 = strlen($rawPhone) >= 10 ? substr($rawPhone, -10) : $rawPhone;
                $user = \App\Models\User::where('phone', 'LIKE', '%' . $last10)->first();
            }
            if (! $user && $mitc_profile->pan_number) {
                $kyc = \App\Models\KycProfile::where('pan_number', $mitc_profile->pan_number)->first();
                if ($kyc && $kyc->user_id) {
                    $user = \App\Models\User::find($kyc->user_id);
                }
            }
            if ($user) {
                $mitc_profile->update(['user_id' => $user->id]);
                $userId = $user->id;
            }
        }

        if ($userId) {
            ClientNotification::create([
                'user_id' => $userId,
                'type' => 'mitc_rejected',
                'title' => 'MITC Agreement Revision Required',
                'message' => 'Your MITC compliance submission was not approved. Remarks: ' . $validated['rejection_reason'],
                'link' => '/client/mitc',
                'data' => [
                    'target' => 'mitc',
                    'tab' => 'mitc',
                    'mitc_profile_id' => $mitc_profile->id,
                    'status' => 'rejected',
                    'rejection_reason' => $validated['rejection_reason'],
                ],
            ]);

            try {
                $clientUser = \App\Models\User::find($userId);
                if ($clientUser) {
                    app(\App\Services\FirebaseNotificationService::class)->sendToUser(
                        $clientUser,
                        'MITC Agreement Revision Required',
                        'Your MITC compliance submission was not approved. Remarks: ' . $validated['rejection_reason'],
                        [
                            'type' => 'mitc_rejected',
                            'target' => 'mitc',
                            'tab' => 'mitc',
                            'mitc_profile_id' => (string) $mitc_profile->id,
                            'status' => 'rejected',
                        ]
                    );
                }
            } catch (\Throwable $e) {}
        }

        return ApiResponse::success(new MitcProfileResource($mitc_profile), 'MITC agreement rejected.');
    }

    public function document(Request $request, MitcProfile $mitc_profile, string $type)
    {
        // 1. Mandatory Admin Authentication
        abort_unless(auth('admin')->check(), 401, 'Unauthorized access to MITC document.');

        // 2. Cryptographic Token Validation (Prevents URL sharing or replay)
        $token = $request->query('token');
        $expires = (int) $request->query('expires', 0);

        if ($token || $expires) {
            $expectedToken = hash_hmac('sha256', $mitc_profile->id . '|' . $type . '|' . $expires, config('app.key'));
            if (!hash_equals($expectedToken, (string) $token) || now()->timestamp > $expires) {
                abort(403, 'Document access link is invalid or has expired.');
            }
        }

        $path = match ($type) {
            'signature' => $mitc_profile->signature_image,
            'agreement' => $mitc_profile->agreement_document,
            default => null,
        };

        if (!$path) {
            abort(404, 'Document not found.');
        }

        $disk = null;
        if (Storage::disk('local')->exists($path)) {
            $disk = 'local';
        } elseif (Storage::disk('public')->exists($path)) {
            $disk = 'public';
        }

        abort_unless($disk !== null, 404, 'Document not found.');

        $fullPath = Storage::disk($disk)->path($path);
        $mime = mime_content_type($fullPath) ?: 'application/octet-stream';

        return response()->file($fullPath, [
            'Content-Type' => $mime,
            'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
            'Pragma' => 'no-cache',
            'X-Content-Type-Options' => 'nosniff',
            'X-Robots-Tag' => 'noindex, nofollow, noarchive, nosnippet',
        ]);
    }

    /**
     * Generate, view, and download statutory MITC Agreement as PDF.
     */
    public function agreementPdf(Request $request, MitcProfile $mitc_profile)
    {
        // 1. Mandatory Admin Authentication or Cryptographic Token Validation
        $token = $request->query('token');
        $expires = (int) $request->query('expires', 0);
        $hasValidToken = false;

        if ($token && $expires && now()->timestamp <= $expires) {
            $expectedToken = hash_hmac('sha256', $mitc_profile->id . '|agreement-pdf|' . $expires, config('app.key'));
            $hasValidToken = hash_equals($expectedToken, (string) $token);
        }

        if (!$hasValidToken && !auth('admin')->check()) {
            $adminCandidate = $request->query('admin_token')
                ?? $request->query('token')
                ?? $request->bearerToken()
                ?? $request->cookie('admin_token');
            if ($adminCandidate) {
                $cachedAdminId = \Illuminate\Support\Facades\Cache::get('admin_token_' . $adminCandidate);
                $foundAdmin = $cachedAdminId ? \App\Models\Admin::find($cachedAdminId) : \App\Models\Admin::where('remember_token', $adminCandidate)->first();
                if ($foundAdmin) {
                    $hasValidToken = true;
                }
            }
        }

        if (!$hasValidToken && !auth('admin')->check()) {
            abort(401, 'Unauthorized access to MITC agreement document.');
        }

        $force = $request->query('force') === '1' || $request->query('regenerate') === '1';
        $pdfInfo = app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($mitc_profile, $force);

        if ($request->expectsJson() || $request->query('json') === '1') {
            return ApiResponse::success([
                'download_url' => $pdfInfo['download_url'],
                'file_url' => $pdfInfo['file_url'],
                'file_name' => $pdfInfo['file_name'],
                'file_path' => $pdfInfo['relative_path'],
                'size_bytes' => $pdfInfo['size_bytes'],
            ], 'Agreement PDF ready for download.');
        }

        $isDownload = in_array(strtolower((string) $request->query('download', '')), ['1', 'true', 'yes'], true) || $request->query('action') === 'download';
        $isPreview = ! $isDownload && ($request->query('preview') === '1' || $request->query('view') === 'preview' || $request->query('view') === 'html');

        if ($isDownload) {
            if (!empty($pdfInfo['pdf_binary'])) {
                return response($pdfInfo['pdf_binary'], 200, [
                    'Content-Type' => 'application/pdf',
                    'Content-Disposition' => 'attachment; filename="' . $pdfInfo['file_name'] . '"',
                    'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
                ]);
            }

            $targetFile = null;
            if (!empty($pdfInfo['storage_path']) && file_exists($pdfInfo['storage_path'])) {
                $targetFile = $pdfInfo['storage_path'];
            } elseif (!empty($pdfInfo['relative_path'])) {
                if (file_exists(public_path('storage/' . $pdfInfo['relative_path']))) {
                    $targetFile = public_path('storage/' . $pdfInfo['relative_path']);
                } elseif (Storage::disk('public')->exists($pdfInfo['relative_path'])) {
                    $targetFile = Storage::disk('public')->path($pdfInfo['relative_path']);
                }
            }

            if ($targetFile && file_exists($targetFile)) {
                return response()->download($targetFile, $pdfInfo['file_name'], [
                    'Content-Type' => 'application/pdf',
                    'Content-Disposition' => 'attachment; filename="' . $pdfInfo['file_name'] . '"',
                    'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
                ]);
            }
        }

        if ($isPreview) {
            $brandName = Setting::get('site_name') ?: Setting::get('company_name', 'Worth Market Research');
            $pdfService = app(MitcAgreementPdfService::class);
            $sigBase64 = $pdfService->resolveSignatureBase64($mitc_profile);
            $logoBase64 = $pdfService->resolveLogoBase64();

            $pdfHtml = view('pdf.mitc-agreement', [
                'profile' => $mitc_profile,
                'brandName' => $brandName,
                'logoBase64' => $logoBase64,
                'sigBase64' => $sigBase64,
                'isPdf' => false,
            ])->render();

            return response($pdfHtml, 200, [
                'Content-Type' => 'text/html; charset=UTF-8',
                'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
            ]);
        }

        if (file_exists($pdfInfo['storage_path'])) {
            return response()->file($pdfInfo['storage_path'], [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="' . $pdfInfo['file_name'] . '"',
                'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
            ]);
        }

        return redirect()->away($pdfInfo['download_url']);
    }
}
