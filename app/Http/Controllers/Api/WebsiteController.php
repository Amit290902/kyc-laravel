<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminNotification;
use App\Models\BlogPost;
use App\Models\ContactInquiry;
use App\Models\ContentType;
use App\Models\KycProfile;
use App\Models\LegalPage;
use App\Models\MitcProfile;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServiceCategoryType;
use App\Models\ServicePricing;
use App\Models\Setting;
use App\Models\User;
use App\Support\ApiResponse;
use App\Support\MitcHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class WebsiteController extends Controller
{
    /**
     * Get dynamic content for a specific website page/group.
     */
    public function content(string $slug): JsonResponse
    {
        $contentType = ContentType::where('slug', $slug)
            ->where('status', 'active')
            ->first();

        if (! $contentType) {
            return response()->json([
                'success' => false,
                'message' => "Content type '{$slug}' not found.",
            ], 404);
        }

        $contents = $contentType->contents()
            ->where('status', 'active')
            ->get();

        $sectionsDict = [];
        $groupedBySection = [];

        foreach ($contents as $item) {
            $sectionsDict[$item->key] = $item->value;
            $groupedBySection[$item->section][] = [
                'id' => $item->id,
                'uuid' => $item->uuid,
                'key' => $item->key,
                'label' => $item->label,
                'type' => $item->type,
                'value' => $item->value,
                'image_path' => $item->image_path ? asset('storage/' . $item->image_path) : null,
                'sort_order' => $item->sort_order,
            ];
        }

        return response()->json([
            'success' => true,
            'page' => $contentType->slug,
            'name' => $contentType->name,
            'description' => $contentType->description,
            'sections' => $sectionsDict,
            'grouped' => $groupedBySection,
            'items' => $contents->map(fn ($c) => [
                'key' => $c->key,
                'section' => $c->section,
                'label' => $c->label,
                'type' => $c->type,
                'value' => $c->value,
                'image_path' => $c->image_path ? asset('storage/' . $c->image_path) : null,
            ]),
        ]);
    }

    /**
     * Get all active services with their category and pricing.
     */
    public function services(Request $request): JsonResponse
    {
        $query = Service::query()
            ->where('status', 'active')
            ->with(['category.categoryType', 'pricings' => function ($q) {
                $q->where('status', 'active')->orderBy('sort_order', 'asc');
            }])
            ->orderBy('sort_order', 'asc');

        if ($type = $request->query('type')) {
            $query->whereHas('category.categoryType', function ($q) use ($type) {
                $q->where('slug', $type);
            });
        }

        $services = $query->get()->map(function ($service) {
            return [
                'id' => $service->id,
                'uuid' => $service->uuid,
                'name' => $service->name,
                'slug' => $service->slug,
                'short_description' => $service->short_description,
                'description' => $service->description,
                'image' => $service->image,
                'icon' => $service->icon,
                'features' => $service->features ?? [],
                'price' => $service->price,
                'duration' => $service->duration,
                'category' => $service->category ? [
                    'id' => $service->category->id,
                    'name' => $service->category->name,
                    'slug' => $service->category->slug,
                    'type' => $service->category->categoryType?->slug,
                ] : null,
                'pricings' => $service->pricings->map(fn ($p) => [
                    'duration' => $p->duration,
                    'price' => $p->price,
                    'price_display' => $p->price_display,
                    'gst_applicable' => $p->gst_applicable,
                ]),
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $services,
        ]);
    }

    /**
     * Get service categories.
     */
    public function serviceCategories(): JsonResponse
    {
        $categories = ServiceCategory::query()
            ->where('status', 'active')
            ->with('categoryType')
            ->withCount(['services' => fn ($q) => $q->where('status', 'active')])
            ->orderBy('sort_order', 'asc')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $categories,
        ]);
    }

    /**
     * Get pricing matrix grouped by category type (trader / investor).
     */
    public function pricing(): JsonResponse
    {
        $categoryTypes = ServiceCategoryType::query()
            ->where('status', 'active')
            ->orderBy('sort_order', 'asc')
            ->get();

        $result = [];

        foreach ($categoryTypes as $catType) {
            $services = Service::query()
                ->where('status', 'active')
                ->whereHas('category', function ($q) use ($catType) {
                    $q->where('service_category_type_id', $catType->id);
                })
                ->with(['pricings' => fn ($q) => $q->where('status', 'active')->orderBy('sort_order', 'asc')])
                ->orderBy('sort_order', 'asc')
                ->get();

            $servicePricingItems = $services->map(function ($service) use ($catType) {
                return [
                    'service' => $service->name,
                    'category' => $catType->slug,
                    'slug' => $service->slug,
                    'rows' => $service->pricings->map(fn ($p) => [
                        'duration' => $p->duration,
                        'price' => $p->price_display ?: ('Rs. ' . number_format($p->price, 0)),
                        'raw_price' => $p->price,
                    ])->toArray(),
                ];
            });

            $result[$catType->slug] = [
                'type_name' => $catType->name,
                'slug' => $catType->slug,
                'services' => $servicePricingItems,
            ];
        }

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    /**
     * Get public website configuration and branding settings.
     */
    public function settings(): JsonResponse
    {
        $settings = Setting::all()->pluck('value', 'key');

        return response()->json([
            'success' => true,
            'settings' => $settings,
        ]);
    }

    /**
     * Handle public website KYC submission with document uploads.
     */
    public function submitKyc(Request $request): JsonResponse
    {
        $request->validate([
            'fullName' => ['nullable', 'string', 'max:255'],
            'name' => ['nullable', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:25'],
            'mobile' => ['nullable', 'string', 'max:25'],
            'fatherSpouseName' => ['nullable', 'string', 'max:255'],
            'father_name' => ['nullable', 'string', 'max:255'],
            'motherName' => ['nullable', 'string', 'max:255'],
            'mother_name' => ['nullable', 'string', 'max:255'],
            'dob' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'gender' => ['nullable', 'string', 'max:20'],
            'maritalStatus' => ['nullable', 'string', 'max:30'],
            'marital_status' => ['nullable', 'string', 'max:30'],
            'pan' => ['nullable', 'string', 'max:20'],
            'panNumber' => ['nullable', 'string', 'max:20'],
            'pan_number' => ['nullable', 'string', 'max:20'],
            'aadhaar' => ['nullable', 'string', 'max:30'],
            'aadhaarNumber' => ['nullable', 'string', 'max:30'],
            'aadhaar_number' => ['nullable', 'string', 'max:30'],
            'address' => ['nullable', 'string', 'max:1000'],
            'address1' => ['nullable', 'string', 'max:500'],
            'address2' => ['nullable', 'string', 'max:500'],
            'address_line2' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:100'],
            'state' => ['nullable', 'string', 'max:100'],
            'pincode' => ['nullable', 'string', 'max:12'],
            'country' => ['nullable', 'string', 'max:50'],
            'occupation' => ['nullable', 'string', 'max:100'],
            'income' => ['nullable', 'string', 'max:100'],
            'income_range' => ['nullable', 'string', 'max:100'],
            'annualIncome' => ['nullable', 'string', 'max:100'],
            'experience' => ['nullable', 'string', 'max:100'],
            'tradingExperience' => ['nullable', 'string', 'max:100'],
            'pep' => ['nullable'],
            'is_pep' => ['nullable'],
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
            'dob.before_or_equal' => 'You must be at least 18 years old to complete KYC verification.',
            'date_of_birth.before_or_equal' => 'You must be at least 18 years old to complete KYC verification.',
        ]);

        return DB::transaction(function () use ($request) {
            $fullName = trim((string) $request->input('fullName', $request->input('name', '')));
            if (empty($fullName)) {
                $fullName = 'Valued Client';
            }

            $email = strtolower(trim((string) $request->input('email', '')));
            $phone = trim((string) $request->input('phone', $request->input('mobile', '')));

            $authUser = auth('web')->user();

            // Check if an active KYC application (pending or verified) already exists by email or phone
            $excludeKycId = ($authUser?->kycProfile?->verification_status === 'rejected') ? $authUser->kycProfile->id : null;
            $excludeKycUserId = ($authUser?->kycProfile?->verification_status === 'rejected') ? $authUser->id : null;
            $existingActiveKyc = \App\Services\KycProfileService::findExistingActiveKyc($email, $phone, $excludeKycId, $excludeKycUserId);
            if ($existingActiveKyc) {
                if (in_array($existingActiveKyc->verification_status, ['pending', 'under_review'], true)) {
                    $digioResume = app(\App\Services\DigioKycService::class)->resumePendingSession($existingActiveKyc);
                    if ($digioResume && ! empty($digioResume['workflow_url'])) {
                        $refId = 'MV-KYC-' . str_pad((string) $existingActiveKyc->id, 6, '0', STR_PAD_LEFT);
                        return response()->json([
                            'success' => true,
                            'resumed' => true,
                            'referenceId' => $refId,
                            'message' => 'Redirecting to complete your pending Digio KYC verification...',
                            'applicantName' => $existingActiveKyc->full_name ?: $fullName,
                            'status' => $existingActiveKyc->verification_status,
                            'digio' => $digioResume,
                        ], 200);
                    }
                }

                $msg = in_array($existingActiveKyc->verification_status, ['verified', 'approved'], true)
                    ? 'Your KYC is already verified. Please log in to your client portal.'
                    : 'You have already submitted your KYC application. Please log in to your client portal for more information.';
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

            $currentKycId = $authUser ? KycProfile::where('user_id', $authUser->id)->value('id') : null;
            $currentUserId = $authUser?->id;

            // Enforce unique email for KYC
            if (!empty($email)) {
                $emailKycConflict = KycProfile::where('email', $email)
                    ->when($currentKycId, fn($q) => $q->where('id', '!=', $currentKycId))
                    ->exists();

                $emailUserConflict = User::where('email', $email)
                    ->when($currentUserId, fn($q) => $q->where('id', '!=', $currentUserId))
                    ->whereHas('kycProfile')
                    ->exists();

                if ($emailKycConflict || $emailUserConflict) {
                    $err = 'This email address is already registered with an existing KYC profile.';
                    return response()->json([
                        'success' => false,
                        'message' => $err,
                        'errors' => ['email' => [$err]],
                    ], 422);
                }
            }

            // Enforce unique mobile number for KYC
            if (!empty($phone)) {
                $cleanPhone = preg_replace('/\D/', '', $phone);
                $last10 = strlen($cleanPhone) >= 10 ? substr($cleanPhone, -10) : $cleanPhone;

                $phoneKycConflict = KycProfile::where(function ($q) use ($phone, $last10) {
                    $q->where('phone', $phone);
                    if (!empty($last10)) {
                        $q->orWhere('phone', 'like', "%{$last10}");
                    }
                })
                ->when($currentKycId, fn($q) => $q->where('id', '!=', $currentKycId))
                ->exists();

                $phoneUserConflict = User::where(function ($q) use ($phone, $last10) {
                    $q->where('phone', $phone);
                    if (!empty($last10)) {
                        $q->orWhere('phone', 'like', "%{$last10}");
                    }
                })
                ->when($currentUserId, fn($q) => $q->where('id', '!=', $currentUserId))
                ->whereHas('kycProfile')
                ->exists();

                if ($phoneKycConflict || $phoneUserConflict) {
                    $err = 'This mobile number is already registered with an existing KYC profile.';
                    return response()->json([
                        'success' => false,
                        'message' => $err,
                        'errors' => ['mobile' => [$err], 'phone' => [$err]],
                    ], 422);
                }
            }

            // Find or create User
            $user = User::firstOrNew(['email' => $email]);
            $isNewUser = !$user->exists;
            if (!empty($fullName)) {
                $user->name = $fullName;
            }
            if (!empty($phone)) {
                $user->phone = $phone;
            }
            $plainPassword = null;
            if ($isNewUser) {
                // Generate secure initial password for newly onboarded client
                $plainPassword = 'MR@' . random_int(100000, 999999);
                $user->password = $plainPassword;
                $user->status = 'pending';
            }
            $user->save();

            $shouldSendWelcome = $isNewUser && filter_var($email, FILTER_VALIDATE_EMAIL);

            // Handle file uploads into private kyc disk/directory
            $panDocPath = null;
            $panBackPath = null;
            $aadhaarFrontPath = null;
            $aadhaarBackPath = null;

            if ($request->hasFile('panDoc')) {
                $panDocPath = $request->file('panDoc')->store('kyc-docs', 'local');
            } elseif ($request->hasFile('pan_document')) {
                $panDocPath = $request->file('pan_document')->store('kyc-docs', 'local');
            }

            if ($request->hasFile('panBack')) {
                $panBackPath = $request->file('panBack')->store('kyc-docs', 'local');
            } elseif ($request->hasFile('pan_back_image')) {
                $panBackPath = $request->file('pan_back_image')->store('kyc-docs', 'local');
            }

            if ($request->hasFile('aadhaarFront')) {
                $aadhaarFrontPath = $request->file('aadhaarFront')->store('kyc-docs', 'local');
            } elseif ($request->hasFile('aadhaar_front_image')) {
                $aadhaarFrontPath = $request->file('aadhaar_front_image')->store('kyc-docs', 'local');
            }

            if ($request->hasFile('aadhaarBack')) {
                $aadhaarBackPath = $request->file('aadhaarBack')->store('kyc-docs', 'local');
            } elseif ($request->hasFile('aadhaar_back_image')) {
                $aadhaarBackPath = $request->file('aadhaar_back_image')->store('kyc-docs', 'local');
            }

            // Clean Aadhaar & PAN
            $aadhaarInput = $request->input('aadhaar', $request->input('aadhaarNumber', $request->input('aadhaar_number')));
            $rawAadhaar = preg_replace('/\D/', '', (string) $aadhaarInput);
            $aadhaarLastFour = !empty($rawAadhaar) ? substr($rawAadhaar, -4) : null;
            $aadhaarNumber = !empty($rawAadhaar) ? substr($rawAadhaar, 0, 12) : null;

            $panInput = $request->input('pan', $request->input('panNumber', $request->input('pan_number')));
            $panClean = !empty($panInput) ? strtoupper(trim((string) $panInput)) : null;

            $fatherName = $request->input('fatherSpouseName', $request->input('father_name'));
            $motherName = $request->input('motherName', $request->input('mother_name'));
            $dob = $request->input('dob', $request->input('date_of_birth'));
            $gender = $request->input('gender');
            $maritalStatus = $request->input('maritalStatus', $request->input('marital_status'));

            $address1 = $request->input('address1', $request->input('address'));
            $address2 = $request->input('address2', $request->input('address_line2'));
            $city = $request->input('city');
            $state = $request->input('state');
            $pincode = $request->input('pincode');
            $country = $request->input('country', 'India');

            $occupation = $request->input('occupation');
            $income = $request->input('income', $request->input('income_range', $request->input('annualIncome')));
            $experience = $request->input('experience', $request->input('tradingExperience'));
            $pepVal = $request->input('is_pep', $request->input('pep', 'no'));
            $isPep = in_array(strtolower((string) $pepVal), ['1', 'true', 'yes'], true);

            $kycData = [
                'full_name' => $fullName,
                'email' => $email,
                'phone' => $phone,
                'pan_number' => $panClean,
                'aadhaar_last_four' => $aadhaarLastFour,
                'aadhaar_number' => $aadhaarNumber,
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
                'income_range' => $income,
                'experience' => $experience,
                'is_pep' => $isPep,
                'declaration_accepted' => true,
                'declaration_accepted_at' => now(),
                'ip_address' => $request->ip(),
                'user_agent' => substr((string) $request->userAgent(), 0, 500),
                'verification_status' => 'pending',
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

            $kyc = KycProfile::updateOrCreate(
                ['user_id' => $user->id],
                $kycData
            );

            $refId = 'MV-KYC-' . str_pad((string) $kyc->id, 6, '0', STR_PAD_LEFT);

            // Generate onsite Admin Notification
            AdminNotification::create([
                'type' => 'kyc_submission',
                'title' => 'New KYC Submitted',
                'message' => "Client {$fullName} submitted KYC documents for verification.",
                'data' => [
                    'kyc_profile_id' => $kyc->id,
                    'user_id' => $user->id,
                    'client_name' => $fullName,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'pan_number' => $kyc->pan_number,
                    'reference_id' => $refId,
                ],
                'link' => "kyc/show/{$kyc->id}",
                'kyc_profile_id' => $kyc->id,
                'user_id' => $user->id,
                'is_read' => false,
            ]);

            $mitcProfile = app(\App\Services\MitcProfileService::class)->createOrUpdateFromKyc($kyc, $user, $request, $shouldSendWelcome);

            if ($shouldSendWelcome && $plainPassword) {
                $pdfPath = null;
                $pdfName = null;
                if ($mitcProfile) {
                    try {
                        $pdfInfo = app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($mitcProfile);
                        $pdfPath = $pdfInfo['storage_path'] ?? null;
                        $pdfName = $pdfInfo['file_name'] ?? null;
                    } catch (\Throwable $e) {
                        \Illuminate\Support\Facades\Log::warning('Could not attach MITC PDF to website welcome email: ' . $e->getMessage());
                    }
                }
                app(\App\Services\AuthEmailService::class)->sendWelcomeClient($user, $plainPassword, url('/client-login'), $pdfPath, $pdfName);
            }

            $digioSession = null;
            $digioService = app(\App\Services\DigioKycService::class);
            if ($digioService->isEnabled() && $digioService->isConfigured()) {
                try {
                    $digioSession = $digioService->createKycRequest($kyc);
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning('Digio auto-init on Website KYC submit failed: ' . $e->getMessage());
                }
            }

            return response()->json([
                'success' => true,
                'referenceId' => $refId,
                'message' => "KYC Verification Application Submitted Successfully! Reference ID: {$refId}",
                'applicantName' => $user->name,
                'status' => 'pending',
                'mitc_created' => (bool) $mitcProfile,
                'mitc_id' => $mitcProfile?->id,
                'digio' => $digioSession,
            ], 201);
        });
    }

    /**
     * Handle public website contact inquiry submission.
     */
    public function submitContact(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:25'],
            'subject' => ['nullable', 'string', 'max:255'],
            'message' => ['required', 'string', 'max:5000'],
        ]);

        $inquiry = ContactInquiry::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'phone' => $validated['phone'] ?? null,
            'subject' => $validated['subject'] ?? 'General Website Inquiry',
            'message' => $validated['message'],
            'status' => 'new',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Your inquiry has been submitted successfully! Our compliance desk will reach out shortly.',
            'inquiry_id' => $inquiry->id,
        ], 201);
    }

    /**
     * Get active blog posts / research articles for website.
     */
    public function blogs(Request $request): JsonResponse
    {
        $query = BlogPost::query()
            ->whereIn('status', ['active', 'published'])
            ->with(['category', 'author'])
            ->orderByDesc('published_at')
            ->orderByDesc('created_at');

        if ($cat = $request->query('category')) {
            $query->whereHas('category', function ($q) use ($cat) {
                $q->where('slug', $cat);
            });
        }

        $limit = $request->query('limit', 12);
        $posts = $query->take((int) $limit)->get()->map(function ($post) {
            return [
                'id' => $post->id,
                'uuid' => $post->uuid,
                'title' => $post->title,
                'slug' => $post->slug,
                'excerpt' => $post->excerpt,
                'content' => $post->content,
                'featured_image' => $post->featured_image,
                'featured_image_url' => $post->featured_image_url,
                'published_at' => $post->published_at?->format('d M Y') ?? $post->created_at->format('d M Y'),
                'published_iso' => $post->published_at?->toIso8601String() ?? $post->created_at->toIso8601String(),
                'category' => $post->category ? [
                    'id' => $post->category->id,
                    'name' => $post->category->name,
                    'slug' => $post->category->slug,
                ] : null,
                'author' => $post->author?->name ?? 'Research Desk',
            ];
        });

        return response()->json([
            'success' => true,
            'count' => $posts->count(),
            'data' => $posts,
        ]);
    }

    /**
     * Alias for blogs endpoint for research page.
     */
    public function research(Request $request): JsonResponse
    {
        return $this->blogs($request);
    }

    /**
     * Get single blog post by slug.
     */
    public function blogDetail(string $slug): JsonResponse
    {
        $post = BlogPost::whereIn('status', ['active', 'published'])
            ->where('slug', $slug)
            ->with(['category', 'author'])
            ->first();

        if (! $post) {
            return response()->json([
                'success' => false,
                'message' => "Blog post '{$slug}' not found.",
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $post->id,
                'uuid' => $post->uuid,
                'title' => $post->title,
                'slug' => $post->slug,
                'excerpt' => $post->excerpt,
                'content' => $post->content,
                'featured_image' => $post->featured_image,
                'featured_image_url' => $post->featured_image_url,
                'published_at' => $post->published_at?->format('d M Y') ?? $post->created_at->format('d M Y'),
                'published_iso' => $post->published_at?->toIso8601String() ?? $post->created_at->toIso8601String(),
                'meta_title' => $post->meta_title ?: $post->title,
                'meta_description' => $post->meta_description ?: $post->excerpt,
                'category' => $post->category ? [
                    'id' => $post->category->id,
                    'name' => $post->category->name,
                    'slug' => $post->category->slug,
                ] : null,
                'author' => $post->author?->name ?? 'Research Desk',
            ],
        ]);
    }

    /**
     * Get active legal page by slug.
     */
    public function legalPage(string $slug): JsonResponse
    {
        $page = LegalPage::whereIn('status', ['active', 'published'])
            ->where('slug', $slug)
            ->first();

        if (! $page) {
            return response()->json([
                'success' => false,
                'message' => "Legal page '{$slug}' not found.",
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $page->id,
                'uuid' => $page->uuid,
                'title' => $page->title,
                'slug' => $page->slug,
                'page_type' => $page->page_type,
                'content' => $page->content,
                'version' => $page->version,
                'effective_date' => $page->effective_date?->format('Y-m-d'),
                'status' => $page->status,
                'updated_at' => $page->updated_at?->toIso8601String(),
            ],
        ]);
    }

    /**
     * Get all active legal pages list.
     */
    public function legalPages(): JsonResponse
    {
        $pages = LegalPage::whereIn('status', ['active', 'published'])
            ->orderBy('id', 'asc')
            ->get(['id', 'uuid', 'title', 'slug', 'page_type', 'version', 'effective_date', 'status']);

        return response()->json([
            'success' => true,
            'data' => $pages,
        ]);
    }

    /**
     * Handle decoupled/API website MITC agreement form submission.
     */
    public function submitMitc(Request $request): JsonResponse
    {
        $request->validate([
            'fullName' => ['required_without_all:name,full_name', 'string', 'max:255'],
            'full_name' => ['nullable', 'string', 'max:255'],
            'name' => ['nullable', 'string', 'max:255'],
            'fatherName' => ['nullable', 'string', 'max:255'],
            'father_name' => ['nullable', 'string', 'max:255'],
            'dob' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:' . now()->subYears(18)->format('Y-m-d')],
            'mobile' => ['required_without:phone', 'string', 'max:25'],
            'phone' => ['nullable', 'string', 'max:25'],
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

        return DB::transaction(function () use ($request) {
            $fullName = trim((string) $request->input('fullName', $request->input('full_name', $request->input('name', ''))));
            $fatherName = $request->input('fatherName', $request->input('father_name'));
            $dob = $request->input('dob', $request->input('date_of_birth'));
            $mobile = trim((string) $request->input('mobile', $request->input('phone', '')));
            $email = strtolower(trim((string) $request->input('email', '')));
            $panInput = $request->input('pan', $request->input('pan_number'));
            $panClean = !empty($panInput) ? strtoupper(trim((string) $panInput)) : null;
            $address = trim((string) $request->input('address', ''));

            /** @var User|null $authUser */
            $authUser = auth('web')->user();

            // Check if an active MITC agreement (pending or verified) already exists by email or mobile
            $excludeMitcId = ($authUser?->mitcProfile?->verification_status === 'rejected') ? $authUser->mitcProfile->id : null;
            $excludeMitcUserId = ($authUser?->mitcProfile?->verification_status === 'rejected') ? $authUser->id : null;
            $existingActiveMitc = \App\Services\MitcProfileService::findExistingActiveMitc($email, $mobile, $excludeMitcId, $excludeMitcUserId);
            if ($existingActiveMitc) {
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

            $signaturePath = null;
            if ($request->hasFile('signature')) {
                $signaturePath = $request->file('signature')->store('mitc-docs', 'local');
            } elseif ($request->hasFile('signature_image')) {
                $signaturePath = $request->file('signature_image')->store('mitc-docs', 'local');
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
                    : ('client_' . time() . '_' . rand(1000, 9999) . '@worthmarket.client');

                // Find user by email or mobile
                $user = User::where('email', $userEmail)->first();
                if (!$user && !empty($mobile)) {
                    $cleanMobile = preg_replace('/\D/', '', $mobile);
                    $last10 = substr($cleanMobile, -10);
                    if (!empty($last10)) {
                        $user = User::where('phone', $mobile)
                            ->orWhere('phone', 'like', "%{$last10}")
                            ->first();
                    }
                }

                $isNewUser = false;
                if (!$user) {
                    $user = new User();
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
                    // Generate secure initial password for newly onboarded client
                    $plainPassword = 'MR@' . random_int(100000, 999999);
                    $user->password = $plainPassword;
                }
                $user->save();

                // Dispatch Registration Welcome Email if valid email provided
                if ($isNewUser && filter_var($userEmail, FILTER_VALIDATE_EMAIL) && !str_ends_with($userEmail, '@worthmarket.client')) {
                    app(\App\Services\AuthEmailService::class)->sendWelcomeClient($user, $plainPassword, url('/client/login'));
                }
            }

            // Handle existing MITC profile and documents
            $existingMitc = MitcProfile::where('user_id', $user->id)
                ->orWhere('email', $userEmail)
                ->latest()
                ->first();

            $agreementPath = null;
            if ($request->hasFile('agreement')) {
                $agreementPath = $request->file('agreement')->store('mitc-docs', 'local');
            } elseif ($request->hasFile('agreement_document')) {
                $agreementPath = $request->file('agreement_document')->store('mitc-docs', 'local');
            } elseif ($existingMitc?->agreement_document) {
                $agreementPath = $existingMitc->agreement_document;
            }

            if ($existingMitc?->signature_image && empty($signaturePath)) {
                $signaturePath = $existingMitc->signature_image;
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
                $masterTemplate = Setting::get('mitc_agreement_template') ?: MitcHelper::getDefaultTemplate();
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
            $mitc = MitcProfile::updateOrCreate(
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

            $refId = 'MV-MITC-' . str_pad((string) $mitc->id, 6, '0', STR_PAD_LEFT);

            // Generate onsite Admin Notification specifically for MITC
            AdminNotification::create([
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

            return response()->json([
                'success' => true,
                'referenceId' => $refId,
                'message' => "MITC Agreement Submitted Successfully! Reference ID: {$refId}",
                'applicantName' => $fullName,
                'status' => 'pending',
            ], 201);
        });
    }

    /**
     * Get live stock market ticker data.
     */
    public function marketTicker(): JsonResponse
    {
        $data = app(\App\Services\SiteDataService::class)->getMarketTickerData();
        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }
}
