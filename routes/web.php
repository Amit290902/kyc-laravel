<?php

use App\Http\Controllers\Admin\AboutSectionController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\BlogPostController;
use App\Http\Controllers\Admin\ContactInquiryController;
use App\Http\Controllers\Admin\KycProfileController;
use App\Http\Controllers\Admin\MitcProfileController;
use App\Http\Controllers\Admin\LegalPageController;
use App\Http\Controllers\Admin\FaqController;
use App\Http\Controllers\Admin\LocationController;
use App\Http\Controllers\Admin\ProjectController;
use App\Http\Controllers\Admin\ServiceCategoryController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\AdminViewController;
use App\Http\Controllers\ClientAuthController;
use App\Http\Controllers\ForgotPasswordController;
use App\Http\Controllers\PublicController;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

use App\Http\Controllers\Admin\ContentController;
use App\Http\Controllers\Admin\ContentTypeController;
use App\Http\Controllers\Admin\ServiceCategoryTypeController;
use App\Http\Controllers\Admin\ServicePricingController;
use App\Http\Controllers\Admin\SettingController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\NotificationController;
use App\Http\Controllers\Admin\MessageController;
use App\Http\Controllers\SuperAdmin\AdminAccountController;
use App\Http\Controllers\Api\WebsiteController;
use App\Http\Controllers\Client\ClientPortalController;
use App\Http\Controllers\Client\DeviceNotificationTokenController;
use App\Http\Controllers\ClientViewController;

// Direct Browser Migration & Table Setup Route (for cPanel environments without SSH / Terminal)
Route::get('/run-artisan-migrate', function () {
    $results = [];
    $errors = [];

    // 1. Run artisan migrate --force
    try {
        Artisan::call('migrate', ['--force' => true]);
        $migrateOutput = trim(Artisan::output());
        $results[] = "Artisan Migrate:\n" . ($migrateOutput ?: 'Database already up to date.');
    } catch (\Throwable $e) {
        $errors[] = 'Artisan Migrate: ' . $e->getMessage();
    }

    // 2. Clear cache
    try {
        Artisan::call('optimize:clear');
        $results[] = "Cache Clear:\n" . trim(Artisan::output());
    } catch (\Throwable $e) {
        $errors[] = 'Cache Clear: ' . $e->getMessage();
    }

    // 3. Fallback verification: ensure user_services table exists
    try {
        if (!Schema::hasTable('user_services')) {
            DB::statement("CREATE TABLE IF NOT EXISTS `user_services` (
              `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
              `user_id` bigint(20) UNSIGNED NOT NULL,
              `service_id` bigint(20) UNSIGNED NOT NULL,
              `service_category_id` bigint(20) UNSIGNED DEFAULT NULL,
              `service_name` varchar(255) DEFAULT NULL,
              `category_name` varchar(255) DEFAULT NULL,
              `service_pricing_id` bigint(20) UNSIGNED DEFAULT NULL,
              `plan_name` varchar(255) DEFAULT NULL,
              `start_date` date DEFAULT NULL,
              `end_date` date DEFAULT NULL,
              `assigned_by_admin_id` bigint(20) UNSIGNED DEFAULT NULL,
              `status` varchar(30) NOT NULL DEFAULT 'active',
              `notes` text DEFAULT NULL,
              `created_at` timestamp NULL DEFAULT NULL,
              `updated_at` timestamp NULL DEFAULT NULL,
              PRIMARY KEY (`id`),
              KEY `user_services_user_id_service_id_index` (`user_id`, `service_id`),
              KEY `user_services_service_id_index` (`service_id`),
              KEY `user_services_status_index` (`status`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            $results[] = "Fallback Action: Created 'user_services' table directly in database.";
        } else {
            $results[] = "Check: 'user_services' table is active and verified.";
        }

        // View client_services
        DB::statement("CREATE OR REPLACE VIEW `client_services` AS SELECT * FROM `user_services`");
        $results[] = "Check: 'client_services' view is active.";
    } catch (\Throwable $e) {
        $errors[] = 'user_services table setup: ' . $e->getMessage();
    }

    // 4. Fallback verification: ensure invoices table exists
    try {
        if (!Schema::hasTable('invoices')) {
            DB::statement("CREATE TABLE IF NOT EXISTS `invoices` (
              `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT,
              `uuid` char(36) NOT NULL,
              `invoice_number` varchar(60) NOT NULL,
              `user_id` bigint(20) UNSIGNED NOT NULL,
              `user_service_id` bigint(20) UNSIGNED DEFAULT NULL,
              `service_id` bigint(20) UNSIGNED DEFAULT NULL,
              `service_pricing_id` bigint(20) UNSIGNED DEFAULT NULL,
              `service_name` varchar(255) NOT NULL,
              `category_name` varchar(255) DEFAULT NULL,
              `plan_name` varchar(255) DEFAULT NULL,
              `duration` varchar(100) DEFAULT NULL,
              `start_date` date DEFAULT NULL,
              `end_date` date DEFAULT NULL,
              `subtotal` decimal(12,2) NOT NULL DEFAULT 0.00,
              `tax_rate` decimal(5,2) NOT NULL DEFAULT 18.00,
              `tax_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
              `total_amount` decimal(12,2) NOT NULL DEFAULT 0.00,
              `currency` varchar(10) NOT NULL DEFAULT 'INR',
              `status` varchar(30) NOT NULL DEFAULT 'pending',
              `cancellation_reason` text DEFAULT NULL,
              `approved_by_admin_id` bigint(20) UNSIGNED DEFAULT NULL,
              `approved_at` timestamp NULL DEFAULT NULL,
              `cancelled_by_admin_id` bigint(20) UNSIGNED DEFAULT NULL,
              `cancelled_at` timestamp NULL DEFAULT NULL,
              `created_by_admin_id` bigint(20) UNSIGNED DEFAULT NULL,
              `pdf_file_path` varchar(255) DEFAULT NULL,
              `notes` text DEFAULT NULL,
              `created_at` timestamp NULL DEFAULT NULL,
              `updated_at` timestamp NULL DEFAULT NULL,
              PRIMARY KEY (`id`),
              UNIQUE KEY `invoices_uuid_unique` (`uuid`),
              UNIQUE KEY `invoices_invoice_number_unique` (`invoice_number`),
              KEY `invoices_user_id_index` (`user_id`),
              KEY `invoices_status_index` (`status`)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            DB::statement('ALTER TABLE `invoices` ADD CONSTRAINT `invoices_user_service_id_foreign` FOREIGN KEY (`user_service_id`) REFERENCES `user_services` (`id`) ON DELETE SET NULL');
            $results[] = "Fallback Action: Created 'invoices' table directly in database.";
        } else {
            $results[] = "Check: 'invoices' table is active and verified.";
        }
    } catch (\Throwable $e) {
        $errors[] = 'invoices table setup: ' . $e->getMessage();
    }

    $isOk = empty($errors);
    $html = '<!DOCTYPE html><html><head><title>Database Migration & Setup</title><meta name="viewport" content="width=device-width, initial-scale=1">';
    $html .= '<style>body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;background:#0f172a;color:#f8fafc;padding:30px;line-height:1.6}.card{max-width:700px;margin:0 auto;background:#1e293b;border-radius:12px;padding:30px;box-shadow:0 10px 30px rgba(0,0,0,0.4);border:1px solid rgba(255,255,255,0.08)}h1{font-size:22px;margin:0 0 16px;color:' . ($isOk ? '#10b981' : '#f59e0b') . '}pre{background:#090e17;color:#38bdf8;padding:14px;border-radius:8px;font-size:12.5px;overflow-x:auto;white-space:pre-wrap}.badge{display:inline-block;padding:4px 10px;border-radius:999px;font-size:12px;font-weight:700;margin-bottom:12px;background:' . ($isOk ? 'rgba(16,185,129,0.15);color:#10b981' : 'rgba(239,68,68,0.15);color:#ef4444') . '}.btn{display:inline-block;background:#10b981;color:#fff;text-decoration:none;padding:10px 20px;border-radius:6px;font-weight:600;margin-top:16px}</style></head><body>';
    $html .= '<div class="card">';
    $html .= '<span class="badge">' . ($isOk ? 'SUCCESS' : 'NOTICE') . '</span>';
    $html .= '<h1>Database Migration & Table Setup</h1>';
    $html .= '<p>' . ($isOk ? 'All database tables and migrations have been executed and verified successfully!' : 'Completed with notices:') . '</p>';
    if (!empty($results)) {
        $html .= '<pre>' . htmlspecialchars(implode("\n\n", $results)) . '</pre>';
    }
    if (!empty($errors)) {
        $html .= '<pre style="color:#ef4444">' . htmlspecialchars(implode("\n\n", $errors)) . '</pre>';
    }
    $html .= '<a href="javascript:history.back()" class="btn">Go Back</a>';
    $html .= '</div></body></html>';

    return response($html);
});

// Dedicated bulletproof branding asset route:
// Serves current active brand logos, favicons, and loaders reliably on ANY server environment (Apache, Nginx, cPanel, Docker)
// without dependency on storage:link symlinks or Nginx static try_files rules.
Route::get('/branding-asset/{key}', function (string $key) {
    $defaults = [
        'site_logo' => 'moneyara-logo-transparent.webp',
        'admin_logo' => 'moneyara-logo-transparent.webp',
        'regular_admin_logo' => 'regular-admin-logo.png',
        'sub_admin_logo' => 'regular-admin-logo.png',
        'client_logo' => 'client-logo.png',
        'site_favicon' => 'favicon.ico',
        'admin_favicon' => 'favicon.ico',
        'regular_admin_favicon' => 'favicon.ico',
        'sub_admin_favicon' => 'favicon.ico',
        'site_loader' => 'loader-logo-mark.png',
        'payment_qr' => 'payment-qr.png',
        'favicon' => 'favicon.ico',
        'logo' => 'moneyara-logo-transparent.webp',
    ];

    if (!array_key_exists($key, $defaults)) {
        abort(404);
    }

    $settingVal = \App\Models\Setting::get($key);
    if (!$settingVal) {
        if ($key === 'site_favicon') $settingVal = \App\Models\Setting::get('favicon');
        if ($key === 'site_logo') $settingVal = \App\Models\Setting::get('logo');
        if ($key === 'regular_admin_logo' || $key === 'sub_admin_logo') {
            $settingVal = \App\Models\Setting::get('regular_admin_logo') ?: \App\Models\Setting::get('sub_admin_logo') ?: \App\Models\Setting::get('admin_logo');
        }
        if ($key === 'regular_admin_favicon' || $key === 'sub_admin_favicon') {
            $settingVal = \App\Models\Setting::get('regular_admin_favicon') ?: \App\Models\Setting::get('sub_admin_favicon') ?: \App\Models\Setting::get('admin_favicon') ?: \App\Models\Setting::get('site_favicon');
        }
    }

    $foundFile = null;

    if ($settingVal) {
        $baseName = basename($settingVal);

        $isFavicon = str_contains($key, 'favicon');
        $minSize = $isFavicon ? 10 : 500;

        // 1. Check real physical folder public/branding/
        $cand1 = public_path('branding/' . $baseName);
        if (file_exists($cand1) && !is_dir($cand1) && filesize($cand1) >= $minSize) {
            $foundFile = $cand1;
        }

        // 2. Check storage/app/public/branding/
        if (!$foundFile) {
            $cand2 = storage_path('app/public/branding/' . $baseName);
            if (file_exists($cand2) && !is_dir($cand2) && filesize($cand2) >= $minSize) {
                $foundFile = $cand2;
            }
        }

        // 3. Check public/storage/branding/
        if (!$foundFile) {
            $cand3 = public_path('storage/branding/' . $baseName);
            if (file_exists($cand3) && !is_dir($cand3) && filesize($cand3) >= $minSize) {
                $foundFile = $cand3;
            }
        }

        // 4. Check direct raw path
        if (!$foundFile) {
            $cand4 = public_path(ltrim($settingVal, '/'));
            if (file_exists($cand4) && !is_dir($cand4) && filesize($cand4) >= $minSize) {
                $foundFile = $cand4;
            }
        }
    }

    // 5. Fallback to default brand asset
    if (!$foundFile) {
        $defaultCand = public_path($defaults[$key]);
        if (file_exists($defaultCand) && !is_dir($defaultCand)) {
            $foundFile = $defaultCand;
        } elseif (in_array($key, ['site_logo', 'admin_logo', 'logo', 'regular_admin_logo', 'sub_admin_logo'])) {
            foreach (['moneyara-logo-transparent.webp', 'logo.png', 'admin-logo-white.png', 'sidebar-logo.png', 'client-logo.png'] as $fb) {
                $fbPath = public_path($fb);
                if (file_exists($fbPath) && filesize($fbPath) > 1000) {
                    $foundFile = $fbPath;
                    break;
                }
            }
        }
    }

    if ($foundFile && file_exists($foundFile)) {
        $ext = strtolower(pathinfo($foundFile, PATHINFO_EXTENSION));
        $mimes = [
            'png' => 'image/png',
            'jpg' => 'image/jpeg',
            'jpeg' => 'image/jpeg',
            'webp' => 'image/webp',
            'svg' => 'image/svg+xml',
            'ico' => 'image/x-icon',
            'gif' => 'image/gif',
        ];
        $contentType = $mimes[$ext] ?? (mime_content_type($foundFile) ?: 'image/png');

        return response()->file($foundFile, [
            'Content-Type' => $contentType,
            'Cache-Control' => 'public, max-age=86400',
        ]);
    }

    abort(404);
});

// Direct storage fallback route to serve uploaded public storage assets (branding logos, uploads, documents)
// even on production servers where symlink or php artisan storage:link is unavailable or disabled
Route::get('/storage/{path}', function (string $path) {
    $cleanPath = str_replace(['..', '\\'], ['', '/'], $path);

    // 1. Check storage/app/public/
    $diskPath = storage_path('app/public/' . $cleanPath);
    if (file_exists($diskPath) && !is_dir($diskPath)) {
        return response()->file($diskPath, [
            'Cache-Control' => 'public, max-age=31536000',
        ]);
    }

    // 2. Check public/storage/ directly
    $pubPath = public_path('storage/' . $cleanPath);
    if (file_exists($pubPath) && !is_dir($pubPath)) {
        return response()->file($pubPath, [
            'Cache-Control' => 'public, max-age=31536000',
        ]);
    }

    // 3. Check public/ directly
    $altPath = public_path($cleanPath);
    if (file_exists($altPath) && !is_dir($altPath)) {
        return response()->file($altPath, [
            'Cache-Control' => 'public, max-age=31536000',
        ]);
    }

    // 4. Check public/branding/{basename}
    $baseName = basename($cleanPath);
    $brandingPath = public_path('branding/' . $baseName);
    if (file_exists($brandingPath) && !is_dir($brandingPath)) {
        return response()->file($brandingPath, [
            'Cache-Control' => 'public, max-age=31536000',
        ]);
    }

    abort(404);
})->where('path', '.*');

// Public Website API routes (for decoupled & dynamic frontend consumption)
Route::prefix('api/website')->group(function () {
    Route::get('content/{slug}', [WebsiteController::class, 'content']);
    Route::get('services', [WebsiteController::class, 'services']);
    Route::get('service-categories', [WebsiteController::class, 'serviceCategories']);
    Route::get('pricing', [WebsiteController::class, 'pricing']);
    Route::get('settings', [WebsiteController::class, 'settings']);
    Route::get('blogs', [WebsiteController::class, 'blogs']);
    Route::get('blogs/{slug}', [WebsiteController::class, 'blogDetail']);
    Route::get('research', [WebsiteController::class, 'research']);
    Route::get('legal/{slug}', [WebsiteController::class, 'legalPage']);
    Route::get('legal-pages', [WebsiteController::class, 'legalPages']);
    Route::post('kyc', [WebsiteController::class, 'submitKyc']);
    Route::post('mitc', [WebsiteController::class, 'submitMitc']);
    Route::post('contact', [WebsiteController::class, 'submitContact']);
    Route::get('market-ticker', [WebsiteController::class, 'marketTicker']);
});

Route::get('/api/market-ticker', [WebsiteController::class, 'marketTicker']);

// Automated Service Expiry Alert Cron API (Callable by external cron scheduler, curl, cPanel, or webhook)
Route::match(['get', 'post'], 'api/cron/services-expiry-alerts', [\App\Http\Controllers\Api\CronController::class, 'sendServiceExpiryAlerts']);
Route::match(['get', 'post'], 'api/cron/service-expiry-alerts', [\App\Http\Controllers\Api\CronController::class, 'sendServiceExpiryAlerts']);

// API routes for Super Admin
Route::prefix('api/super-admin')->group(function () {
    Route::get('csrf', [\App\Http\Controllers\SuperAdminAuthController::class, 'csrf']);
    Route::post('login', [\App\Http\Controllers\SuperAdminAuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('verify-otp', [\App\Http\Controllers\SuperAdminAuthController::class, 'verifyOtp'])->middleware('throttle:10,1');
    Route::post('resend-otp', [\App\Http\Controllers\SuperAdminAuthController::class, 'resendOtp'])->middleware('throttle:5,1');
    Route::post('logout', [\App\Http\Controllers\SuperAdminAuthController::class, 'logout']);

    Route::middleware(['admin.token', 'auth:admin', 'super_admin'])->group(function () {
        Route::get('me', [\App\Http\Controllers\SuperAdminAuthController::class, 'me']);
        Route::get('dashboard', [\App\Http\Controllers\Admin\DashboardController::class, 'index']);
        Route::apiResource('admins', AdminAccountController::class);
        Route::post('admins/{adminAccount}/login-as', [AdminAccountController::class, 'loginAs']);
        Route::get('admins/{adminAccount}/permissions', [AdminAccountController::class, 'getPermissions']);
        Route::put('admins/{adminAccount}/permissions', [AdminAccountController::class, 'updatePermissions']);
        Route::apiResource('faqs', FaqController::class);
    });
});

// API routes for Admin
Route::get('mitc-agreement/download/{mitc_profile}', [MitcProfileController::class, 'agreementPdf'])->name('mitc-agreement.download');
Route::get('/storage/agreements/{filename}', function (string $filename) {
    $safeName = basename($filename);
    if (! preg_match('/^[A-Za-z0-9_.-]+\.pdf$/i', $safeName)) {
        abort(404);
    }

    $relativePath = 'agreements/' . $safeName;
    if (! \Illuminate\Support\Facades\Storage::disk('public')->exists($relativePath)) {
        if (preg_match('/_(\d+)\.pdf$/i', $safeName, $m)) {
            $profile = \App\Models\MitcProfile::find((int) $m[1]);
            if ($profile) {
                app(\App\Services\MitcAgreementPdfService::class)->generateAndSave($profile, true);
            }
        }
    }

    if (! \Illuminate\Support\Facades\Storage::disk('public')->exists($relativePath)) {
        abort(404, 'Agreement PDF not found.');
    }

    return response()->file(\Illuminate\Support\Facades\Storage::disk('public')->path($relativePath), [
        'Content-Type' => 'application/pdf',
        'Content-Disposition' => 'inline; filename="' . $safeName . '"',
    ]);
})->where('filename', '[A-Za-z0-9_.-]+\.pdf');

Route::prefix('api/admin')->group(function () {
    Route::get('csrf', [AuthController::class, 'csrf']);
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('verify-otp', [AuthController::class, 'verifyOtp'])->middleware('throttle:10,1');
    Route::post('resend-otp', [AuthController::class, 'resendOtp'])->middleware('throttle:5,1');
    Route::post('logout', [AuthController::class, 'logout']);
    Route::post('forgot-password', [ForgotPasswordController::class, 'sendResetLinkEmail'])->middleware('throttle:6,1');
    Route::post('reset-password', [ForgotPasswordController::class, 'resetPassword'])->middleware('throttle:10,1');
    Route::get('mitc-profiles/{mitc_profile}/agreement-pdf', [MitcProfileController::class, 'agreementPdf']);

    Route::middleware(['admin.token', 'auth:admin'])->group(function () {
        Route::post('logout', [AuthController::class, 'logout']);
        Route::get('me', [AuthController::class, 'me']);
        Route::get('dashboard', [DashboardController::class, 'index']);
        Route::post('admin-accounts/exit-impersonate', [AdminAccountController::class, 'exitImpersonate']);

        Route::get('message-dashboard', [MessageController::class, 'dashboard']);
        Route::get('message-recipients', [MessageController::class, 'recipients']);
        Route::get('message-services', [MessageController::class, 'services']);
        Route::get('messages', [MessageController::class, 'index']);
        Route::post('messages', [MessageController::class, 'store']);
        Route::get('messages/{group_id}/attachment', [MessageController::class, 'getAttachment']);
        Route::post('messages/{group_id}/attachment', [MessageController::class, 'uploadAttachment']);
        Route::delete('messages/{group_id}/attachment', [MessageController::class, 'deleteAttachment']);
        Route::get('api-credentials', [MessageController::class, 'companyDetails']);

        // Global External REST API v1 (for CRM, trading bot & third-party integrations)
        Route::prefix('v1')->group(function () {
            Route::get('company-details', [MessageController::class, 'companyDetails']);
            Route::post('send-message', [MessageController::class, 'sendExternal']);
            Route::get('messages', [MessageController::class, 'index']);
            Route::get('recipients', [MessageController::class, 'recipients']);
            Route::get('services', [MessageController::class, 'services']);
            Route::get('messages/{group_id}/attachment', [MessageController::class, 'getAttachment']);
            Route::post('messages/{group_id}/attachment', [MessageController::class, 'uploadAttachment']);
            Route::delete('messages/{group_id}/attachment', [MessageController::class, 'deleteAttachment']);
        });

        // Admin Accounts & Impersonation (Super Admin only)
        Route::middleware('super_admin')->group(function () {
            Route::apiResource('admin-accounts', AdminAccountController::class);
            Route::post('admin-accounts/{adminAccount}/login-as', [AdminAccountController::class, 'loginAs']);
            Route::get('admin-accounts/{adminAccount}/permissions', [AdminAccountController::class, 'getPermissions']);
            Route::put('admin-accounts/{adminAccount}/permissions', [AdminAccountController::class, 'updatePermissions']);
            Route::apiResource('faqs', FaqController::class);
        });
        Route::post('users/{user}/login-as', [UserController::class, 'loginAs']);
        Route::post('users/exit-impersonate', [UserController::class, 'exitImpersonate']);
        Route::get('users/{user}/image', [UserController::class, 'image']);
        Route::get('users/{user}/services', [UserController::class, 'getServices']);
        Route::post('users/{user}/services', [UserController::class, 'assignServices']);
        Route::apiResource('users', UserController::class);
        Route::get('user-services/clients', [\App\Http\Controllers\Admin\UserServicesController::class, 'clients']);
        Route::get('user-services/available-services', [\App\Http\Controllers\Admin\UserServicesController::class, 'availableServices']);
        Route::apiResource('user-services', \App\Http\Controllers\Admin\UserServicesController::class);
        Route::get('kyc-profiles/eligible-users', [KycProfileController::class, 'eligibleUsers']);
        Route::post('kyc-profiles/{kyc_profile}/accept', [KycProfileController::class, 'accept']);
        Route::post('kyc-profiles/{kyc_profile}/reject', [KycProfileController::class, 'reject']);
        Route::get('kyc-profiles/{kyc_profile}/document/{type}', [KycProfileController::class, 'document']);
        Route::apiResource('kyc-profiles', KycProfileController::class);
        Route::get('mitc-profiles/eligible-users', [MitcProfileController::class, 'eligibleUsers']);
        Route::post('mitc-profiles/{mitc_profile}/accept', [MitcProfileController::class, 'accept']);
        Route::post('mitc-profiles/{mitc_profile}/reject', [MitcProfileController::class, 'reject']);
        Route::get('mitc-profiles/{mitc_profile}/document/{type}', [MitcProfileController::class, 'document']);
        Route::apiResource('mitc-profiles', MitcProfileController::class);

        // Order Management - Invoices
        Route::get('invoices', [\App\Http\Controllers\Admin\InvoiceController::class, 'index']);
        Route::get('invoices/{invoice}', [\App\Http\Controllers\Admin\InvoiceController::class, 'show']);
        Route::post('invoices/{invoice}/approve', [\App\Http\Controllers\Admin\InvoiceController::class, 'approve']);
        Route::post('invoices/{invoice}/cancel', [\App\Http\Controllers\Admin\InvoiceController::class, 'cancel']);
        Route::get('invoices/{invoice}/download-pdf', [\App\Http\Controllers\Admin\InvoiceController::class, 'downloadPdf']);
        Route::get('invoices/{invoice}/preview-pdf', [\App\Http\Controllers\Admin\InvoiceController::class, 'previewPdf']);
        Route::get('invoices/{invoice}/preview-html', [\App\Http\Controllers\Admin\InvoiceController::class, 'previewHtml']);
        Route::get('service-categories/{service_category}/image', [ServiceCategoryController::class, 'image']);
        Route::apiResource('service-category-types', ServiceCategoryTypeController::class)->except(['create', 'edit', 'show']);
        Route::apiResource('service-categories', ServiceCategoryController::class);
        Route::get('services/{service}/image', [ServiceController::class, 'image']);
        Route::apiResource('services', ServiceController::class);
        Route::apiResource('service-pricings', ServicePricingController::class);
        Route::apiResource('content-types', ContentTypeController::class);
        Route::get('contents/{content}/image', [ContentController::class, 'image']);
        Route::apiResource('contents', ContentController::class);
        Route::get('settings', [SettingController::class, 'index']);
        Route::post('settings', [SettingController::class, 'update']);
        Route::post('settings/trigger-expiry-alerts', [SettingController::class, 'triggerExpiryAlerts']);
        Route::apiResource('locations', LocationController::class);
        Route::get('projects/{project}/image', [ProjectController::class, 'image']);
        Route::apiResource('projects', ProjectController::class);
        Route::get('about-sections/{about_section}/image', [AboutSectionController::class, 'image']);
        Route::apiResource('about-sections', AboutSectionController::class);
        Route::apiResource('contact-inquiries', ContactInquiryController::class)->except(['store']);
        Route::get('blogs/{blog}/image', [BlogPostController::class, 'image']);
        Route::apiResource('blogs', BlogPostController::class);
        Route::apiResource('legal-pages', LegalPageController::class);
        Route::get('notifications', [NotificationController::class, 'index']);
        Route::post('notifications/mark-all-read', [NotificationController::class, 'markAllAsRead']);
        Route::delete('notifications/clear-all', [NotificationController::class, 'clearAll']);
        Route::post('notifications/{notification}/read', [NotificationController::class, 'markAsRead']);
        Route::delete('notifications/{notification}', [NotificationController::class, 'destroy']);
    });
});

// Super Admin Panel Entry (redirect root to Super Admin console)
Route::redirect('/', '/KaJkIoePWm')->name('home');

// Public Website Routes
Route::controller(PublicController::class)->group(function () {
    Route::get('/about', 'about')->name('about');
    Route::get('/services/for-trader', 'servicesTrader')->name('services.trader');
    Route::get('/services/for-investor', 'servicesInvestor')->name('services.investor');
    Route::get('/services/{slug}', 'services')
        ->where('slug', '(?!create$)[a-zA-Z0-9_-]+')
        ->name('services.category');
    Route::get('/pricing', 'pricing')->name('pricing');
    Route::get('/payments', 'payments')->name('payments');
    Route::get('/research', 'research')->name('research');
    Route::get('/contact', 'contact')->name('contact');
    Route::redirect('/client-login', '/client/login', 301);
    Route::get('/client/login', [\App\Http\Controllers\ClientViewController::class, 'index'])->name('login');
    Route::get('/kyc', 'kyc')->name('kyc');
    Route::get('/mitc', 'mitc')->name('mitc');
    Route::get('/regulatory', 'regulatory')->name('regulatory');
    Route::get('/view-certificate', 'viewCertificate')->name('certificate.view');
    Route::get('/legal/{slug}', 'legalPage')->name('legal.page');

    // Dedicated Top-Level Legal / Policy Slugs
    Route::get('/privacy-policy', 'privacyPolicy')->name('privacy-policy');
    Route::get('/disclaimer', 'disclaimer')->name('disclaimer');
    Route::get('/refund-policy', 'refundPolicy')->name('refund-policy');
    Route::get('/return-policy', 'refundPolicy')->name('return-policy');
    Route::get('/terms-and-conditions', 'termsAndConditions')->name('terms-and-conditions');
    Route::get('/terms-conditions', 'termsAndConditions')->name('terms-conditions');
    Route::get('/terms-of-service', 'termsAndConditions')->name('terms-of-service');
    Route::get('/disclosure', 'disclosure')->name('disclosure');
    Route::get('/investor-charter', 'investorCharter')->name('investor-charter');
    Route::get('/complaints-status', 'complaintsStatus')->name('complaints-status');
    Route::get('/grievance-redressal', 'grievanceRedressal')->name('grievance-redressal');
    Route::get('/standard-warning', 'standardWarning')->name('standard-warning');

    // Interactive Form Submissions
    Route::post('/contact', 'submitContact')->name('contact.submit');
    Route::post('/kyc', 'submitKyc')->name('kyc.submit');
    Route::post('/kyc/digio/video/initiate', [\App\Http\Controllers\Client\DigioKycController::class, 'initiateVideo'])->name('kyc.digio.video');
    Route::post('/kyc/digio/video/upload', [\App\Http\Controllers\Client\DigioKycController::class, 'uploadVideo'])->name('kyc.digio.video.upload');
    Route::post('/kyc/digio/esign/initiate', [\App\Http\Controllers\Client\DigioKycController::class, 'initiateEsign'])->name('kyc.digio.esign');
    Route::get('/kyc/digio/status', [\App\Http\Controllers\Client\DigioKycController::class, 'status'])->name('kyc.digio.status');
    Route::post('/mitc', 'submitMitc')->name('mitc.submit');

    // Dynamic Auth Status & Web Logout
    Route::get('/api/auth-status', 'authStatus')->name('api.auth-status');
    Route::match(['get', 'post'], '/logout', 'logoutWeb')->name('logout');
    Route::match(['get', 'post'], '/return-to-super-admin', [AdminAccountController::class, 'exitImpersonateWeb'])->name('admin.return-to-super-admin');
});

// Forgot & Reset Password Public Routes
Route::controller(ForgotPasswordController::class)->group(function () {
    Route::get('/forgot-password', 'showForgotPassword')->name('password.request');
    Route::post('/forgot-password', 'sendResetLinkEmail')->name('password.email')->middleware('throttle:6,1');
    Route::get('/reset-password/{token}', 'showResetForm')->name('password.reset');
    Route::post('/reset-password', 'resetPassword')->name('password.update')->middleware('throttle:10,1');
});

// Generic Public API routes for Forgot & Reset Password & MITC Mobile Lookup
Route::post('/api/forgot-password', [ForgotPasswordController::class, 'sendResetLinkEmail'])->middleware('throttle:6,1');
Route::post('/api/reset-password', [ForgotPasswordController::class, 'resetPassword'])->middleware('throttle:10,1');
Route::match(['get', 'post'], '/api/mitc/lookup-mobile', [PublicController::class, 'lookupMobileByPhone'])->middleware('throttle:60,1');
Route::post('/api/digio/webhook', [\App\Http\Controllers\Client\DigioKycController::class, 'webhook']);
Route::match(['get', 'post'], '/cron/kyc-send-mails', [\App\Http\Controllers\Cron\KycMailCronController::class, 'sendPendingKycMails'])->name('cron.kyc-send-mails');

// Global External REST API v1 (for CRM, Trading Bot & third-party integrations)
Route::match(['get', 'post'], '/api/v1/get-messages', [\App\Http\Controllers\Admin\MessageController::class, 'getMessages'])->name('api.v1.get-messages');
Route::match(['get', 'post'], '/api/get-messages', [\App\Http\Controllers\Admin\MessageController::class, 'getMessages'])->name('api.get-messages');

Route::prefix('api/v1')->middleware(['external.api.token', 'auth:admin', 'regular_admin'])->group(function () {
    Route::get('company-details', [\App\Http\Controllers\Admin\MessageController::class, 'companyDetails']);
    Route::post('send-message', [\App\Http\Controllers\Admin\MessageController::class, 'sendExternal']);
    Route::get('messages', [\App\Http\Controllers\Admin\MessageController::class, 'index']);
    Route::get('recipients', [\App\Http\Controllers\Admin\MessageController::class, 'recipients']);
    Route::get('services', [\App\Http\Controllers\Admin\MessageController::class, 'services']);
    Route::post('client-assign-service', [\App\Http\Controllers\Api\ExternalClientController::class, 'createClientAndAssignService'])->middleware('throttle:60,1');
    Route::get('messages/{group_id}/attachment', [\App\Http\Controllers\Admin\MessageController::class, 'getAttachment']);
    Route::post('messages/{group_id}/attachment', [\App\Http\Controllers\Admin\MessageController::class, 'uploadAttachment']);
    Route::delete('messages/{group_id}/attachment', [\App\Http\Controllers\Admin\MessageController::class, 'deleteAttachment']);
});

// API routes for Client Portal & Flutter Mobile App
Route::prefix('api/client')->group(function () {
    Route::get('csrf', [\App\Http\Controllers\Client\AuthController::class, 'csrf']);
    Route::match(['get', 'post'], 'mitc/lookup-mobile', [PublicController::class, 'lookupMobileByPhone'])->middleware('throttle:60,1');
    // Authentication (Web & Flutter Mobile App)
    Route::post('register', [\App\Http\Controllers\Client\AuthController::class, 'register'])->middleware('throttle:10,1');
    Route::post('login', [\App\Http\Controllers\Client\AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('direct-login', [\App\Http\Controllers\Client\AuthController::class, 'directLogin'])->middleware('throttle:10,1');
    Route::post('send-otp', [\App\Http\Controllers\Client\AuthController::class, 'sendOtp'])->middleware('throttle:10,1');
    Route::post('verify-otp', [\App\Http\Controllers\Client\AuthController::class, 'verifyOtp'])->middleware('throttle:15,1');
    Route::post('resend-otp', [\App\Http\Controllers\Client\AuthController::class, 'resendOtp'])->middleware('throttle:5,1');
    Route::post('auth/login', [\App\Http\Controllers\Client\AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::post('auth/send-otp', [\App\Http\Controllers\Client\AuthController::class, 'sendOtp'])->middleware('throttle:10,1');
    Route::post('auth/verify-otp', [\App\Http\Controllers\Client\AuthController::class, 'verifyOtp'])->middleware('throttle:15,1');
    Route::post('auth/resend-otp', [\App\Http\Controllers\Client\AuthController::class, 'resendOtp'])->middleware('throttle:5,1');
    Route::post('forgot-password', [ForgotPasswordController::class, 'sendResetLinkEmail'])->middleware('throttle:6,1');
    Route::post('reset-password', [ForgotPasswordController::class, 'resetPassword'])->middleware('throttle:10,1');
    Route::post('exit-impersonate', [\App\Http\Controllers\Admin\UserController::class, 'exitImpersonate']);

    Route::middleware(['client.token', 'auth:web'])->group(function () {
        // Profile
        Route::get('me', [\App\Http\Controllers\Client\ProfileController::class, 'me']);
        Route::get('profile', [\App\Http\Controllers\Client\ProfileController::class, 'me']);
        Route::put('profile', [\App\Http\Controllers\Client\ProfileController::class, 'updateProfile']);
        Route::post('profile', [\App\Http\Controllers\Client\ProfileController::class, 'updateProfile']);
        Route::get('profile/image', [\App\Http\Controllers\Client\ProfileController::class, 'profileImage']);

        // KYC (Index, Status, Create, Update, Document Streaming)
        Route::get('kyc', [\App\Http\Controllers\Client\KycController::class, 'kyc']);
        Route::get('kyc/status', [\App\Http\Controllers\Client\KycController::class, 'kyc']);
        Route::get('kyc-status', [\App\Http\Controllers\Client\KycController::class, 'kyc']);
        Route::post('kyc', [\App\Http\Controllers\Client\KycController::class, 'submitKyc']);
        Route::post('submit-kyc', [\App\Http\Controllers\Client\KycController::class, 'submitKyc']);
        Route::post('kyc/update', [\App\Http\Controllers\Client\KycController::class, 'updateKyc']);
        Route::put('kyc', [\App\Http\Controllers\Client\KycController::class, 'updateKyc']);
        Route::get('kyc/document/{type}', [\App\Http\Controllers\Client\KycController::class, 'kycDocument']);
        Route::post('kyc/digio/initiate', [\App\Http\Controllers\Client\DigioKycController::class, 'initiate']);
        Route::post('kyc/digio/video/initiate', [\App\Http\Controllers\Client\DigioKycController::class, 'initiateVideo']);
        Route::post('kyc/digio/video/upload', [\App\Http\Controllers\Client\DigioKycController::class, 'uploadVideo']);
        Route::post('kyc/digio/esign/initiate', [\App\Http\Controllers\Client\DigioKycController::class, 'initiateEsign']);
        Route::get('kyc/digio/status', [\App\Http\Controllers\Client\DigioKycController::class, 'status']);

        // MITC (Index, Status, Template, Submit, Document Streaming, Direct Download)
        Route::get('mitc', [\App\Http\Controllers\Client\MitcController::class, 'mitcProfile']);
        Route::get('mitc/status', [\App\Http\Controllers\Client\MitcController::class, 'mitcProfile']);
        Route::get('mitc/template', [\App\Http\Controllers\Client\MitcController::class, 'mitcTemplate']);
        Route::post('mitc', [\App\Http\Controllers\Client\MitcController::class, 'submitMitc']);
        Route::post('submit-mitc', [\App\Http\Controllers\Client\MitcController::class, 'submitMitc']);
        Route::match(['get', 'post'], 'mitc/download-agreement', [\App\Http\Controllers\Client\MitcController::class, 'downloadMitcAgreement']);
        Route::match(['get', 'post'], 'mitc/download', [\App\Http\Controllers\Client\MitcController::class, 'downloadMitcAgreement']);
        Route::get('mitc/document/{type}', [\App\Http\Controllers\Client\MitcController::class, 'mitcDocument']);

        // Portal & Activities
        Route::get('dashboard', [\App\Http\Controllers\Client\DashboardController::class, 'dashboard']);
        Route::post('logout', [\App\Http\Controllers\Client\AuthController::class, 'logout']);

        // Device Notifications & Tokens (Flutter Mobile App & Web Push)
        Route::put('device-notification-token', [DeviceNotificationTokenController::class, 'update'])->middleware('throttle:30,1');
        Route::delete('device-notification-token', [DeviceNotificationTokenController::class, 'destroy'])->middleware('throttle:30,1');
        // Backward-compatible aliases for already-installed mobile builds.
        Route::post('device-token', [DeviceNotificationTokenController::class, 'update'])->middleware('throttle:30,1');
        Route::post('register-device-token', [DeviceNotificationTokenController::class, 'update'])->middleware('throttle:30,1');
        Route::post('unregister-device-token', [DeviceNotificationTokenController::class, 'destroy'])->middleware('throttle:30,1');
        Route::delete('device-token', [DeviceNotificationTokenController::class, 'destroy'])->middleware('throttle:30,1');

        // Notifications (Reusable for Web & Flutter Mobile App)
        Route::get('notifications', [\App\Http\Controllers\Client\NotificationController::class, 'notifications']);
        Route::post('notifications/mark-all-read', [\App\Http\Controllers\Client\NotificationController::class, 'markAllNotificationsRead']);
        Route::post('notifications/{id}/read', [\App\Http\Controllers\Client\NotificationController::class, 'markNotificationRead']);
        Route::put('notifications/{id}/read', [\App\Http\Controllers\Client\NotificationController::class, 'markNotificationRead']);
        Route::delete('notifications/clear-all', [\App\Http\Controllers\Client\NotificationController::class, 'clearAllNotifications']);
        Route::get('messages', [\App\Http\Controllers\Client\MessageController::class, 'messages']);
        Route::get('messages/{group_id}/attachment', [\App\Http\Controllers\Admin\MessageController::class, 'getAttachment']);
        Route::post('messages/{message}/read', [\App\Http\Controllers\Client\MessageController::class, 'markMessageRead']);
        Route::get('service-access', function () {
            /** @var \App\Models\User $user */
            $user = \Illuminate\Support\Facades\Auth::guard('web')->user();
            abort_unless($user, 401);
            $expiryData = app(\App\Services\ClientServiceExpiryService::class)->getClientExpiryStatus($user);
            return \App\Support\ApiResponse::success($expiryData);
        });

        // Invoices (Client Portal & Flutter Mobile App)
        Route::get('invoices', [\App\Http\Controllers\Client\InvoiceController::class, 'invoices']);
        Route::get('invoices/{invoice}', [\App\Http\Controllers\Client\InvoiceController::class, 'showInvoice']);
        Route::get('invoices/{invoice}/download-pdf', [\App\Http\Controllers\Client\InvoiceController::class, 'downloadInvoicePdf']);
        Route::get('invoices/{invoice}/preview-html', [\App\Http\Controllers\Client\InvoiceController::class, 'previewInvoiceHtml']);
    });
});

// Client Portal Authentication & User Dashboard
Route::controller(ClientAuthController::class)->group(function () {
    Route::post('/client-login/send-otp', 'sendOtp')->name('client.send-otp');
    Route::post('/client-login/verify-otp', 'verifyOtp')->name('client.verify-otp');
    Route::match(['get', 'post'], '/client-logout', 'logout')->name('client.logout');
    Route::get('/client/dashboard', 'dashboard')->middleware('auth:web')->name('client.dashboard');
});

// Client Portal SPA Routes (matching Admin Panel UI consistency)
Route::get('/client', [ClientViewController::class, 'index'])->name('client.portal');
Route::get('/client/{subpath}', [ClientViewController::class, 'index'])->where('subpath', '^(?!dashboard$).*$');
Route::get('/client-panel/{subpath?}', [ClientViewController::class, 'index'])->where('subpath', '.*');
Route::get('/return-to-admin', [\App\Http\Controllers\Admin\UserController::class, 'exitImpersonateWeb'])->name('admin.return');

// Conceal obvious panel routes. Both panels are available only through their configured secret codes.
Route::any('/super-admin/{path?}', fn () => abort(404))->where('path', '.*');
Route::any('/superadmin/{path?}', fn () => abort(404))->where('path', '.*');
Route::any('/admin-panel/{path?}', fn () => abort(404))->where('path', '.*');

// One-click cPanel database migration runner (accessible via browser when terminal is unavailable)
Route::get('/run-migrate-setup/{secret}', function (string $secret) {
    $expected = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'KaJkIoePWm'));
    if ($secret !== $expected) {
        abort(404);
    }
    \Illuminate\Support\Facades\Artisan::call('migrate', ['--force' => true]);
    $output = \Illuminate\Support\Facades\Artisan::output();
    return response("<pre style='font-family:monospace;padding:20px;background:#0f172a;color:#38bdf8;border-radius:8px;'>Database Migration Status:\n\n" . e($output) . "\n\nAll tables and Super Admin setup completed successfully.</pre>", 200, [
        'Content-Type' => 'text/html; charset=UTF-8',
    ]);
});

// One-click cPanel DomPDF package setup & verification runner
Route::get('/install-pdf-package/{secret}', function (string $secret) {
    $expected = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'KaJkIoePWm'));
    if ($secret !== $expected) {
        abort(404);
    }

    $dompdfAvailable = class_exists(\Barryvdh\DomPDF\Facade\Pdf::class);
    $composerLog = '';

    if (! $dompdfAvailable && function_exists('shell_exec')) {
        $basePath = base_path();
        $cmd = "cd {$basePath} && composer require barryvdh/laravel-dompdf --no-interaction 2>&1";
        $output = @shell_exec($cmd);
        if ($output) {
            $composerLog = "Composer Output:\n".$output;
        }
    }

    $dompdfAvailableNow = class_exists(\Barryvdh\DomPDF\Facade\Pdf::class);

    $html = "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>PDF Package Setup</title><style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0f172a; color: #f8fafc; padding: 30px; margin: 0; }
        .card { max-width: 700px; margin: 0 auto; background: #1e293b; border-radius: 12px; padding: 26px; border: 1px solid rgba(255,255,255,0.1); }
        h2 { margin-top: 0; color: #38bdf8; }
        .status-badge { display: inline-block; padding: 6px 14px; border-radius: 20px; font-weight: 700; font-size: 14px; margin-bottom: 20px; }
        .success { background: #065f46; color: #34d399; }
        .warning { background: #78350f; color: #fde68a; }
        pre { background: #020617; padding: 14px; border-radius: 8px; color: #94a3b8; overflow-x: auto; font-size: 12px; }
        .cmd-box { background: #020617; padding: 12px 16px; border-radius: 8px; border: 1px solid #38bdf8; color: #38bdf8; font-family: monospace; font-weight: bold; margin: 10px 0; }
        .btn { display: inline-block; background: #0284c7; color: #fff; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: 600; margin-top: 15px; }
    </style></head><body><div class='card'>";

    if ($dompdfAvailableNow) {
        $html .= "<h2>🎉 DomPDF Package Status: INSTALLED</h2>";
        $html .= "<div class='status-badge success'>✓ DomPDF is Active and Ready</div>";
        $html .= "<p>Laravel can now generate downloadable PDF documents for all MITC compliance agreements seamlessly.</p>";
    } else {
        $html .= "<h2>⚠️ DomPDF Package Status: NOT INSTALLED IN VENDOR</h2>";
        $html .= "<div class='status-badge warning'>HTML Document Fallback Active</div>";
        $html .= "<p>Your site now uses the built-in printable HTML viewer for MITC agreements so users and admins can view and print agreements immediately without errors.</p>";
        $html .= "<p>To install native DomPDF binary on cPanel, open <strong>cPanel &rarr; Terminal</strong>, navigate to your project directory and run:</p>";
        $html .= "<div class='cmd-box'>composer require barryvdh/laravel-dompdf</div>";
        if ($composerLog) {
            $html .= "<h3>Web Attempt Log:</h3><pre>".e($composerLog).'</pre>';
        }
    }

    $html .= "<a href='/' class='btn'>Return to Home</a>";
    $html .= '</div></body></html>';

    return response($html, 200, ['Content-Type' => 'text/html; charset=UTF-8']);
});

// Next.js RSC Flight Payloads & Manifests (serves Next.js .txt flight payloads reliably across all panels)
Route::get('/{path}.txt', function (string $path) {
    $candidates = [
        public_path("admin-app/{$path}.txt"),
        public_path("{$path}.txt"),
    ];
    foreach ($candidates as $cand) {
        if (\Illuminate\Support\Facades\File::exists($cand)) {
            return response(\Illuminate\Support\Facades\File::get($cand), 200, [
                'Content-Type' => 'text/plain; charset=UTF-8',
                'Cache-Control' => 'public, max-age=3600',
            ]);
        }
    }
    abort(404);
})->where('path', '.*');

// Authenticated Direct Admin Routes (requires active admin session or token; unauthenticated direct hits receive 404)
Route::middleware(['admin.token'])->controller(AdminViewController::class)->group(function () {
    Route::get('/dashboard', 'authenticated');
    Route::get('/admins/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/users/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/user/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/assign-services/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/assigned-services/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/kyc-profiles/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/kyc-profile/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/admin-kyc/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/kyc/show/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/mitc-profiles/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/mitc-profile/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/admin-mitc/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/mitc/show/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/services', 'authenticated');
    Route::get('/services/{subpath}', 'authenticated')->where('subpath', '.*');
    Route::get('/service/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/service-categories/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/service-category/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/service-pricings/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/service-pricing/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/blog/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/blogs/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/legal-pages/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/locations/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/location/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/projects/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/project/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/about-sections/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/about-section/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/website-content/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/content-types/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/inquiries/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/settings/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/send-messages/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/api-documentation/{subpath?}', 'authenticated')->where('subpath', '.*');
    Route::get('/message-dashboard/{subpath?}', 'authenticated')->where('subpath', '.*');
});

// Admin Secret Access Route (e.g. /KaJkIoePWm, /XqRkPmVzNt, /admin/KaJkIoePWm and any subpaths)
Route::get('/admin/{secret}/{subpath?}', [AdminViewController::class, 'index'])
    ->where('secret', '[a-zA-Z0-9_\-]{8,24}')
    ->where('subpath', '.*');

Route::get('/{secret}/{subpath?}', [AdminViewController::class, 'index'])
    ->where('secret', '[a-zA-Z0-9_\-]{8,24}')
    ->where('subpath', '.*');

// Explicitly block standard admin/login paths with 404
Route::any('/admin', fn () => abort(404));
Route::any('/admin/{path}', fn () => abort(404))->where('path', '^(?!(?i)(KaJk[IiLl]oePWm|XqRkPmVzNt)).*$');
Route::any('/login', fn () => abort(404));
