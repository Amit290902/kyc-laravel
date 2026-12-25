<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Client\Concerns\InteractsWithClientRecords;
use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\ClientNotification;
use App\Models\MitcProfile;
use App\Models\Setting;
use App\Models\User;
use App\Services\MitcAgreementPdfService;
use App\Services\MitcProfileService;
use App\Support\ApiResponse;
use App\Support\MitcHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class MitcController extends Controller
{
    use InteractsWithClientRecords;

    /**
     * Get client's MITC profile and statutory template.
     */
    public function mitcProfile(Request $request): JsonResponse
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

        $this->syncUserRecords($user);

        $mitc = $user->mitcProfile;

        $signatureUrl = null;
        if ($mitc?->signature_image) {
            $signatureUrl = url('api/client/mitc/document/signature');
        }

        $template = Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();

        $rawStatus = $mitc?->verification_status ?? 'not_submitted';
        $isPending = ($rawStatus === 'pending');
        $isVerified = ($rawStatus === 'verified');
        $isRejected = ($rawStatus === 'rejected');
        $isNotSubmitted = ! $mitc || ($rawStatus === 'not_submitted');

        $statusTitle = match ($rawStatus) {
            'verified' => 'Verified',
            'pending' => 'Under Review',
            'rejected' => 'Action Required',
            default => 'Not Done',
        };

        $statusSubtitle = match ($rawStatus) {
            'verified' => 'SEBI Verified',
            'pending' => 'Verification In Review',
            'rejected' => 'Agreement Rejected',
            default => 'Pending Submission',
        };

        $statusMessage = match ($rawStatus) {
            'verified' => 'Congratulations! Your statutory MITC compliance agreement has been officially approved by Worth Market Research Compliance.',
            'pending' => 'Your statutory MITC agreement and specimen signature have been securely received and are currently under compliance review.',
            'rejected' => 'Your MITC submission requires attention and was not approved: ' . ($mitc?->rejection_reason ?: 'Please review and re-submit your agreement.'),
            default => 'Please review and accept the statutory MITC agreement to complete regulatory compliance.',
        };

        $refId = $mitc ? ('WM-MITC-' . str_pad((string) $mitc->id, 6, '0', STR_PAD_LEFT)) : null;

        $pdfInfo = null;
        if ($mitc) {
            try {
                $pdfInfo = app(MitcAgreementPdfService::class)->generateAndSave($mitc);
            } catch (\Throwable $e) {
                Log::warning('Error resolving MITC agreement PDF in mitcProfile: ' . $e->getMessage());
            }
        }

        $identifier = $mitc ? ($mitc->uuid ?: secure_id($mitc->id) ?: (string) $mitc->id) : null;
        $signedPreviewUrl = null;
        $signedDownloadUrl = null;
        if ($mitc && $identifier) {
            $expires = now()->addDays(365)->timestamp;
            $signedToken = hash_hmac('sha256', $mitc->id . '|agreement-pdf|' . $expires, config('app.key'));
            $signedPreviewUrl = url("api/admin/mitc-profiles/{$identifier}/agreement-pdf?token={$signedToken}&expires={$expires}&preview=1");
            $signedDownloadUrl = url("api/admin/mitc-profiles/{$identifier}/agreement-pdf?token={$signedToken}&expires={$expires}&download=1");
        }

        $directPdfUrl = $pdfInfo['download_url'] ?? $signedDownloadUrl ?? ($mitc ? url('api/client/mitc/download-agreement?download=1') : null);

        return ApiResponse::success([
            'profile' => $mitc,
            'has_mitc' => (bool) $mitc,
            'status' => $rawStatus,
            'verification_status' => $rawStatus,
            'status_title' => $statusTitle,
            'status_subtitle' => $statusSubtitle,
            'status_message' => $statusMessage,
            'reference_id' => $refId,
            'is_verified' => $isVerified,
            'is_approved' => $isVerified,
            'is_pending' => $isPending,
            'is_under_review' => $isPending,
            'is_rejected' => $isRejected,
            'is_not_submitted' => $isNotSubmitted,
            'can_submit' => ! $isVerified && ! $isPending,
            'can_resubmit' => $isRejected,
            'signature_url' => $signatureUrl,
            'agreement_url' => $directPdfUrl,
            'agreement_pdf_url' => $directPdfUrl,
            'download_url' => $directPdfUrl,
            'file_url' => $directPdfUrl,
            'preview_url' => $signedPreviewUrl ?? ($mitc ? url('api/client/mitc/download-agreement?preview=1') : null),
            'signed_preview_url' => $signedPreviewUrl,
            'signed_download_url' => $signedDownloadUrl,
            'agreement_document' => $pdfInfo['relative_path'] ?? $mitc?->agreement_document,
            'agreement_document_name' => $pdfInfo['file_name'] ?? null,
            'template' => $template,
            'user' => [
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
            ],
            'kyc' => $user->kycProfile,
        ]);
    }

    /**
     * Get default or customized statutory MITC agreement template.
     */
    public function mitcTemplate(): JsonResponse
    {
        $template = Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();
        return ApiResponse::success(['template' => $template]);
    }

    /**
     * Submit or re-submit statutory MITC agreement from Client Portal.
     */
    public function submitMitc(Request $request): JsonResponse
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

        $request->validate([
            'fullName' => ['required_without_all:name,full_name', 'string', 'max:255'],
            'full_name' => ['nullable', 'string', 'max:255'],
            'name' => ['nullable', 'string', 'max:255'],
            'fatherName' => ['nullable', 'string', 'max:255'],
            'father_name' => ['nullable', 'string', 'max:255'],
            'dob' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'mobile' => ['required_without:phone', 'string', 'digits:10'],
            'phone' => ['nullable', 'string', 'digits:10'],
            'email' => ['required', 'email', 'max:255'],
            'pan' => ['required_without:pan_number', 'string', 'max:20'],
            'pan_number' => ['nullable', 'string', 'max:20'],
            'address' => ['required', 'string', 'max:2000'],
            'signature' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:10240'],
            'signature_image' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:10240'],
            'agreement_text' => ['nullable', 'string'],
            'agreement_preview' => ['required', 'accepted'],
            'privacy_policy' => ['required', 'accepted'],
        ], [
            'dob.before_or_equal' => 'You must be at least 18 years old to submit MITC agreement.',
            'date_of_birth.before_or_equal' => 'You must be at least 18 years old to submit MITC agreement.',
            'agreement_preview.accepted' => 'Please confirm and accept the Agreement Preview to submit.',
            'privacy_policy.accepted' => 'Please confirm and accept the Privacy Policy to submit.',
        ]);

        $fullName = trim((string) $request->input('fullName', $request->input('full_name', $request->input('name', $user->name))));
        $fatherName = $request->input('fatherName', $request->input('father_name'));
        $dob = $request->input('dob', $request->input('date_of_birth'));
        $mobile = trim((string) $request->input('mobile', $request->input('phone', $user->phone)));
        $email = strtolower(trim((string) $request->input('email', $user->email)));
        $panInput = $request->input('pan', $request->input('pan_number'));
        $panClean = !empty($panInput) ? strtoupper(trim((string) $panInput)) : null;
        $address = trim((string) $request->input('address', ''));

        $existingMitc = $user->mitcProfile ?? MitcProfile::where('user_id', $user->id)->orWhere('email', $email)->latest()->first();

        // If user already has an active MITC agreement (pending/under_review or verified/approved)
        if ($existingMitc && in_array($existingMitc->verification_status, ['pending', 'under_review', 'verified', 'approved'])) {
            $msg = 'You have already submitted your MITC agreement. Please log in to your client portal for more information.';
            return response()->json([
                'success' => false,
                'message' => $msg,
                'errors' => [
                    'already_submitted' => [$msg],
                    'email' => [$msg],
                    'mobile' => [$msg],
                ],
            ], 422);
        }

        // Even if user's own MITC was rejected, check if the input email or mobile belongs to another existing active profile
        $excludeMitcId = ($existingMitc?->verification_status === 'rejected') ? $existingMitc->id : null;
        $existingActiveOther = MitcProfileService::findExistingActiveMitc($email, $mobile, $excludeMitcId, $user->id);
        if ($existingActiveOther) {
            $msg = 'You have already submitted your MITC agreement. Please log in to your client portal for more information.';
            return response()->json([
                'success' => false,
                'message' => $msg,
                'errors' => [
                    'already_submitted' => [$msg],
                    'email' => [$msg],
                    'mobile' => [$msg],
                ],
            ], 422);
        }

        // Handle uploaded signature
        $signaturePath = null;
        if ($request->hasFile('signature')) {
            $signaturePath = $request->file('signature')->store('mitc-docs', 'local');
        } elseif ($request->hasFile('signature_image')) {
            $signaturePath = $request->file('signature_image')->store('mitc-docs', 'local');
        } elseif ($existingMitc?->signature_image) {
            $signaturePath = $existingMitc->signature_image;
        }

        if (empty($signaturePath)) {
            throw ValidationException::withMessages([
                'signature' => ['Signature is required. Please upload your specimen signature image.'],
            ]);
        }

        $agreementText = null;
        if ($request->filled('agreement_text')) {
            $agreementText = trim((string) $request->input('agreement_text'));
        }

        if (empty($agreementText)) {
            $masterTemplate = Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();
            $agreementText = MitcHelper::replaceVariables($masterTemplate, [
                'name' => $fullName,
                'fatherName' => $fatherName,
                'dob' => $dob,
                'pan' => $panClean,
                'mobile' => $mobile,
                'email' => $email,
                'address' => $address,
                'date' => now()->format('d/m/Y'),
            ]);
        }

        $mitc = $existingMitc ?? new MitcProfile();
        $mitc->uuid = $mitc->uuid ?? (string) Str::uuid();
        $mitc->user_id = $user->id;
        $mitc->full_name = $fullName;
        $mitc->father_name = $fatherName;
        $mitc->date_of_birth = $dob;
        $mitc->mobile = $mobile;
        $mitc->email = $email;
        $mitc->pan_number = $panClean;
        $mitc->address = $address;
        $mitc->signature_image = $signaturePath;
        $mitc->agreement_preview_accepted = true;
        $mitc->privacy_policy_accepted = true;
        $mitc->declaration_accepted_at = now();
        $mitc->verification_status = 'pending';
        $mitc->verified_at = null;
        $mitc->rejection_reason = null;
        $mitc->ip_address = $request->ip();
        $mitc->user_agent = substr((string) $request->userAgent(), 0, 500);
        $mitc->save();

        if ($agreementText) {
            Setting::set('mitc_agreement_user_' . $mitc->id, $agreementText);
        }

        $refId = 'WM-MITC-' . str_pad((string) $mitc->id, 6, '0', STR_PAD_LEFT);

        ClientNotification::create([
            'user_id' => $user->id,
            'title' => 'MITC Agreement Submitted',
            'message' => "Your MITC compliance agreement ({$refId}) has been successfully submitted and is under review.",
            'type' => 'mitc_submission',
            'is_read' => false,
            'action_url' => '/client/mitc',
        ]);

        AdminNotification::create([
            'type' => 'mitc_submission',
            'title' => 'Client MITC Submitted',
            'message' => "Client {$user->name} ({$user->email}) submitted MITC agreement for compliance verification.",
            'data' => [
                'mitc_profile_id' => $mitc->id,
                'user_id' => $user->id,
                'reference_id' => $refId,
            ],
            'link' => 'mitc-profiles/show/' . secure_id($mitc->id),
            'user_id' => $user->id,
            'is_read' => false,
        ]);

        $pdfInfo = null;
        try {
            $pdfInfo = app(MitcAgreementPdfService::class)->generateAndSave($mitc, true);
        } catch (\Throwable $e) {
            Log::warning('Error pre-generating MITC agreement PDF on submit: ' . $e->getMessage());
        }

        $directPdfUrl = $pdfInfo['download_url'] ?? url('api/client/mitc/document/agreement-pdf');

        return ApiResponse::success([
            'profile' => $mitc,
            'reference_id' => $refId,
            'download_url' => $directPdfUrl,
            'file_url' => $directPdfUrl,
            'agreement_pdf_url' => $directPdfUrl,
            'agreement_document' => $pdfInfo['relative_path'] ?? $mitc->agreement_document,
            'agreement_document_name' => $pdfInfo['file_name'] ?? null,
        ], 'MITC Agreement submitted successfully! Our compliance desk will review it shortly.');
    }

    /**
     * Generate and save agreement PDF into public storage folder ('agreements/'),
     * then return direct public URL or stream file download.
     */
    public function downloadMitcAgreement(Request $request)
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();
        if (! $user) {
            $token = $request->query('token') ?? $request->query('client_token') ?? $request->header('X-Client-Token') ?? $request->cookie('client_token');
            if (! $token && $request->bearerToken()) {
                $token = $request->bearerToken();
            }
            if ($token) {
                $cachedId = Cache::get('client_token_'.$token);
                $user = $cachedId ? User::find($cachedId) : User::where('remember_token', $token)->first();
            }
        }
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

        $mitc = $user->mitcProfile ?? MitcProfile::where('user_id', $user->id)->orWhere('email', $user->email)->latest()->first();
        if (! $mitc) {
            return response()->json(['message' => 'No MITC profile found for this account.'], 404);
        }

        $force = $request->query('force') === '1' || $request->query('regenerate') === '1';
        $pdfInfo = app(MitcAgreementPdfService::class)->generateAndSave($mitc, $force);

        if ($request->query('preview') === '1' || $request->query('view') === 'preview') {
            $brandName = Setting::get('site_name') ?: Setting::get('company_name', 'Worth Market Research');

            $pdfService = app(MitcAgreementPdfService::class);
            $sigBase64 = $pdfService->resolveSignatureBase64($mitc);
            $logoBase64 = $pdfService->resolveLogoBase64();

            $pdfHtml = view('pdf.mitc-agreement', [
                'profile' => $mitc,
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

        if ($request->query('download') === '1' && file_exists($pdfInfo['storage_path'])) {
            return response()->download($pdfInfo['storage_path'], $pdfInfo['file_name'], [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'attachment; filename="' . $pdfInfo['file_name'] . '"',
                'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
            ]);
        }

        $identifier = $mitc->uuid ?: secure_id($mitc->id) ?: (string) $mitc->id;
        $expires = now()->addDays(365)->timestamp;
        $signedToken = hash_hmac('sha256', $mitc->id . '|agreement-pdf|' . $expires, config('app.key'));
        $signedPreviewUrl = url("api/admin/mitc-profiles/{$identifier}/agreement-pdf?token={$signedToken}&expires={$expires}&preview=1");
        $signedDownloadUrl = url("api/admin/mitc-profiles/{$identifier}/agreement-pdf?token={$signedToken}&expires={$expires}&download=1");

        if ($request->expectsJson() || $request->query('json') === '1' || $request->isMethod('post')) {
            return ApiResponse::success([
                'download_url' => $signedDownloadUrl ?: $pdfInfo['download_url'],
                'file_url' => $pdfInfo['file_url'],
                'preview_url' => $signedPreviewUrl,
                'signed_preview_url' => $signedPreviewUrl,
                'signed_download_url' => $signedDownloadUrl,
                'api_download_url' => $signedDownloadUrl ?: url('api/client/mitc/download-agreement?download=1'),
                'file_name' => $pdfInfo['file_name'],
                'file_path' => $pdfInfo['relative_path'],
                'size_bytes' => $pdfInfo['size_bytes'],
            ], 'Agreement PDF ready for download.');
        }

        if (file_exists($pdfInfo['storage_path'])) {
            return response()->download($pdfInfo['storage_path'], $pdfInfo['file_name'], [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'attachment; filename="' . $pdfInfo['file_name'] . '"',
                'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
            ]);
        }

        return redirect()->away($pdfInfo['download_url']);
    }

    /**
     * Stream client's MITC signature or agreement document.
     */
    public function mitcDocument(Request $request, string $type)
    {
        /** @var User|null $user */
        $user = Auth::guard('web')->user();
        if (! $user) {
            $token = $request->query('token') ?? $request->query('client_token') ?? $request->header('X-Client-Token') ?? $request->cookie('client_token');
            if (! $token && $request->bearerToken()) {
                $token = $request->bearerToken();
            }
            if ($token) {
                $cachedId = Cache::get('client_token_'.$token);
                $user = $cachedId ? User::find($cachedId) : User::where('remember_token', $token)->first();
            }
        }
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

        $mitc = $user->mitcProfile ?? MitcProfile::where('user_id', $user->id)->orWhere('email', $user->email)->latest()->first();
        if (! $mitc) {
            return response()->json(['message' => 'No MITC profile found for this account.'], 404);
        }

        $path = match ($type) {
            'signature', 'signature-doc', 'signature_image' => $mitc->signature_image,
            'agreement', 'agreement-doc', 'agreement_document' => $mitc->agreement_document,
            default => null,
        };

        $isDownload = $request->query('download') === '1';
        $isPreview = $request->query('preview') === '1' || $request->query('view') === 'preview' || $request->query('view') === 'html' || $type === 'agreement-preview';

        // 1. If HTML / Webview preview is requested (and not download), always render the responsive HTML preview
        if (! $isDownload && $isPreview && in_array($type, ['agreement', 'agreement-doc', 'agreement_document', 'agreement-pdf', 'agreement-preview'])) {
            $brandName = Setting::get('site_name') ?: Setting::get('company_name', 'Worth Market Research');
            $pdfService = app(MitcAgreementPdfService::class);
            $sigBase64 = $pdfService->resolveSignatureBase64($mitc);
            $logoBase64 = $pdfService->resolveLogoBase64();

            $pdfHtml = view('pdf.mitc-agreement', [
                'profile' => $mitc,
                'brandName' => $brandName,
                'logoBase64' => $logoBase64,
                'sigBase64' => $sigBase64,
                'isPdf' => false,
            ])->render();

            return response($pdfHtml, 200, [
                'Content-Type' => 'text/html; charset=UTF-8',
                'Cache-Control' => 'no-store, no-cache, must-revalidate',
            ]);
        }

        if (in_array($type, ['agreement', 'agreement-doc', 'agreement_document', 'agreement-pdf', 'agreement-preview'])) {
            $forceRegenerate = $request->query('force') === '1' || $request->query('regenerate') === '1';
            $pdfInfo = app(MitcAgreementPdfService::class)->generateAndSave($mitc, $forceRegenerate);

            if ($request->expectsJson() || $request->query('json') === '1') {
                return ApiResponse::success([
                    'download_url' => $pdfInfo['download_url'],
                    'file_url' => $pdfInfo['file_url'],
                    'file_name' => $pdfInfo['file_name'],
                    'file_path' => $pdfInfo['relative_path'],
                    'size_bytes' => $pdfInfo['size_bytes'],
                ], 'Agreement PDF ready for download.');
            }

            if ($isDownload) {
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
                $sigBase64 = $pdfService->resolveSignatureBase64($mitc);
                $logoBase64 = $pdfService->resolveLogoBase64();

                $pdfHtml = view('pdf.mitc-agreement', [
                    'profile' => $mitc,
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

        if ($request->query('download') === '1') {
            return response()->download($fullPath, basename($fullPath), [
                'Content-Type' => $mime,
                'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
            ]);
        }

        return response()->file($fullPath, [
            'Content-Type' => $mime,
            'Cache-Control' => 'no-store, no-cache, must-revalidate, private, max-age=0',
        ]);
    }
}
