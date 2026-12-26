<?php

namespace App\Http\Controllers;

use App\Models\Admin;
use App\Models\User;
use App\Services\SiteDataService;
use App\Support\MitcHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\View\View;

class PublicController extends Controller
{
    public function __construct(
        protected SiteDataService $siteData
    ) {}

    /**
     * Display the public homepage.
     */
    public function home(): View
    {
        return view('pages.home', [
            'flagshipServices' => $this->siteData->getFlagshipServices(),
            'content' => $this->siteData->getHomeContent(),
        ]);
    }

    /**
     * Display the About Us page.
     */
    public function about(): View
    {
        return view('pages.about');
    }

    /**
     * Display the unified Services page for any active ServiceCategory slug.
     */
    public function services(?string $slug = null): View
    {
        $pageData = $this->siteData->getServiceCategoryPageData($slug);
        if (!$pageData) {
            abort(404);
        }

        return view('pages.services', $pageData);
    }

    /**
     * Legacy route handler for /services/for-trader -> renders unified Services page without redirecting.
     */
    public function servicesTrader(): View
    {
        $pageData = $this->siteData->getServiceCategoryPageData('for-trader')
            ?? $this->siteData->getServiceCategoryPageData(null);

        if (!$pageData) {
            abort(404);
        }

        return view('pages.services', $pageData);
    }

    /**
     * Legacy route handler for /services/for-investor -> renders unified Services page without redirecting.
     */
    public function servicesInvestor(): View
    {
        $pageData = $this->siteData->getServiceCategoryPageData('for-investor');
        if (!$pageData) {
            $categories = $this->siteData->getActiveServiceCategories();
            $fallbackSlug = $categories[1]['slug'] ?? ($categories[0]['slug'] ?? null);
            if ($fallbackSlug) {
                $pageData = $this->siteData->getServiceCategoryPageData($fallbackSlug);
            }
        }

        if (!$pageData) {
            abort(404);
        }

        return view('pages.services', $pageData);
    }

    /**
     * Display the Pricing & Plans page.
     */
    public function pricing(): View
    {
        $pricingPayload = $this->siteData->getPricingPageData();

        return view('pages.pricing', [
            'categories' => $pricingPayload['categories'],
            'pricingData' => $pricingPayload['pricingData'],
        ]);
    }

    /**
     * Display the Payments page with bank transfer & UPI QR.
     */
    public function payments(Request $request): View
    {
        return view('pages.payments', [
            'selectedService' => $request->query('service'),
            'selectedPlan' => $request->query('plan'),
        ]);
    }

    /**
     * Display the Market Research & Intelligence page.
     */
    public function research(): View
    {
        $articles = \App\Models\BlogPost::whereIn('status', ['active', 'published'])
            ->with(['category', 'author'])
            ->orderByDesc('published_at')
            ->orderByDesc('created_at')
            ->get();

        return view('pages.research', [
            'articles' => $articles,
        ]);
    }

    /**
     * Render a single legal/regulatory policy card view.
     */
    public function renderLegalView(string $slug): View
    {
        // Check if page exists in DB with inactive status -> 404
        $isInactive = \App\Models\LegalPage::where('slug', $slug)
            ->whereNotIn('status', ['active', 'published'])
            ->exists();

        if ($isInactive) {
            abort(404);
        }

        $sections = $this->siteData->getRegulatorySections();

        // Check if page exists in DB (active/published)
        $dbPage = \App\Models\LegalPage::whereIn('status', ['active', 'published'])
            ->where('slug', $slug)
            ->first();

        if ($dbPage) {
            $activeSection = [
                'id' => $dbPage->slug,
                'title' => $dbPage->title,
                'content' => $dbPage->content,
                'paragraphs' => array_filter(array_map('trim', explode("\n\n", strip_tags(str_replace(['</p>', '<br>', '<br/>', '<br />'], "\n\n", $dbPage->content))))),
            ];
            $existingIndex = collect($sections)->search(fn ($s) => ($s['id'] ?? '') === $slug);
            if ($existingIndex !== false) {
                $sections[$existingIndex] = $activeSection;
            } else {
                $sections[] = $activeSection;
            }
        } else {
            $activeSection = collect($sections)->firstWhere('id', $slug);
        }

        if (!$activeSection) {
            abort(404);
        }

        return view('pages.regulatory', [
            'regulatorySections' => $sections,
            'activeSlug' => $slug,
            'activeSection' => $activeSection,
        ]);
    }

    public function privacyPolicy(): View
    {
        return $this->renderLegalView('privacy-policy');
    }

    public function disclaimer(): View
    {
        return $this->renderLegalView('disclaimer');
    }

    public function refundPolicy(): View
    {
        return $this->renderLegalView('refund-policy');
    }

    public function termsAndConditions(): View
    {
        return $this->renderLegalView('terms-and-conditions');
    }

    public function disclosure(): View
    {
        return $this->renderLegalView('disclosure');
    }

    public function investorCharter(): View
    {
        return $this->renderLegalView('investor-charter');
    }

    public function complaintsStatus(): View
    {
        return $this->renderLegalView('complaints-status');
    }

    public function grievanceRedressal(): View
    {
        return $this->renderLegalView('grievance-redressal');
    }

    public function standardWarning(): View
    {
        return $this->renderLegalView('standard-warning');
    }

    /**
     * Display a dynamic legal page by slug.
     */
    public function legalPage(string $slug): View|RedirectResponse
    {
        if ($slug === 'return-policy') return redirect('/refund-policy', 301);
        if ($slug === 'terms' || $slug === 'terms-conditions' || $slug === 'terms-of-service') return redirect('/terms-and-conditions', 301);

        $isInactive = \App\Models\LegalPage::where('slug', $slug)
            ->whereNotIn('status', ['active', 'published'])
            ->exists();
        if ($isInactive) {
            abort(404);
        }

        $sections = $this->siteData->getRegulatorySections();
        $hasSection = collect($sections)->firstWhere('id', $slug);
        $dbPage = \App\Models\LegalPage::whereIn('status', ['active', 'published'])->where('slug', $slug)->first();

        if (!$hasSection && !$dbPage) {
            abort(404);
        }

        return $this->renderLegalView($slug);
    }

    /**
     * Display the Contact Us page.
     */
    public function contact(): View
    {
        return view('pages.contact');
    }

    /**
     * Display the Client Portal Login page.
     */
    public function login(): View
    {
        return view('pages.login');
    }

    /**
     * Display the SEBI-compliant Client KYC Onboarding page.
     * Public page always renders the public website form.
     */
    public function kyc(Request $request): Response|View
    {
        $pendingDigioState = null;

        if (! $request->boolean('edit')) {
            $authUser = auth()->guard('web')->user();
            $kyc = $authUser?->kycProfile
                ?? ($authUser ? \App\Models\KycProfile::where('user_id', $authUser->id)->latest('id')->first() : null)
                ?? (session('pending_kyc_id') ? \App\Models\KycProfile::find(session('pending_kyc_id')) : null);

            if ($kyc && ($kyc->digio_request_id || $kyc->verification_status === 'verified')) {
                $pendingDigioState = [
                    'kyc_id' => $kyc->id,
                    'referenceId' => 'WM-KYC-' . str_pad((string) $kyc->id, 6, '0', STR_PAD_LEFT),
                    'applicantName' => $kyc->full_name ?: ($kyc->user?->name ?? 'Valued Client'),
                    'verification_status' => $kyc->verification_status,
                    'video_template_configured' => ! empty(config('services.digio.video_template_name')),
                    'digio' => [
                        'request_id' => $kyc->digio_request_id,
                        'customer_identifier' => $kyc->digio_customer_identifier ?: ($kyc->email ?: $kyc->phone),
                        'access_token' => $kyc->digio_access_token,
                        'workflow_url' => $kyc->digio_workflow_url,
                        'environment' => config('services.digio.environment', 'production'),
                    ],
                ];
            }
        }

        return response()->view('pages.kyc', compact('pendingDigioState'))
            ->header('Cache-Control', 'no-cache, no-store, max-age=0, must-revalidate')
            ->header('Pragma', 'no-cache')
            ->header('Expires', 'Sun, 02 Jan 1990 00:00:00 GMT');
    }

    /**
     * Display the Most Important Terms & Conditions (MITC) page.
     * Public page always renders the public website form.
     */
    public function mitc(Request $request): View
    {
        $isInactive = \Illuminate\Support\Facades\Schema::hasTable('legal_pages')
            && \App\Models\LegalPage::where('slug', 'mitc')
                ->whereNotIn('status', ['active', 'published'])
                ->exists();
        if ($isInactive) {
            abort(404);
        }

        $user = auth()->user();
        $userMitc = null;
        if ($user) {
            $userMitc = \App\Models\MitcProfile::where('user_id', $user->id)->latest()->first();
        } elseif ($request->filled('email')) {
            $userMitc = \App\Models\MitcProfile::where('email', $request->query('email'))->latest()->first();
        }
        $userAgreement = $userMitc?->agreement;
        $mitcTemplate = \App\Models\Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();

        return view('pages.mitc', compact('userMitc', 'userAgreement', 'user', 'mitcTemplate'));
    }

    /**
     * Display the Regulatory & Mandatory Disclosures page.
     */
    public function regulatory(Request $request): View
    {
        $sections = $this->siteData->getRegulatorySections();
        if (empty($sections)) {
            abort(404);
        }

        $slug = $request->query('section');
        if (!empty($slug)) {
            $isInactive = \App\Models\LegalPage::where('slug', $slug)
                ->whereNotIn('status', ['active', 'published'])
                ->exists();
            if ($isInactive) {
                $firstActive = $sections[0]['id'] ?? 'disclosure';
                return redirect('/regulatory?section=' . $firstActive);
            }
        } else {
            $slug = $sections[0]['id'] ?? 'disclosure';
        }

        return $this->renderLegalView($slug);
    }

    /**
     * Stream the SEBI Research Analyst certificate PDF inline in a new browser tab.
     */
    public function viewCertificate()
    {
        $candidates = [
            public_path('certificate'),
            base_path('../public_html/certificate'),
            public_path('certificate.pdf'),
            base_path('../public_html/certificate.pdf'),
        ];

        $filePath = null;
        foreach ($candidates as $candidate) {
            if (is_file($candidate)) {
                $filePath = $candidate;
                break;
            }
            if (is_dir($candidate)) {
                $pdfs = glob($candidate . DIRECTORY_SEPARATOR . '*.pdf') ?: [];
                if (! empty($pdfs)) {
                    $filePath = $pdfs[0];
                    break;
                }
                $allFiles = array_values(array_filter(glob($candidate . DIRECTORY_SEPARATOR . '*') ?: [], 'is_file'));
                if (! empty($allFiles)) {
                    $filePath = $allFiles[0];
                    break;
                }
            }
        }

        if (! $filePath || ! is_file($filePath)) {
            abort(404, 'Certificate PDF not found.');
        }

        return response()->file($filePath, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="' . basename($filePath) . '"',
        ]);
    }

    /**
     * Handle Contact Us inquiry form submission.
     */
    public function submitContact(Request $request): JsonResponse|RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'digits:10'],
            'subject' => ['nullable', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
        ], [
            'phone.digits' => 'Mobile number must be exactly 10 digits.',
        ]);

        $inquiry = \App\Models\ContactInquiry::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'],
            'subject' => $validated['subject'] ?? 'General Website Inquiry',
            'message' => $validated['message'],
            'status' => 'new',
        ]);

        $msg = 'Thank you! Your inquiry has been securely registered. Our team will connect with you momentarily.';

        if ($request->expectsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'message' => $msg,
                'uuid' => $inquiry->uuid,
            ]);
        }

        return back()->with('success', $msg);
    }

    /**
     * Look up an in-progress KYC profile by email or mobile number.
     */
    public function lookupKycProgress(Request $request): JsonResponse
    {
        $email = strtolower(trim((string) $request->input('email', '')));
        $rawPhone = preg_replace('/\D/', '', (string) $request->input('mobile', $request->input('phone', '')));
        $phone = strlen($rawPhone) >= 10 ? substr($rawPhone, -10) : $rawPhone;

        if ($email === '' && $phone === '') {
            return response()->json(['success' => true, 'found' => false]);
        }

        $kyc = \App\Models\KycProfile::query()
            ->where(function ($q) use ($email, $phone) {
                if ($email !== '') {
                    $q->where('email', $email);
                }
                if ($phone !== '') {
                    $variants = [$phone, '+91' . $phone, '91' . $phone, '0' . $phone];
                    if ($email !== '') {
                        $q->orWhereIn('phone', $variants);
                    } else {
                        $q->whereIn('phone', $variants);
                    }
                }
            })
            ->latest('id')
            ->first();

        if (! $kyc) {
            return response()->json(['success' => true, 'found' => false]);
        }

        return response()->json([
            'success' => true,
            'found' => true,
            'is_completed' => (bool) $kyc->is_completed,
            'verification_status' => $kyc->verification_status,
            'progress_step' => max(1, min(5, (int) ($kyc->progress_step ?: 1))),
            'is_kvl_verified' => (bool) $kyc->is_kvl_verified,
            'is_video_verified' => (bool) $kyc->is_video_verified,
            'referenceId' => 'WM-KYC-' . str_pad((string) $kyc->id, 6, '0', STR_PAD_LEFT),
            'profile' => [
                'id' => $kyc->id,
                'fullName' => $kyc->full_name,
                'fatherSpouseName' => $kyc->father_name,
                'motherName' => $kyc->mother_name,
                'dob' => $kyc->date_of_birth ? $kyc->date_of_birth->format('Y-m-d') : '',
                'gender' => $kyc->gender,
                'maritalStatus' => $kyc->marital_status,
                'email' => $kyc->email,
                'kra_email' => $kyc->kra_email ?: $kyc->email,
                'mobile' => $kyc->phone,
                'ip_address' => $kyc->ip_address,
                'pan' => $kyc->pan_number,
                'aadhaar' => $kyc->aadhaar_number,
                'address1' => $kyc->address,
                'address2' => $kyc->address_line2,
                'city' => $kyc->city,
                'state' => $kyc->state,
                'pincode' => $kyc->pincode,
                'country' => $kyc->country ?: 'India',
                'occupation' => $kyc->occupation,
                'income_range' => $kyc->income_range,
                'experience' => $kyc->experience,
                'is_pep' => $kyc->is_pep ? 'Yes' : 'No',
            ],
        ]);
    }

    /**
     * Save KYC progress step-by-step into the database on Continue/Next.
     */
    public function saveKycStep(Request $request): JsonResponse
    {
        $step = max(1, min(5, (int) $request->input('step', 1)));
        $email = strtolower(trim((string) $request->input('email', '')));
        $rawPhone = preg_replace('/\D/', '', (string) $request->input('mobile', $request->input('phone', '')));
        $phone = strlen($rawPhone) >= 10 ? substr($rawPhone, -10) : $rawPhone;

        if ($email === '' && $phone === '') {
            return response()->json([
                'success' => false,
                'message' => 'Email or mobile number is required to save progress.',
            ], 422);
        }

        $user = null;
        if ($email !== '') {
            $user = \App\Models\User::where('email', $email)->first();
        }
        if (! $user && $phone !== '') {
            $user = \App\Models\User::whereIn('phone', [$phone, '+91' . $phone, '91' . $phone, '0' . $phone])->first();
        }

        $fullName = trim((string) $request->input('fullName', $request->input('name', '')));
        $generatedPassword = null;
        if (! $user) {
            $generatedPassword = 'WM' . sprintf('%06d', random_int(0, 999999));
            $user = \App\Models\User::create([
                'name' => $fullName ?: 'KYC Applicant',
                'email' => $email !== '' ? $email : ($phone . '@kyc.local'),
                'phone' => $phone !== '' ? $phone : null,
                'password' => $generatedPassword,
                'status' => 'active',
            ]);
        } else {
            $userUpdates = [];
            if ($fullName !== '' && ($user->name === 'KYC Applicant' || empty($user->name))) {
                $userUpdates['name'] = $fullName;
            }
            if ($email !== '' && str_ends_with((string) $user->email, '@kyc.local')) {
                $userUpdates['email'] = $email;
            }
            if ($phone !== '' && empty($user->phone)) {
                $userUpdates['phone'] = $phone;
            }
            if (! empty($userUpdates)) {
                $user->update($userUpdates);
            }
        }

        $existingKyc = \App\Models\KycProfile::where('user_id', $user->id)->first();
        $nextProgress = max((int) ($existingKyc?->progress_step ?? 1), min(5, $step + 1));

        $payload = [
            'progress_step' => $nextProgress,
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 500),
        ];

        if ($fullName !== '') $payload['full_name'] = $fullName;
        if ($email !== '') $payload['email'] = $email;
        if ($phone !== '') $payload['phone'] = $phone;
        if ($request->filled('dob')) $payload['date_of_birth'] = $request->input('dob');
        if ($request->filled('pan')) {
            $payload['pan_number'] = strtoupper(trim((string) $request->input('pan')));
        }

        // Step 2: PAN + DOB validation & CVL KRA fetch (mocked until live CVL KRA API is plugged)
        if ($step === 2) {
            $pan = strtoupper(trim((string) $request->input('pan', $existingKyc?->pan_number ?? '')));
            $dob = trim((string) $request->input('dob', $existingKyc?->date_of_birth?->format('Y-m-d') ?? ''));

            if (! preg_match('/^[A-Z]{5}[0-9]{4}[A-Z]$/', $pan)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Please enter a valid 10-character PAN number (e.g. ABCDE1234F).',
                ], 422);
            }
            if ($dob === '') {
                return response()->json([
                    'success' => false,
                    'message' => 'Date of birth is required for KRA validation.',
                ], 422);
            }

            $kraEmail = strtolower(trim((string) $request->input('kra_email', '')))
                ?: ($existingKyc?->kra_email ?: $email ?: $user->email);
            $kraFullName = $fullName !== '' ? $fullName : ($existingKyc?->full_name ?: $user->name);
            $fallbackKra = [
                'source' => 'CVL_KRA_MOCK',
                'validated_at' => now()->toIso8601String(),
                'pan_number' => $pan,
                'date_of_birth' => $dob,
                'full_name' => $kraFullName,
                'father_name' => $existingKyc?->father_name ?: 'KRA Verified Guardian',
                'gender' => $existingKyc?->gender ?: 'Male',
                'kra_email' => $kraEmail,
                'mobile' => $phone !== '' ? $phone : ($existingKyc?->phone ?: $user->phone),
                'address' => $existingKyc?->address ?: '101, KRA Verified Residency, MG Road',
                'city' => $existingKyc?->city ?: 'Mumbai',
                'state' => $existingKyc?->state ?: 'Maharashtra',
                'pincode' => $existingKyc?->pincode ?: '400001',
                'country' => 'India',
                'kyc_status' => 'KRA_VALIDATED',
            ];

            $cvlService = app(\App\Services\CvlKraService::class);
            if ($cvlService->isEnabled()) {
                try {
                    $kraPayload = $cvlService->fetchAndNormalizePanDetails($pan, $dob, $fallbackKra);
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::error('CVL KRA Step 2 failed: ' . $e->getMessage());
                    return response()->json([
                        'success' => false,
                        'message' => 'CVL KRA verification failed: ' . $e->getMessage(),
                    ], 422);
                }
            } else {
                $kraPayload = $fallbackKra;
            }

            if (! empty($kraPayload['full_name'])) {
                $payload['full_name'] = $kraPayload['full_name'];
            }
            $payload['pan_number'] = $pan;
            $payload['date_of_birth'] = $dob;
            $payload['father_name'] = $kraPayload['father_name'];
            $payload['gender'] = $kraPayload['gender'];
            $payload['kra_email'] = $kraPayload['kra_email'] ?: $kraEmail;
            $payload['address'] = $kraPayload['address'];
            $payload['city'] = $kraPayload['city'];
            $payload['state'] = $kraPayload['state'];
            $payload['pincode'] = $kraPayload['pincode'];
            $payload['country'] = $kraPayload['country'] ?: 'India';
            $payload['is_kvl_verified'] = true;
            $payload['kra_payload'] = $kraPayload;
        }

        if (! $existingKyc) {
            $payload['verification_status'] = 'pending';
        }

        $kyc = \App\Models\KycProfile::updateOrCreate(
            ['user_id' => $user->id],
            $payload
        );

        $emailsSentTo = [];
        $mitcRefId = null;

        // Step 3 -> Step 4: Save MITC consent, generate MITC Agreement & send Welcome + MITC emails
        if ($step === 3) {
            $kyc->forceFill([
                'declaration_accepted' => true,
                'declaration_accepted_at' => now(),
                'is_kvl_verified' => true,
                'progress_step' => max((int) $kyc->progress_step, 4),
            ])->save();

            $mitcAddress = implode(', ', array_filter([
                $kyc->address,
                $kyc->city,
                $kyc->state,
                $kyc->pincode,
                $kyc->country ?: 'India',
            ]));

            $mitc = \App\Models\MitcProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'full_name' => $kyc->full_name ?: $user->name,
                    'father_name' => $kyc->father_name,
                    'date_of_birth' => $kyc->date_of_birth,
                    'mobile' => $kyc->phone ?: $user->phone,
                    'email' => $kyc->email ?: $user->email,
                    'pan_number' => $kyc->pan_number,
                    'address' => $mitcAddress ?: 'India',
                    'agreement_preview_accepted' => true,
                    'privacy_policy_accepted' => true,
                    'declaration_accepted_at' => now(),
                    'verification_status' => 'verified',
                    'verified_at' => now(),
                    'ip_address' => $request->ip(),
                    'user_agent' => substr((string) $request->userAgent(), 0, 500),
                ]
            );
            $mitcRefId = 'WM-MITC-' . str_pad((string) $mitc->id, 6, '0', STR_PAD_LEFT);

            $pdfPath = null;
            $pdfName = 'MITC_Agreement_' . $mitc->id . '.pdf';
            try {
                $generatedPdf = app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($mitc);
                if (! empty($generatedPdf['full_path']) && file_exists($generatedPdf['full_path'])) {
                    $pdfPath = $generatedPdf['full_path'];
                    $pdfName = $generatedPdf['filename'] ?? $pdfName;
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('MITC PDF generation skipped: ' . $e->getMessage());
            }

            if (! $kyc->completion_emails_sent_at) {
                $existingPass = (string) ($user->password ?? '');
                if ($generatedPassword !== null) {
                    $plainPassword = $generatedPassword;
                } elseif (preg_match('/^WM\d{6}$/', $existingPass)) {
                    $plainPassword = $existingPass;
                } else {
                    $plainPassword = 'WM' . sprintf('%06d', random_int(0, 999999));
                    $user->forceFill(['password' => $plainPassword])->save();
                }
                $authMailer = app(\App\Services\AuthEmailService::class);
                $primaryEmail = strtolower(trim((string) ($kyc->email ?: $user->email)));
                $kraEmail = strtolower(trim((string) ($kyc->kra_email ?? '')));

                if ($primaryEmail !== '' && filter_var($primaryEmail, FILTER_VALIDATE_EMAIL)) {
                    $authMailer->sendWelcomeClient(
                        user: $user,
                        generatedPassword: $plainPassword,
                        loginUrl: url('/client/login'),
                        agreementPdfPath: $pdfPath,
                        agreementPdfName: $pdfName,
                        clientDisplayName: $kyc->full_name ?: $user->name
                    );
                    $emailsSentTo[] = $primaryEmail;
                }

                if ($kraEmail !== '' && $kraEmail !== $primaryEmail && filter_var($kraEmail, FILTER_VALIDATE_EMAIL)) {
                    $kraCloneUser = clone $user;
                    $kraCloneUser->email = $kraEmail;
                    $authMailer->sendWelcomeClient(
                        user: $kraCloneUser,
                        generatedPassword: $plainPassword,
                        loginUrl: url('/client/login'),
                        agreementPdfPath: $pdfPath,
                        agreementPdfName: $pdfName,
                        clientDisplayName: $kyc->full_name ?: $user->name
                    );
                    $emailsSentTo[] = $kraEmail;
                }

                $kyc->forceFill(['completion_emails_sent_at' => now()])->save();
            }
        }

        $refId = 'WM-KYC-' . str_pad((string) $kyc->id, 6, '0', STR_PAD_LEFT);

        return response()->json([
            'success' => true,
            'kyc_id' => $kyc->id,
            'progress_step' => (int) $kyc->progress_step,
            'is_kvl_verified' => (bool) $kyc->is_kvl_verified,
            'is_video_verified' => (bool) $kyc->is_video_verified,
            'referenceId' => $refId,
            'mitc_reference_id' => $mitcRefId,
            'emails_sent_to' => $emailsSentTo,
            'applicantName' => $kyc->full_name ?: $user->name,
            'kra_data' => [
                'fullName' => $kyc->full_name,
                'fatherSpouseName' => $kyc->father_name,
                'dob' => $kyc->date_of_birth ? $kyc->date_of_birth->format('Y-m-d') : '',
                'gender' => $kyc->gender,
                'pan' => $kyc->pan_number,
                'email' => $kyc->email,
                'kra_email' => $kyc->kra_email ?: $kyc->email,
                'mobile' => $kyc->phone,
                'address1' => $kyc->address,
                'city' => $kyc->city,
                'state' => $kyc->state,
                'pincode' => $kyc->pincode,
                'country' => $kyc->country ?: 'India',
                'ip_address' => $kyc->ip_address,
            ],
        ]);
    }

    /**
     * Step 5: Upload manual video verification recording and finalize KYC.
     */
    public function uploadKycVideo(Request $request): JsonResponse
    {
        $kycId = (int) $request->input('kyc_id', 0);
        $email = strtolower(trim((string) $request->input('email', '')));
        $rawPhone = preg_replace('/\D/', '', (string) $request->input('mobile', $request->input('phone', '')));
        $phone = strlen($rawPhone) >= 10 ? substr($rawPhone, -10) : $rawPhone;

        $kyc = null;
        if ($kycId > 0) {
            $kyc = \App\Models\KycProfile::find($kycId);
        }
        if (! $kyc && $email !== '') {
            $kyc = \App\Models\KycProfile::where('email', $email)->latest('id')->first();
        }
        if (! $kyc && $phone !== '') {
            $kyc = \App\Models\KycProfile::whereIn('phone', [$phone, '+91' . $phone, '91' . $phone, '0' . $phone])->latest('id')->first();
        }

        if (! $kyc) {
            return response()->json([
                'success' => false,
                'message' => 'KYC record not found. Please complete earlier steps first.',
            ], 404);
        }

        $storedPath = null;
        if ($request->hasFile('video')) {
            $file = $request->file('video');
            $storedPath = $file->store('kyc-videos', 'public');
        } elseif ($request->boolean('mock_video')) {
            $mockName = 'kyc-videos/mock_verification_' . $kyc->id . '.webm';
            \Illuminate\Support\Facades\Storage::disk('public')->put($mockName, 'MOCK_WEBM_VIDEO_VERIFICATION');
            $storedPath = $mockName;
        } else {
            return response()->json([
                'success' => false,
                'message' => 'Please record and attach your verification video before submitting.',
            ], 422);
        }

        $kyc->forceFill([
            'video_verification_path' => $storedPath,
            'digio_video_media_path' => $storedPath,
            'digio_video_status' => 'completed',
            'digio_video_verified_at' => now(),
            'is_video_verified' => true,
            'progress_step' => 5,
            'is_completed' => true,
        ])->save();

        return response()->json([
            'success' => true,
            'kyc_id' => $kyc->id,
            'progress_step' => 5,
            'is_kvl_verified' => (bool) $kyc->is_kvl_verified,
            'is_video_verified' => true,
            'is_completed' => true,
            'applicantName' => $kyc->full_name ?: ($kyc->user?->name ?? 'Valued Client'),
            'referenceId' => 'WM-KYC-' . str_pad((string) $kyc->id, 6, '0', STR_PAD_LEFT),
            'message' => 'Video verification uploaded and KYC completed successfully.',
        ]);
    }

    /**
     * Handle SEBI-compliant Client KYC Onboarding submission.
     */
    public function submitKyc(Request $request): JsonResponse|RedirectResponse
    {
        $originalPhone = trim((string) $request->input('mobile', $request->input('phone', '')));

        if ($request->has('mobile')) {
            $digits = preg_replace('/\D/', '', (string) $request->input('mobile'));
            if (strlen($digits) >= 10) {
                $request->merge(['mobile' => substr($digits, -10)]);
            }
        }
        if ($request->has('phone')) {
            $digits = preg_replace('/\D/', '', (string) $request->input('phone'));
            if (strlen($digits) >= 10) {
                $request->merge(['phone' => substr($digits, -10)]);
            }
        }

        $nameRule = ['nullable', 'string', 'max:255', 'regex:/^[A-Za-z\s]+$/'];
        $panRule = ['nullable', 'string', 'regex:/^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/'];
        $aadhaarRule = ['nullable', 'string', 'max:30', function ($attribute, $value, $fail) {
            $digits = preg_replace('/\D/', '', (string) $value);
            if (strlen($digits) !== 12) {
                $fail('The Aadhaar number must be exactly 12 digits.');
            }
        }];

        $request->validate([
            'fullName' => ['required_without:name', 'string', 'max:255', 'regex:/^[A-Za-z\s]+$/'],
            'name' => $nameRule,
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'digits:10'],
            'mobile' => ['nullable', 'string', 'digits:10'],
            'fatherSpouseName' => $nameRule,
            'father_name' => $nameRule,
            'motherName' => $nameRule,
            'mother_name' => $nameRule,
            'dob' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'gender' => ['nullable', 'string', 'max:20'],
            'maritalStatus' => ['nullable', 'string', 'max:30'],
            'marital_status' => ['nullable', 'string', 'max:30'],
            'pan' => $panRule,
            'panNumber' => $panRule,
            'pan_number' => $panRule,
            'aadhaar' => $aadhaarRule,
            'aadhaarNumber' => $aadhaarRule,
            'aadhaar_number' => $aadhaarRule,
            'address' => ['nullable', 'string', 'max:1000'],
            'address1' => ['nullable', 'string', 'max:500'],
            'address2' => ['nullable', 'string', 'max:500'],
            'address_line2' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'string', 'max:12'],
            'country' => ['nullable', 'string', 'max:50'],
            'occupation' => ['nullable', 'string', 'max:100'],
            'income_range' => ['nullable', 'string', 'max:100'],
            'income' => ['nullable', 'string', 'max:100'],
            'annualIncome' => ['nullable', 'string', 'max:100'],
            'experience' => ['nullable', 'string', 'max:100'],
            'tradingExperience' => ['nullable', 'string', 'max:100'],
            'is_pep' => ['nullable'],
            'pep' => ['nullable'],
            'panDoc' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'pan_document' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'panBack' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'pan_back_image' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaarFront' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaar_front_image' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaarBack' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'aadhaar_back_image' => ['nullable', 'file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:10240'],
            'signature' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:10240'],
            'signature_image' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:10240'],
            'declaration4' => ['nullable'],
            'mitc_accepted' => ['nullable'],
        ], [
            'fullName.regex' => 'Full name must contain only letters and spaces (no special characters or numbers).',
            'name.regex' => 'Full name must contain only letters and spaces (no special characters or numbers).',
            'fatherSpouseName.regex' => "Father's / Spouse's name must contain only letters and spaces (no special characters or numbers).",
            'father_name.regex' => "Father's / Spouse's name must contain only letters and spaces (no special characters or numbers).",
            'motherName.regex' => "Mother's name must contain only letters and spaces (no special characters or numbers).",
            'mother_name.regex' => "Mother's name must contain only letters and spaces (no special characters or numbers).",
            'pan.regex' => 'PAN number must be 10 characters: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).',
            'panNumber.regex' => 'PAN number must be 10 characters: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).',
            'pan_number.regex' => 'PAN number must be 10 characters: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).',
            'phone.digits' => 'Mobile number must be exactly 10 digits.',
            'mobile.digits' => 'Mobile number must be exactly 10 digits.',
            'dob.before_or_equal' => 'You must be at least 18 years old to complete KYC verification.',
            'date_of_birth.before_or_equal' => 'You must be at least 18 years old to complete KYC verification.',
        ]);

        $fullName = trim((string) $request->input('fullName', $request->input('name', '')));
        if (empty($fullName)) {
            $fullName = 'Valued Client';
        }

        $email = strtolower(trim((string) $request->input('email', '')));
        $phone = !empty($originalPhone) ? $originalPhone : trim((string) $request->input('mobile', $request->input('phone', '')));

        /** @var \App\Models\User|null $authUser */
        $authUser = auth('web')->user();
        $actingAsAuthUser = $authUser && (empty($email) || strtolower((string) $authUser->email) === $email);

        // Check if an active KYC application already exists by email or phone
        $excludeKycId = ($actingAsAuthUser && $authUser?->kycProfile?->verification_status === 'rejected') ? $authUser->kycProfile->id : null;
        $excludeKycUserId = ($actingAsAuthUser && $authUser?->kycProfile?->verification_status === 'rejected') ? $authUser->id : null;
        $existingActiveKyc = \App\Services\KycProfileService::findExistingActiveKyc($email, $phone, $excludeKycId, $excludeKycUserId);
        $resumingPendingKyc = null;
        if ($existingActiveKyc) {
            if (in_array($existingActiveKyc->verification_status, ['verified', 'approved'], true)) {
                $msg = 'You have already submitted your KYC application. Please log in to your client portal for more information.';
                if ($request->expectsJson() || $request->ajax()) {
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
                return back()->withInput()->withErrors([
                    'already_submitted' => $msg,
                    'email' => $msg,
                    'phone' => $msg,
                    'mobile' => $msg,
                ]);
            }

            // Pending / under_review KYC: redirect straight to Digio verification if enabled
            $digioResume = app(\App\Services\DigioKycService::class)->resumePendingSession($existingActiveKyc);
            if ($digioResume && ! empty($digioResume['workflow_url'])) {
                $refId = 'WM-KYC-' . str_pad((string) $existingActiveKyc->id, 6, '0', STR_PAD_LEFT);
                $resumeMsg = 'Redirecting to complete your pending Digio KYC verification...';
                if ($request->expectsJson() || $request->ajax()) {
                    return response()->json([
                        'success' => true,
                        'resumed' => true,
                        'referenceId' => $refId,
                        'message' => $resumeMsg,
                        'applicantName' => $existingActiveKyc->full_name ?: $fullName,
                        'digio' => $digioResume,
                    ]);
                }

                return redirect()->away($digioResume['workflow_url']);
            }

            $resumingPendingKyc = $existingActiveKyc;
        }

        $currentKycId = $resumingPendingKyc?->id ?? ($actingAsAuthUser ? \App\Models\KycProfile::where('user_id', $authUser->id)->value('id') : null);
        $currentUserId = $resumingPendingKyc?->user_id ?? ($actingAsAuthUser ? $authUser->id : null);

        // Enforce unique email for KYC
        if (!empty($email)) {
            $emailKycConflict = \App\Models\KycProfile::where('email', $email)
                ->when($currentKycId, fn($q) => $q->where('id', '!=', $currentKycId))
                ->when(!$actingAsAuthUser, function ($q) use ($email) {
                    // If guest or different email, allow if matching existing single unverified user whose kyc is being resubmitted
                    $matchedUser = \App\Models\User::where('email', $email)->first();
                    if ($matchedUser) {
                        $q->where('user_id', '!=', $matchedUser->id);
                    }
                })
                ->exists();

            $emailUserConflict = false;
            if (!$actingAsAuthUser) {
                // If guest or different email, only conflict if user exists with DIFFERENT email, or already verified
                $existingUserWithOtherKyc = \App\Models\User::where('email', $email)
                    ->whereHas('kycProfile', function ($q) use ($email) {
                        $q->where('email', '!=', $email);
                    })->exists();
                if ($existingUserWithOtherKyc) {
                    $emailUserConflict = true;
                }
            } else {
                $emailUserConflict = \App\Models\User::where('email', $email)
                    ->where('id', '!=', $currentUserId)
                    ->whereHas('kycProfile')
                    ->exists();
            }

            if ($emailKycConflict || $emailUserConflict) {
                $err = 'This email address is already registered with an existing KYC profile.';
                if ($request->expectsJson() || $request->ajax()) {
                    return response()->json([
                        'success' => false,
                        'message' => $err,
                        'errors' => ['email' => [$err]],
                    ], 422);
                }
                return back()->withInput()->withErrors(['email' => $err]);
            }
        }

        // Enforce unique mobile number for KYC
        if (!empty($phone)) {
            $cleanPhone = preg_replace('/\D/', '', $phone);
            $last10 = strlen($cleanPhone) >= 10 ? substr($cleanPhone, -10) : $cleanPhone;

            $phoneKycConflict = \App\Models\KycProfile::where(function ($q) use ($phone, $last10) {
                $q->where('phone', $phone);
                if (!empty($last10)) {
                    $q->orWhere('phone', 'like', "%{$last10}");
                }
            })
            ->when($currentKycId, fn($q) => $q->where('id', '!=', $currentKycId))
            ->when(!$actingAsAuthUser, function ($q) use ($email) {
                if (!empty($email)) {
                    $matchedUser = \App\Models\User::where('email', $email)->first();
                    if ($matchedUser) {
                        $q->where('user_id', '!=', $matchedUser->id);
                    }
                }
            })
            ->exists();

            $phoneUserConflict = false;
            if (!$actingAsAuthUser) {
                // If guest, only conflict if user with matching phone is a different user
                $phoneUserConflict = \App\Models\User::where(function ($q) use ($phone, $last10) {
                    $q->where('phone', $phone);
                    if (!empty($last10)) {
                        $q->orWhere('phone', 'like', "%{$last10}");
                    }
                })
                ->when(!empty($email), fn($q) => $q->where('email', '!=', $email))
                ->whereHas('kycProfile')
                ->exists();
            } else {
                $phoneUserConflict = \App\Models\User::where(function ($q) use ($phone, $last10) {
                    $q->where('phone', $phone);
                    if (!empty($last10)) {
                        $q->orWhere('phone', 'like', "%{$last10}");
                    }
                })
                ->when($currentUserId, fn($q) => $q->where('id', '!=', $currentUserId))
                ->whereHas('kycProfile')
                ->exists();
            }

            if ($phoneKycConflict || $phoneUserConflict) {
                $err = 'This mobile number is already registered with an existing KYC profile.';
                if ($request->expectsJson() || $request->ajax()) {
                    return response()->json([
                        'success' => false,
                        'message' => $err,
                        'errors' => ['mobile' => [$err], 'phone' => [$err]],
                    ], 422);
                }
                return back()->withInput()->withErrors(['mobile' => $err, 'phone' => $err]);
            }
        }

        // Enforce unique PAN number for KYC
        $panPreCheck = $request->input('pan', $request->input('panNumber', $request->input('pan_number')));
        if (! empty($panPreCheck)) {
            $panPreClean = strtoupper(trim((string) $panPreCheck));
            $panConflict = \App\Models\KycProfile::where('pan_number', $panPreClean)
                ->when($currentKycId, fn ($q) => $q->where('id', '!=', $currentKycId))
                ->exists();
            if ($panConflict) {
                $err = 'This PAN number is already registered with an existing KYC profile.';
                if ($request->expectsJson() || $request->ajax()) {
                    return response()->json([
                        'success' => false,
                        'message' => $err,
                        'errors' => ['pan' => [$err]],
                    ], 422);
                }
                return back()->withInput()->withErrors(['pan' => $err]);
            }
        }

        $fatherName = $request->input('fatherSpouseName', $request->input('father_name'));
        $motherName = $request->input('motherName', $request->input('mother_name'));
        $dob = $request->input('dob', $request->input('date_of_birth'));
        $gender = $request->input('gender');
        $maritalStatus = $request->input('maritalStatus', $request->input('marital_status'));

        $panInput = $request->input('pan', $request->input('panNumber', $request->input('pan_number')));
        $panClean = !empty($panInput) ? strtoupper(trim((string) $panInput)) : null;

        $aadhaarInput = $request->input('aadhaar', $request->input('aadhaarNumber', $request->input('aadhaar_number')));
        $rawAadhaar = preg_replace('/\D/', '', (string) $aadhaarInput);
        $aadhaarNumber = !empty($rawAadhaar) ? substr($rawAadhaar, 0, 12) : null;
        $aadhaarLastFour = !empty($rawAadhaar) ? substr($rawAadhaar, -4) : null;

        $address1 = $request->input('address1', $request->input('address'));
        $address2 = $request->input('address2', $request->input('address_line2'));
        $city = $request->input('city');
        $state = $request->input('state');
        $pincode = $request->input('pincode');
        $country = $request->input('country', 'India');

        $occupation = $request->input('occupation');
        $incomeRange = $request->input('income_range', $request->input('income', $request->input('annualIncome')));
        $experience = $request->input('experience', $request->input('tradingExperience'));
        $pepInput = $request->input('is_pep', $request->input('pep'));
        $isPep = in_array(strtolower((string) $pepInput), ['1', 'true', 'yes'], true);

        // Find or create associated client user
        try {
            if ($actingAsAuthUser) {
                $user = $authUser;
                $userEmail = $authUser->email;
                if (!empty($fullName) && empty($user->name)) {
                    $user->name = $fullName;
                }
                if (!empty($phone) && empty($user->phone)) {
                    $user->phone = $phone;
                }
                $user->status = 'pending';
                $user->save();
            } elseif ($resumingPendingKyc && $resumingPendingKyc->user) {
                $user = $resumingPendingKyc->user;
                $userEmail = !empty($email) ? $email : $user->email;
                if (!empty($fullName)) {
                    $user->name = $fullName;
                }
                if (!empty($phone)) {
                    $user->phone = $phone;
                }
                $user->save();
            } else {
                $userEmail = !empty($email)
                    ? $email
                    : ('client_' . time() . '_' . rand(1000, 9999) . '@kycportal.client');

                $user = \App\Models\User::firstOrNew(['email' => $userEmail]);
                $isNewUser = !$user->exists;
                if (!empty($fullName)) {
                    $user->name = $fullName;
                }
                if (!empty($phone)) {
                    $user->phone = $phone;
                }
                $user->status = 'pending';
                $plainPassword = null;
                if ($isNewUser) {
                    // Generate initial password for newly onboarded client
                    $plainPassword = 'MR@' . random_int(100000, 999999);
                    $user->password = $plainPassword;
                }
                $user->save();
            }
        } catch (\Illuminate\Database\QueryException $e) {
            $errMsg = $this->friendlyKycDuplicateError($e);
            if ($request->expectsJson() || $request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => $errMsg,
                    'errors' => ['email' => [$errMsg]],
                ], 422);
            }
            return back()->withInput()->withErrors(['email' => $errMsg]);
        }

        // Store documents securely into private kyc-docs
        $panDocPath = null;
        if ($request->hasFile('panDoc')) {
            $panDocPath = $request->file('panDoc')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('pan_document')) {
            $panDocPath = $request->file('pan_document')->store('kyc-docs', 'local');
        }

        $panBackPath = null;
        if ($request->hasFile('panBack')) {
            $panBackPath = $request->file('panBack')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('pan_back_image')) {
            $panBackPath = $request->file('pan_back_image')->store('kyc-docs', 'local');
        }

        $aadhaarFrontPath = null;
        if ($request->hasFile('aadhaarFront')) {
            $aadhaarFrontPath = $request->file('aadhaarFront')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('aadhaar_front_image')) {
            $aadhaarFrontPath = $request->file('aadhaar_front_image')->store('kyc-docs', 'local');
        }

        $aadhaarBackPath = null;
        if ($request->hasFile('aadhaarBack')) {
            $aadhaarBackPath = $request->file('aadhaarBack')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('aadhaar_back_image')) {
            $aadhaarBackPath = $request->file('aadhaar_back_image')->store('kyc-docs', 'local');
        }

        $kycData = [
            'full_name' => $fullName,
            'email' => $userEmail,
            'phone' => $phone,
            'pan_number' => $panClean,
            'aadhaar_number' => $aadhaarNumber,
            'aadhaar_last_four' => $aadhaarLastFour,
            'date_of_birth' => $dob,
            'gender' => $gender,
            'marital_status' => $maritalStatus,
            'father_name' => $fatherName,
            'mother_name' => $motherName,
            'address' => $address1,
            'address_line2' => $address2,
            'city' => $city,
            'state' => $state,
            'pincode' => $pincode,
            'country' => $country ?: 'India',
            'occupation' => $occupation,
            'income_range' => $incomeRange,
            'experience' => $experience,
            'is_pep' => $isPep,
            'declaration_accepted' => true,
            'declaration_accepted_at' => now(),
            'ip_address' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 500),
            'verification_status' => 'pending',
            'progress_step' => 4,
            'is_completed' => true,
        ];

        if ($panDocPath) {
            $kycData['pan_document'] = $panDocPath;
        }
        if ($panBackPath) {
            $kycData['pan_back_image'] = $panBackPath;
        }
        if ($aadhaarFrontPath) {
            $kycData['aadhaar_front_image'] = $aadhaarFrontPath;
        }
        if ($aadhaarBackPath) {
            $kycData['aadhaar_back_image'] = $aadhaarBackPath;
        }

        if ($request->hasFile('signature')) {
            $kycData['signature_image'] = $request->file('signature')->store('kyc-docs', 'local');
        } elseif ($request->hasFile('signature_image')) {
            $kycData['signature_image'] = $request->file('signature_image')->store('kyc-docs', 'local');
        }

        try {
            $kyc = \App\Models\KycProfile::updateOrCreate(
                ['user_id' => $user->id],
                $kycData
            );
        } catch (\Illuminate\Database\QueryException $e) {
            $errMsg = $this->friendlyKycDuplicateError($e);
            if ($request->expectsJson() || $request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => $errMsg,
                    'errors' => ['email' => [$errMsg]],
                ], 422);
            }
            return back()->withInput()->withErrors(['email' => $errMsg]);
        }

        $refId = 'WM-KYC-' . str_pad((string) ($kyc->id ?? rand(100000, 999999)), 6, '0', STR_PAD_LEFT);
        $msg = 'KYC Verification Application Submitted Successfully! Reference ID: ' . $refId;

        // Generate onsite Admin Notification
        \App\Models\AdminNotification::create([
            'type' => 'kyc_submission',
            'title' => 'New KYC Submitted',
            'message' => "Client {$fullName} submitted KYC documents for verification.",
            'data' => [
                'kyc_profile_id' => $kyc->id,
                'user_id' => $user->id,
                'client_name' => $fullName,
                'email' => $userEmail,
                'phone' => $phone ?: $user->phone,
                'pan_number' => $kyc->pan_number,
                'reference_id' => $refId,
            ],
            'link' => "kyc/show/{$kyc->id}",
            'kyc_profile_id' => $kyc->id,
            'user_id' => $user->id,
            'is_read' => false,
        ]);

        $mitcProfile = app(\App\Services\MitcProfileService::class)->createOrUpdateFromKyc($kyc, $user, $request);

        $digioSession = null;
        $digioError = null;
        $digioService = app(\App\Services\DigioKycService::class);
        if ($digioService->isEnabled() && $digioService->isConfigured()) {
            try {
                if ($kyc->digio_status === 'completed' && $kyc->digio_request_id) {
                    $digioSession = [
                        'request_id' => $kyc->digio_request_id,
                        'customer_identifier' => $kyc->digio_customer_identifier ?: ($kyc->email ?: $kyc->phone),
                        'access_token' => $kyc->digio_access_token,
                        'workflow_url' => $kyc->digio_workflow_url,
                        'environment' => config('services.digio.environment', 'production'),
                        'template_name' => config('services.digio.template_name', 'DIGILOCKER_AADHAAR_PAN'),
                    ];
                } else {
                    $digioSession = $digioService->createKycRequest($kyc);
                }
            } catch (\Throwable $e) {
                $digioError = $e->getMessage();
                \Illuminate\Support\Facades\Log::warning('Digio auto-init on Public KYC submit failed: ' . $e->getMessage());
            }
        } elseif ($digioService->isEnabled() && ! $digioService->isConfigured()) {
            $digioError = 'Digio credentials are not configured.';
        }

        session(['pending_kyc_id' => $kyc->id]);

        if ($request->expectsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'kyc_id' => $kyc->id,
                'referenceId' => $refId,
                'message' => $msg,
                'applicantName' => $fullName,
                'mitc_created' => (bool) $mitcProfile,
                'mitc_id' => $mitcProfile?->id,
                'digio_enabled' => $digioService->isEnabled(),
                'digio_error' => $digioError,
                'digio' => $digioSession,
                'video_template_configured' => ! empty(config('services.digio.video_template_name')),
            ]);
        }

        return back()->with('success', $msg)->with('referenceId', $refId);
    }

    /**
     * Handle public website MITC agreement form submission.
     */
    public function submitMitc(Request $request): JsonResponse|RedirectResponse
    {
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
            'signature' => ['required_without:signature_image', 'file', 'mimes:jpg,jpeg,png', 'max:10240'],
            'signature_image' => ['nullable', 'file', 'mimes:jpg,jpeg,png', 'max:10240'],
            'agreement' => ['nullable'],
            'agreement_document' => ['nullable'],
            'agreement_text' => ['nullable', 'string'],
            'agreement_preview' => ['required', 'accepted'],
            'privacy_policy' => ['required', 'accepted'],
        ], [
            'dob.before_or_equal' => 'You must be at least 18 years old to submit MITC agreement.',
            'date_of_birth.before_or_equal' => 'You must be at least 18 years old to submit MITC agreement.',
            'signature.required_without' => 'Signature is required. Please upload your signature image.',
            'signature.mimes' => 'Signature must be an image in JPG, JPEG, or PNG format only.',
            'signature_image.mimes' => 'Signature must be an image in JPG, JPEG, or PNG format only.',
            'agreement_preview.accepted' => 'Please confirm and accept the Agreement Preview to submit.',
            'privacy_policy.accepted' => 'Please confirm and accept the Privacy Policy to submit.',
        ]);

        $fullName = trim((string) $request->input('fullName', $request->input('full_name', $request->input('name', ''))));
        $fatherName = $request->input('fatherName', $request->input('father_name'));
        $dob = $request->input('dob', $request->input('date_of_birth'));
        $mobile = trim((string) $request->input('mobile', $request->input('phone', '')));
        $email = strtolower(trim((string) $request->input('email', '')));
        $panInput = $request->input('pan', $request->input('pan_number'));
        $panClean = !empty($panInput) ? strtoupper(trim((string) $panInput)) : null;
        $address = trim((string) $request->input('address', ''));

        /** @var \App\Models\User|null $authUser */
        $authUser = auth('web')->user();

        // Check if an active MITC agreement (pending or verified) already exists by email or mobile
        $excludeMitcId = ($authUser?->mitcProfile?->verification_status === 'rejected') ? $authUser->mitcProfile->id : null;
        $excludeMitcUserId = ($authUser?->mitcProfile?->verification_status === 'rejected') ? $authUser->id : null;
        $existingActiveMitc = \App\Services\MitcProfileService::findExistingActiveMitc($email, $mobile, $excludeMitcId, $excludeMitcUserId);
        if ($existingActiveMitc) {
            $msg = 'You have already submitted your MITC agreement. Please log in to your client portal for more information.';
            if ($request->expectsJson() || $request->ajax()) {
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
            return back()->withInput()->withErrors([
                'already_submitted' => $msg,
                'email' => $msg,
                'mobile' => $msg,
            ]);
        }

        // Find or create associated client user (matching KYC flow)
        if ($authUser) {
            $user = $authUser;
            $userEmail = $authUser->email;
            if (!empty($fullName) && empty($user->name)) {
                $user->name = $fullName;
            }
            if (!empty($mobile) && empty($user->phone)) {
                $user->phone = $mobile;
            }
            $user->status = 'pending';
            $user->save();
        } else {
            $userEmail = !empty($email)
                ? $email
                : ('client_' . time() . '_' . rand(1000, 9999) . '@kycportal.client');

            // Find user by email or mobile
            $user = \App\Models\User::where('email', $userEmail)->first();
            if (!$user && !empty($mobile)) {
                $cleanMobile = preg_replace('/\D/', '', $mobile);
                $last10 = substr($cleanMobile, -10);
                if (!empty($last10)) {
                    $user = \App\Models\User::where('phone', $mobile)
                        ->orWhere('phone', 'like', "%{$last10}")
                        ->first();
                }
            }

            $isNewUser = false;
            if (!$user) {
                $user = new \App\Models\User();
                $user->email = $userEmail;
                $isNewUser = true;
            }

            if (!empty($fullName)) {
                $user->name = $fullName;
            }
            if (!empty($mobile)) {
                $user->phone = $mobile;
            }
            $user->status = 'pending';
            $plainPassword = null;
            if ($isNewUser) {
                // Generate initial password for newly onboarded client
                $plainPassword = 'MR@' . random_int(100000, 999999);
                $user->password = $plainPassword;
            }
            $user->save();

            // Dispatch Registration Welcome Email if valid email provided
            if ($isNewUser && filter_var($userEmail, FILTER_VALIDATE_EMAIL) && !str_ends_with($userEmail, '@kycportal.client')) {
                app(\App\Services\AuthEmailService::class)->sendWelcomeClient($user, $plainPassword, url('/client/login'));
            }
        }

        // Handle existing MITC profile and documents
        $existingMitc = \App\Models\MitcProfile::where('user_id', $user->id)
            ->orWhere('email', $userEmail)
            ->latest()
            ->first();

        // Handle uploaded signature
        $signaturePath = null;
        if ($request->hasFile('signature')) {
            $signaturePath = $request->file('signature')->store('mitc-docs', 'local');
        } elseif ($request->hasFile('signature_image')) {
            $signaturePath = $request->file('signature_image')->store('mitc-docs', 'local');
        } elseif ($existingMitc?->signature_image) {
            $signaturePath = $existingMitc->signature_image;
        }

        $agreementPath = null;
        if ($request->hasFile('agreement')) {
            $agreementPath = $request->file('agreement')->store('mitc-docs', 'local');
        } elseif ($request->hasFile('agreement_document')) {
            $agreementPath = $request->file('agreement_document')->store('mitc-docs', 'local');
        } elseif ($existingMitc?->agreement_document) {
            $agreementPath = $existingMitc->agreement_document;
        }

        $agreementText = null;
        if ($request->filled('agreement_text')) {
            $agreementText = trim((string) $request->input('agreement_text'));
        } elseif ($request->filled('agreement') && is_string($request->input('agreement'))) {
            $agreementText = trim((string) $request->input('agreement'));
        } elseif ($existingMitc?->agreement) {
            $agreementText = $existingMitc->agreement;
        }

        if (empty($agreementText)) {
            $masterTemplate = \App\Models\Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();
            $agreementText = MitcHelper::replaceVariables($masterTemplate, [
                'name' => $fullName,
                'fatherName' => $fatherName,
                'dob' => $dob,
                'mobile' => $mobile,
                'email' => $userEmail,
                'pan' => $panClean,
                'address' => $address,
                'signature_display' => '[Digitally Signed by ' . $fullName . ']',
            ]);
        }

        // Save MITC profile linked to client User
        $mitc = \App\Models\MitcProfile::updateOrCreate(
            ['user_id' => $user->id],
            [
                'full_name' => $fullName,
                'father_name' => $fatherName,
                'date_of_birth' => $dob,
                'mobile' => $mobile,
                'email' => $userEmail,
                'pan_number' => $panClean,
                'address' => $address,
                'signature_image' => $signaturePath,
                'agreement_document' => $agreementPath,
                'agreement' => $agreementText,
                'agreement_preview_accepted' => true,
                'privacy_policy_accepted' => true,
                'declaration_accepted_at' => now(),
                'verification_status' => 'pending',
                'ip_address' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 500),
            ]
        );

        try {
            app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($mitc, true);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning('Public submitMitc PDF generation failed: ' . $e->getMessage());
        }

        $refId = 'WM-MITC-' . str_pad((string) ($mitc->id ?? rand(100000, 999999)), 6, '0', STR_PAD_LEFT);
        $msg = 'MITC Agreement Submitted Successfully! Reference ID: ' . $refId;

        // Generate onsite Admin Notification specifically for MITC
        \App\Models\AdminNotification::create([
            'type' => 'mitc_submission',
            'title' => 'New MITC Submitted',
            'message' => "Client {$fullName} submitted MITC agreement for compliance verification.",
            'data' => [
                'mitc_profile_id' => $mitc->id,
                'user_id' => $user->id,
                'client_name' => $fullName,
                'email' => $userEmail,
                'phone' => $mobile,
                'pan_number' => $mitc->pan_number,
                'reference_id' => $refId,
            ],
            'link' => 'mitc-profiles/show/' . secure_id($mitc->id),
            'user_id' => $user->id,
            'kyc_profile_id' => $user->kycProfile?->id,
            'is_read' => false,
        ]);

        // Generate onsite Client Notification
        \App\Models\ClientNotification::create([
            'user_id' => $user->id,
            'type' => 'mitc_submission',
            'title' => 'MITC Agreement Submitted',
            'message' => "Your Most Important Terms and Conditions (MITC) agreement (Ref: {$refId}) has been received and is pending compliance verification.",
            'link' => '/client/mitc',
            'data' => [
                'mitc_profile_id' => $mitc->id,
                'reference_id' => $refId,
                'status' => 'pending',
            ],
        ]);

        if ($request->expectsJson() || $request->ajax()) {
            return response()->json([
                'success' => true,
                'referenceId' => $refId,
                'message' => $msg,
                'applicantName' => $fullName,
            ]);
        }

        return back()->with('success', $msg)->with('referenceId', $refId)->with('applicantName', $fullName);
    }

    /**
     * Detect and lookup user profile records by mobile number for MITC prefill.
     */
    public function lookupMobileByPhone(Request $request): JsonResponse
    {
        $rawMobile = $request->input('mobile') ?? $request->input('phone') ?? $request->query('mobile') ?? $request->query('phone');
        if (empty($rawMobile)) {
            return response()->json([
                'success' => false,
                'found' => false,
                'message' => 'Mobile number is required.',
            ], 400);
        }

        $cleanMobile = preg_replace('/[^0-9]/', '', (string) $rawMobile);
        if (strlen($cleanMobile) >= 10) {
            $cleanMobile = substr($cleanMobile, -10);
        }

        if (strlen($cleanMobile) < 10) {
            return response()->json([
                'success' => false,
                'found' => false,
                'message' => 'Please enter a valid 10-digit mobile number.',
            ], 422);
        }

        // 1. Search in User table (by phone or mobile)
        $user = \App\Models\User::with(['kycProfile', 'mitcProfile'])
            ->where(function ($q) use ($cleanMobile) {
                $q->where('phone', $cleanMobile)
                  ->orWhere('phone', 'LIKE', '%' . $cleanMobile);
            })
            ->first();

        // 2. Search in MitcProfile table
        $mitc = \App\Models\MitcProfile::where(function ($q) use ($cleanMobile) {
                $q->where('mobile', $cleanMobile)
                  ->orWhere('mobile', 'LIKE', '%' . $cleanMobile);
            })
            ->latest()
            ->first();

        // 3. Search in KycProfile table
        $kyc = $user?->kycProfile;
        if (! $kyc && $mitc?->user_id) {
            $kyc = \App\Models\KycProfile::where('user_id', $mitc->user_id)->first();
        }

        if (! $user && ! $mitc && ! $kyc) {
            return response()->json([
                'success' => true,
                'found' => false,
                'message' => 'No registered records found for this mobile number.',
            ]);
        }

        $fullName = $user?->name ?? $mitc?->full_name ?? '';
        $fatherName = $kyc?->father_name ?? $mitc?->father_name ?? '';
        $dob = '';
        if ($kyc?->date_of_birth) {
            $dob = $kyc->date_of_birth instanceof \DateTimeInterface
                ? $kyc->date_of_birth->format('Y-m-d')
                : substr((string) $kyc->date_of_birth, 0, 10);
        } elseif ($mitc?->date_of_birth) {
            $dob = $mitc->date_of_birth instanceof \DateTimeInterface
                ? $mitc->date_of_birth->format('Y-m-d')
                : substr((string) $mitc->date_of_birth, 0, 10);
        }

        $email = $user?->email ?? $mitc?->email ?? '';
        $pan = $kyc?->pan_number ?? $mitc?->pan_number ?? '';
        $address = $kyc?->address ?? $mitc?->address ?? '';

        return response()->json([
            'success' => true,
            'found' => true,
            'user' => [
                'name' => $fullName,
                'full_name' => $fullName,
                'father_name' => $fatherName,
                'fatherName' => $fatherName,
                'dob' => $dob,
                'date_of_birth' => $dob,
                'mobile' => $cleanMobile,
                'phone' => $cleanMobile,
                'email' => $email,
                'pan' => $pan,
                'pan_number' => $pan,
                'address' => $address,
                'residential_address' => $address,
            ],
        ]);
    }

    /**
     * Unified authentication status check for website header/navigation.
     * Accurately verifies Admin vs Client vs Guest state.
     */
    public function authStatus(Request $request): JsonResponse
    {
        $superAdminCode = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));
        $regularAdminCode = (string) config('admin.panel_route_code', env('ADMIN_PANEL_ROUTE_CODE', 'XqRkPmVzNt'));

        $superAdminDashboardUrl = url('/' . $superAdminCode);
        $regularAdminDashboardUrl = url('/' . $regularAdminCode);
        $clientDashboardUrl = route('client.portal');

        $admin = null;
        $client = null;

        // 1. Check Admin Authentication (Super Admin vs Regular Admin)
        try {
            if (Auth::guard('admin')->check()) {
                $admin = Auth::guard('admin')->user();
            } elseif ($request->hasSession() && $request->session()->has('admin_id')) {
                $adminId = $request->session()->get('admin_id');
                $admin = Admin::find($adminId);
            } else {
                $adminToken = $request->bearerToken()
                    ?? $request->header('X-Admin-Token')
                    ?? $request->cookie('admin_token')
                    ?? $request->query('admin_token');

                if ($adminToken && is_string($adminToken) && !in_array($adminToken, ['undefined', 'null', ''], true)) {
                    $adminId = Cache::get('admin_token_' . $adminToken);
                    if ($adminId) {
                        $admin = Admin::find($adminId);
                    } else {
                        $admin = Admin::where('remember_token', $adminToken)->first();
                        if ($admin) {
                            Cache::put('admin_token_' . $adminToken, $admin->id, now()->addDays(90));
                        }
                    }
                }
            }
        } catch (\Throwable $e) {
            $admin = null;
        }

        // 2. Check Client Authentication (if not admin)
        if (! $admin) {
            try {
                if (Auth::guard('web')->check()) {
                    $client = Auth::guard('web')->user();
                } elseif ($request->hasSession() && $request->session()->has('client_id')) {
                    $clientId = $request->session()->get('client_id');
                    $client = User::find($clientId);
                } else {
                    $clientToken = $request->bearerToken()
                        ?? $request->header('X-Client-Token')
                        ?? $request->cookie('client_token')
                        ?? $request->query('client_token');

                    if ($clientToken && is_string($clientToken) && !in_array($clientToken, ['undefined', 'null', ''], true)) {
                        $userId = Cache::get('client_token_' . $clientToken);
                        if ($userId) {
                            $client = User::find($userId);
                        } else {
                            $client = User::where('remember_token', $clientToken)->first();
                            if ($client) {
                                Cache::put('client_token_' . $clientToken, $client->id, now()->addDays(90));
                            }
                        }
                    }
                }
            } catch (\Throwable $e) {
                $client = null;
            }
        }

        if ($admin) {
            $isSuper = $admin->isSuperAdmin();
            return response()->json([
                'authenticated' => true,
                'role' => $isSuper ? 'super_admin' : 'admin',
                'name' => $admin->name,
                'dashboard_url' => $isSuper ? $superAdminDashboardUrl : $regularAdminDashboardUrl,
                'button_text' => 'Dashboard',
            ]);
        }

        if ($client) {
            return response()->json([
                'authenticated' => true,
                'role' => 'client',
                'name' => $client->name,
                'dashboard_url' => $clientDashboardUrl,
                'button_text' => 'Dashboard',
            ]);
        }

        return response()->json([
            'authenticated' => false,
            'role' => null,
            'name' => null,
            'dashboard_url' => null,
            'button_text' => 'Client Login',
            'login_url' => route('login'),
        ]);
    }

    /**
     * Terminate any active web/admin session and wipe all auth cookies.
     */
    public function logoutWeb(Request $request): RedirectResponse
    {
        // 1. Invalidate Admin session/tokens
        $adminToken = $request->cookie('admin_token') ?? $request->query('admin_token');
        if ($adminToken) {
            Cache::forget('admin_token_' . $adminToken);
            try {
                Admin::where('remember_token', $adminToken)->update(['remember_token' => null]);
            } catch (\Throwable $e) {}
        }
        if ($admin = Auth::guard('admin')->user()) {
            try {
                $admin->forceFill(['remember_token' => null])->save();
            } catch (\Throwable $e) {}
        }
        Auth::guard('admin')->logout();

        // 2. Invalidate Client session/tokens
        $clientToken = $request->cookie('client_token') ?? $request->query('client_token');
        if ($clientToken) {
            Cache::forget('client_token_' . $clientToken);
            try {
                User::where('remember_token', $clientToken)->update(['remember_token' => null]);
            } catch (\Throwable $e) {}
        }
        if ($user = Auth::guard('web')->user()) {
            try {
                $user->forceFill(['remember_token' => null])->save();
            } catch (\Throwable $e) {}
        }
        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return redirect('/')
            ->withoutCookie('admin_token')
            ->withoutCookie('client_token')
            ->with('success', 'You have been successfully logged out.');
    }

    /**
     * Check if the current request belongs to an authenticated Admin.
     */
    protected function isAdmin(Request $request): bool
    {
        try {
            if (Auth::guard('admin')->check()) {
                return true;
            }

            if ($request->hasSession() && $request->session()->has('admin_id')) {
                return true;
            }

            $adminToken = $request->bearerToken()
                ?? $request->header('X-Admin-Token')
                ?? $request->cookie('admin_token')
                ?? $request->query('admin_token');

            if ($adminToken && is_string($adminToken) && !in_array($adminToken, ['undefined', 'null', ''], true)) {
                if (Cache::has('admin_token_' . $adminToken)) {
                    return true;
                }
                return Admin::where('remember_token', $adminToken)->exists();
            }
        } catch (\Throwable $e) {
            return false;
        }

        return false;
    }

    protected function friendlyKycDuplicateError(\Illuminate\Database\QueryException $e): string
    {
        $msg = strtolower($e->getMessage());

        if (str_contains($msg, 'pan_number') || str_contains($msg, 'pan')) {
            return 'This PAN number is already registered with an existing KYC profile.';
        }

        if (str_contains($msg, 'phone') || str_contains($msg, 'mobile')) {
            return 'This mobile number is already registered with an existing KYC profile.';
        }

        return 'This email address is already registered. Please log in to your client portal or use a different email.';
    }
}
