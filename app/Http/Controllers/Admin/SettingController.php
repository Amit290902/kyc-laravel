<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

use App\Support\MitcHelper;
use App\Support\WelcomeMailHelper;

class SettingController extends Controller
{
    public function index()
    {
        $admin = auth('admin')->user();
        if ($admin && ! $admin->hasPermission('settings', 'show')) {
            return ApiResponse::error('Unauthorized: You do not have permission to view settings.', 403);
        }

        $settings = Setting::all();
        $grouped = $settings->groupBy('group');
        $map = $settings->pluck('value', 'key')->toArray();

        if (empty($map['mitc_agreement_template'])) {
            $map['mitc_agreement_template'] = MitcHelper::getDefaultTemplate();
        }

        if (! isset($map['services_expired_alert_days']) || $map['services_expired_alert_days'] === '') {
            $map['services_expired_alert_days'] = '-3, -2, 0, 2, 3';
        }

        if (empty($map['site_disclaimer_content'])) {
            $map['site_disclaimer_content'] = app(\App\Services\SiteDataService::class)->getDefaultDisclaimerContent();
        }

        if (empty($map['welcome_mail_subject'])) {
            $map['welcome_mail_subject'] = WelcomeMailHelper::getDefaultSubject();
        }

        if (empty($map['welcome_mail_content'])) {
            $map['welcome_mail_content'] = WelcomeMailHelper::getDefaultTemplate();
        }

        $defaultPaymentSettings = [
            'payment_bank_name' => 'M Small Finance Bank',
            'payment_account_name' => 'Worth Market Research Services',
            'payment_account_number' => '1234567890',
            'payment_ifsc' => 'SBI000000',
            'payment_swift_code' => 'ABCDIIII',
            'payment_account_type' => 'Current Account',
            'payment_branch' => 'Main Branch',
            'payment_upi_id' => 'money@marketservice',
            'payment_upi_name' => 'Worth Market Research Services',
            'payment_note' => 'Choose your preferred payment method to activate your Worth Market Research services instantly via encrypted gateway.',
        ];

        foreach ($defaultPaymentSettings as $dKey => $dVal) {
            if (!isset($map[$dKey]) || $map[$dKey] === '') {
                $map[$dKey] = $dVal;
            }
        }

        return ApiResponse::success([
            'settings' => $settings,
            'grouped' => $grouped,
            'map' => $map,
        ]);
    }

    public function update(Request $request)
    {
        $admin = auth('admin')->user();
        if ($admin && ! $admin->hasPermission('settings', 'edit')) {
            return ApiResponse::error('Unauthorized: You do not have permission to update settings.', 403);
        }

        // Strict file format validation for payment_qr (only png, jpg, jpeg)
        if ($request->hasFile('payment_qr')) {
            $file = $request->file('payment_qr');
            $ext = strtolower($file->getClientOriginalExtension() ?: '');
            $mime = strtolower((string) $file->getMimeType());

            if (!in_array($ext, ['png', 'jpg', 'jpeg'], true) || !in_array($mime, ['image/png', 'image/jpeg', 'image/jpg'], true)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.',
                    'errors' => [
                        'payment_qr' => ['Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.'],
                    ],
                ], 422);
            }
        }

        if ($request->filled('payment_qr_base64')) {
            $rawBase64 = (string) $request->input('payment_qr_base64');
            if (!preg_match('/^data:image\/(png|jpe?g);base64,/i', $rawBase64)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.',
                    'errors' => [
                        'payment_qr' => ['Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.'],
                    ],
                ], 422);
            }
        }

        $payload = $request->input('settings', []);
        if (is_string($payload)) {
            $payload = json_decode($payload, true) ?: [];
        }

        // 1. Branding image definitions
        $imageDefinitions = [
            'site_logo' => [
                'label' => 'Website Main Logo',
                'group' => 'branding',
            ],
            'admin_logo' => [
                'label' => 'Admin Panel Logo',
                'group' => 'branding',
            ],
            'regular_admin_logo' => [
                'label' => 'Sub-Admin / Regular Admin Panel Logo',
                'group' => 'branding',
            ],
            'sub_admin_logo' => [
                'label' => 'Sub-Admin / Regular Admin Panel Logo',
                'group' => 'branding',
            ],
            'site_favicon' => [
                'label' => 'Website Favicon',
                'group' => 'branding',
            ],
            'admin_favicon' => [
                'label' => 'Admin Panel Favicon',
                'group' => 'branding',
            ],
            'regular_admin_favicon' => [
                'label' => 'Sub-Admin / Regular Admin Panel Favicon',
                'group' => 'branding',
            ],
            'sub_admin_favicon' => [
                'label' => 'Sub-Admin / Regular Admin Panel Favicon',
                'group' => 'branding',
            ],
            'site_loader' => [
                'label' => 'Website Preloader Image',
                'group' => 'branding',
            ],
            'payment_qr' => [
                'label' => 'Payment UPI QR Code',
                'group' => 'payment',
            ],
            'invoice_signature' => [
                'label' => 'Invoice Authorized Signature',
                'group' => 'invoice',
            ],
            'favicon' => [
                'label' => 'Website Favicon',
                'group' => 'branding',
            ],
        ];

        // Filter out branding image keys from general text payload
        // so text settings NEVER overwrite branding paths or blank them out
        $brandingKeys = array_keys($imageDefinitions);
        foreach ($brandingKeys as $bKey) {
            unset($payload[$bKey]);
        }

        // Validate and normalize Services Expired Alert day offsets (Task 1)
        if (array_key_exists('services_expired_alert_days', $payload)) {
            $rawOffsets = trim((string) $payload['services_expired_alert_days']);
            if ($rawOffsets === '') {
                $payload['services_expired_alert_days'] = '';
            } else {
                $parts = array_map('trim', explode(',', $rawOffsets));
                $validOffsets = [];
                foreach ($parts as $part) {
                    if ($part === '') {
                        continue;
                    }
                    if (! preg_match('/^-?\d+$/', $part)) {
                        return response()->json([
                            'success' => false,
                            'message' => "Invalid day offset '{$part}'. Services Expired Alert must contain only valid comma-separated integers (e.g. -3, -2, 0, 2, 3).",
                            'errors' => [
                                'services_expired_alert_days' => ["Invalid day offset '{$part}'. Only comma-separated integers are allowed."],
                            ],
                        ], 422);
                    }
                    $validOffsets[] = (int) $part;
                }
                $validOffsets = array_values(array_unique($validOffsets));
                sort($validOffsets, SORT_NUMERIC);
                $payload['services_expired_alert_days'] = implode(', ', $validOffsets);
            }
        }

        // 2. Save text settings
        foreach ($payload as $key => $val) {
            $group = 'general';
            $label = null;
            if ($key === 'services_expired_alert_days') {
                $group = 'logic';
                $label = 'Services Expired Alert Days';
            } elseif (str_starts_with($key, 'payment_')) {
                $group = 'payment';
            } elseif ($key === 'mitc_agreement_template') {
                $group = 'mitc';
            } elseif ($key === 'site_disclaimer_content') {
                $group = 'disclaimer';
                $label = 'Site Disclaimer Content';
            } elseif (str_starts_with($key, 'welcome_mail_')) {
                $group = 'welcome_mail';
                $label = $key === 'welcome_mail_subject' ? 'Welcome Mail Subject' : 'Welcome Mail Content';
            } elseif ($key === 'company_gstin') {
                $group = 'gst';
                $label = 'Company GST Number';
                $val = $val !== null ? strtoupper(trim((string) $val)) : '';
            } elseif (str_starts_with($key, 'invoice_') || $key === 'company_pan') {
                $group = 'invoice';
                if ($key === 'company_pan') {
                    $val = $val !== null ? strtoupper(trim((string) $val)) : '';
                }
            }

            Setting::updateOrCreate(
                ['key' => $key],
                [
                    'value' => $val,
                    'type' => 'text',
                    'group' => $group,
                    'label' => $label,
                ]
            );
        }

        // 3. Process image removals
        foreach ($imageDefinitions as $fileKey => $meta) {
            if ($request->boolean("remove_{$fileKey}") || $request->input("remove_{$fileKey}") === '1') {
                Setting::where('key', $fileKey)->update(['value' => null]);
                if ($fileKey === 'site_favicon') {
                    Setting::where('key', 'favicon')->update(['value' => null]);
                } elseif ($fileKey === 'favicon') {
                    Setting::where('key', 'site_favicon')->update(['value' => null]);
                } elseif ($fileKey === 'regular_admin_logo') {
                    Setting::where('key', 'sub_admin_logo')->update(['value' => null]);
                } elseif ($fileKey === 'sub_admin_logo') {
                    Setting::where('key', 'regular_admin_logo')->update(['value' => null]);
                } elseif ($fileKey === 'regular_admin_favicon') {
                    Setting::where('key', 'sub_admin_favicon')->update(['value' => null]);
                } elseif ($fileKey === 'sub_admin_favicon') {
                    Setting::where('key', 'regular_admin_favicon')->update(['value' => null]);
                }
            }
        }

        // 4. Process image uploads (supports both standard file upload & base64 fallback)
        $uploadedAny = false;
        foreach ($imageDefinitions as $fileKey => $meta) {
            $hasDirectFile = $request->hasFile($fileKey);
            $hasBase64 = $request->filled("{$fileKey}_base64");

            if ($hasDirectFile || $hasBase64) {
                $filename = null;
                $storedDiskFile = null;

                if ($hasDirectFile) {
                    $file = $request->file($fileKey);
                    if ($file && $file->isValid()) {
                        $ext = strtolower($file->getClientOriginalExtension() ?: 'png');
                        if ($fileKey === 'payment_qr' && !in_array($ext, ['png', 'jpg', 'jpeg'], true)) {
                            return response()->json([
                                'success' => false,
                                'message' => 'Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.',
                                'errors' => [
                                    'payment_qr' => ['Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.'],
                                ],
                            ], 422);
                        }
                        $filename = "{$fileKey}_" . time() . ".{$ext}";
                        $path = $file->storeAs('branding', $filename, 'public');
                        $storedDiskFile = Storage::disk('public')->path($path);
                    }
                }

                if (!$filename && $hasBase64) {
                    $rawBase64 = (string) $request->input("{$fileKey}_base64");
                    $ext = 'png';
                    if (preg_match('/^data:image\/([a-zA-Z0-9_\-+]+);base64,/', $rawBase64, $m)) {
                        $ext = strtolower($m[1]);
                        if ($ext === 'jpeg') $ext = 'jpg';
                        if ($ext === 'x-icon' || $ext === 'vnd.microsoft.icon') $ext = 'ico';
                        if ($ext === 'svg+xml') $ext = 'svg';
                        $rawBase64 = substr($rawBase64, strpos($rawBase64, ',') + 1);
                    }
                    $binary = base64_decode($rawBase64);
                    if ($binary !== false) {
                        $filename = "{$fileKey}_" . time() . ".{$ext}";
                        Storage::disk('public')->put('branding/' . $filename, $binary);
                        $storedDiskFile = Storage::disk('public')->path('branding/' . $filename);
                    }
                }

                if ($filename && $storedDiskFile && file_exists($storedDiskFile)) {
                    $publicUrl = '/storage/branding/' . $filename;

                    // Physical copies to public directories & root fallback files
                    try {
                        $publicStorageDir = public_path('storage/branding');
                        if (!is_dir($publicStorageDir)) @mkdir($publicStorageDir, 0755, true);
                        @copy($storedDiskFile, $publicStorageDir . DIRECTORY_SEPARATOR . $filename);

                        if (!app()->runningUnitTests()) {
                            $publicBrandingDir = public_path('branding');
                            if (!is_dir($publicBrandingDir)) @mkdir($publicBrandingDir, 0755, true);
                            @copy($storedDiskFile, $publicBrandingDir . DIRECTORY_SEPARATOR . $filename);

                            if ($fileKey === 'admin_logo') {
                                @copy($storedDiskFile, public_path('sidebar-logo.png'));
                                @copy($storedDiskFile, public_path('client-logo.png'));
                            } elseif ($fileKey === 'regular_admin_logo' || $fileKey === 'sub_admin_logo') {
                                @copy($storedDiskFile, public_path('regular-admin-logo.png'));
                            } elseif ($fileKey === 'regular_admin_favicon' || $fileKey === 'sub_admin_favicon') {
                                @copy($storedDiskFile, public_path('regular-admin-favicon.ico'));
                            } elseif ($fileKey === 'site_logo') {
                                @copy($storedDiskFile, public_path('worthmarket-logo-transparent.webp'));
                                @copy($storedDiskFile, public_path('logo.png'));
                            } elseif (in_array($fileKey, ['site_favicon', 'admin_favicon', 'favicon'])) {
                                @copy($storedDiskFile, public_path('favicon.ico'));
                            } elseif ($fileKey === 'site_loader') {
                                @copy($storedDiskFile, public_path('loader-logo-mark.png'));
                            } elseif ($fileKey === 'payment_qr') {
                                @copy($storedDiskFile, public_path('payment-qr.png'));
                            }
                        }
                    } catch (\Throwable $e) {
                        // Non-fatal fallback
                    }

                    Setting::updateOrCreate(
                        ['key' => $fileKey],
                        [
                            'value' => $publicUrl,
                            'type' => 'image',
                            'group' => $meta['group'],
                            'label' => $meta['label'],
                        ]
                    );

                    if ($fileKey === 'site_favicon') {
                        Setting::updateOrCreate(
                            ['key' => 'favicon'],
                            ['value' => $publicUrl, 'type' => 'image', 'group' => 'branding', 'label' => 'Website Favicon']
                        );
                    } elseif ($fileKey === 'favicon') {
                        Setting::updateOrCreate(
                            ['key' => 'site_favicon'],
                            ['value' => $publicUrl, 'type' => 'image', 'group' => 'branding', 'label' => 'Website Favicon']
                        );
                    }

                    if ($fileKey === 'site_logo') {
                        Setting::updateOrCreate(
                            ['key' => 'logo'],
                            ['value' => $publicUrl, 'type' => 'image', 'group' => 'branding', 'label' => 'Website Main Logo']
                        );
                    }

                    if ($fileKey === 'regular_admin_logo') {
                        Setting::updateOrCreate(
                            ['key' => 'sub_admin_logo'],
                            ['value' => $publicUrl, 'type' => 'image', 'group' => 'branding', 'label' => 'Sub-Admin / Regular Admin Panel Logo']
                        );
                    } elseif ($fileKey === 'sub_admin_logo') {
                        Setting::updateOrCreate(
                            ['key' => 'regular_admin_logo'],
                            ['value' => $publicUrl, 'type' => 'image', 'group' => 'branding', 'label' => 'Sub-Admin / Regular Admin Panel Logo']
                        );
                    }

                    if ($fileKey === 'regular_admin_favicon') {
                        Setting::updateOrCreate(
                            ['key' => 'sub_admin_favicon'],
                            ['value' => $publicUrl, 'type' => 'image', 'group' => 'branding', 'label' => 'Sub-Admin / Regular Admin Panel Favicon']
                        );
                    } elseif ($fileKey === 'sub_admin_favicon') {
                        Setting::updateOrCreate(
                            ['key' => 'regular_admin_favicon'],
                            ['value' => $publicUrl, 'type' => 'image', 'group' => 'branding', 'label' => 'Sub-Admin / Regular Admin Panel Favicon']
                        );
                    }

                    $uploadedAny = true;
                }
            }
        }

        if ($uploadedAny) {
            Setting::updateOrCreate(
                ['key' => 'branding_version'],
                ['value' => (string) time(), 'type' => 'text', 'group' => 'branding', 'label' => 'Branding Version']
            );
        }

        $all = Setting::all()->pluck('value', 'key');

        return ApiResponse::success([
            'map' => $all,
            'settings' => Setting::all(),
        ], 'Settings updated successfully.');
    }

    /**
     * Trigger Service Expiry Alerts on demand from the Super Admin Panel.
     * Useful for manual testing, immediate dispatch, and debugging.
     */
    public function triggerExpiryAlerts(Request $request, \App\Services\ServiceExpiryAlertService $service)
    {
        $admin = auth('admin')->user();
        if ($admin && ! $admin->hasPermission('settings', 'edit')) {
            return ApiResponse::error('Unauthorized: You do not have permission to trigger service expiry alerts.', 403);
        }

        $referenceDate = null;
        if ($request->filled('date')) {
            try {
                $referenceDate = \Carbon\Carbon::parse($request->input('date'))->startOfDay();
            } catch (\Throwable $e) {
                return ApiResponse::error("Invalid date format: {$request->input('date')}. Expected YYYY-MM-DD.", 422);
            }
        }

        $force = $request->boolean('force') || $request->input('force') === '1' || $request->input('force') === 'true';

        try {
            $result = $service->processAlerts($referenceDate, $force);

            return ApiResponse::success($result, 'Service expiry alert process completed.');
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('SettingController: Trigger expiry alerts failed: ' . $e->getMessage());

            return ApiResponse::error('Execution error: ' . $e->getMessage(), 500);
        }
    }
}
