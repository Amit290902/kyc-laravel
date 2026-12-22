<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicWebsiteTest extends TestCase
{
    use RefreshDatabase;
    /**
     * Test that all public website pages return status 200 and render appropriate content.
     */
    public function test_all_public_pages_render_successfully(): void
    {
        $pages = [
            '/' => 'Moneyara Research',
            '/about' => 'About Us',
            '/services/money-mantra' => 'Money Mantra',
            '/services/express-services' => 'Express Services',
            '/pricing' => 'Pricing',
            '/payments' => 'Make Payment',
            '/research' => 'Market Research',
            '/contact' => 'Contact Us',
            '/client/login' => 'Moneyara',
            '/kyc' => 'SEBI Client KYC',
            '/mitc' => 'MITC',
            '/regulatory' => 'Regulatory & Disclosures',
        ];

        foreach ($pages as $url => $expectedContent) {
            $response = $this->get($url);
            $response->assertStatus(200);
            $response->assertSee($expectedContent, false);
        }

        // /client-login must permanently redirect to /client/login
        $this->get('/client-login')->assertRedirect('/client/login');
    }

    /**
     * Test that the footer includes the responsive Download App APK button.
     */
    public function test_footer_renders_download_app_button(): void
    {
        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertSee('Download App', false);
        $response->assertSee('app/Moneyara-Research.apk', false);
        $response->assertSee('download="Moneyara-Research.apk"', false);
    }

    /**
     * Test that the homepage renders the dynamic site disclaimer modal from settings.
     */
    public function test_homepage_renders_dynamic_site_disclaimer_modal(): void
    {
        \App\Models\Setting::set(
            'site_disclaimer_content',
            'Custom Dynamic Disclaimer Notice For Testing',
            'disclaimer',
            'text',
            'Site Disclaimer Content'
        );

        $response = $this->get('/');

        $response->assertStatus(200);
        $response->assertSee('id="siteDisclaimerBackdrop"', false);
        $response->assertSee('DISCLAIMER', false);
        $response->assertSee('Custom Dynamic Disclaimer Notice For Testing', false);
        $response->assertSee('Accept &amp; Continue', false);
    }

    /**
     * Test custom 404 page handling.
     */
    public function test_custom_404_page_renders_for_unknown_routes(): void
    {
        $response = $this->get('/non-existent-page-url');
        $response->assertStatus(404);
        $response->assertSee('Looking for Market Direction?');
    }

    /**
     * Test admin security isolation on public domain.
     */
    public function test_admin_route_security_gates(): void
    {
        // Standard admin URLs should return 404
        $this->get('/admin')->assertStatus(404);
        $this->get('/admin/dashboard')->assertStatus(404);
        $this->get('/login')->assertStatus(404);
        $this->get('/12345678')->assertStatus(404);

        // Secret 10-character admin route should return 200
        $this->get('/KaJkIoePWm')->assertStatus(200);
        $this->get('/admin/KaJkIoePWm')->assertStatus(200);
    }

    /**
     * Test Contact Form submission via JSON / AJAX.
     */
    public function test_contact_inquiry_json_submission(): void
    {
        $payload = [
            'name' => 'Aditya Verma',
            'email' => 'aditya.verma@example.com',
            'phone' => '+91 9876543210',
            'subject' => 'Service Inquiry',
            'message' => 'I would like to inquire about Delite Index Option service.',
        ];

        $response = $this->postJson('/contact', $payload);
        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
        ]);

        $this->assertDatabaseHas('contact_inquiries', [
            'name' => 'Aditya Verma',
            'email' => 'aditya.verma@example.com',
            'phone' => '+91 9876543210',
        ]);
    }

    /**
     * Test Contact Form validation rules.
     */
    public function test_contact_inquiry_validation_failure(): void
    {
        // Missing required fields
        $response = $this->postJson('/contact', [
            'name' => '',
            'email' => 'invalid-email',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['name', 'email', 'phone', 'message']);
    }

    /**
     * Test KYC Application submission via JSON / AJAX.
     */
    public function test_kyc_application_json_submission(): void
    {
        $payload = [
            'fullName' => 'Pooja Sharma',
            'email' => 'pooja.sharma@example.com',
            'phone' => '+91 9123456780',
            'fatherSpouseName' => 'Sanjay Sharma',
            'dob' => '1995-05-15',
            'panNumber' => 'ABCDE1234F',
            'aadhaarNumber' => '123456789012',
            'address' => 'Flat 101, Palm Grove, Bandra',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pincode' => '400050',
        ];

        $response = $this->postJson('/kyc', $payload);
        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'applicantName' => 'Pooja Sharma',
        ]);

        $this->assertDatabaseHas('kyc_profiles', [
            'pan_number' => 'ABCDE1234F',
            'aadhaar_last_four' => '9012',
            'city' => 'Mumbai',
        ]);
    }

    /**
     * Test KYC Application validation rules.
     */
    public function test_kyc_application_validation_failure(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => '', // required
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['fullName']);
    }

    /**
     * Test KYC Application rejects applicants under 18 years old.
     */
    public function test_kyc_application_rejects_under_18(): void
    {
        $under18Dob = now()->subYears(17)->format('Y-m-d');
        $response = $this->postJson('/kyc', [
            'fullName' => 'Minor Applicant',
            'email' => 'minor@example.com',
            'phone' => '+91 9999988888',
            'dob' => $under18Dob,
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['dob']);
        $this->assertEquals(
            'You must be at least 18 years old to complete KYC verification.',
            $response->json('errors.dob.0')
        );
    }

    /**
     * Test Contact Form submission via standard HTTP POST redirect.
     */
    public function test_contact_inquiry_standard_form_submission(): void
    {
        $payload = [
            'name' => 'Karan Patel',
            'email' => 'karan.patel@example.com',
            'phone' => '+91 9988776655',
            'subject' => 'General Inquiry',
            'message' => 'Please provide information on portfolio advisory services.',
        ];

        $response = $this->post('/contact', $payload);
        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('contact_inquiries', [
            'name' => 'Karan Patel',
            'email' => 'karan.patel@example.com',
        ]);
    }

    /**
     * Test KYC Application submission via standard HTTP POST redirect.
     */
    public function test_kyc_application_standard_form_submission(): void
    {
        $payload = [
            'fullName' => 'Meera Nair',
            'email' => 'meera.nair@example.com',
            'phone' => '+91 9811223344',
            'panNumber' => 'PQRST5678G',
            'aadhaarNumber' => '987654321098',
            'city' => 'Bengaluru',
        ];

        $response = $this->post('/kyc', $payload);
        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('kyc_profiles', [
            'pan_number' => 'PQRST5678G',
            'city' => 'Bengaluru',
        ]);
    }

    /**
     * Test Client Portal OTP request.
     */
    public function test_client_send_otp_success(): void
    {
        $response = $this->postJson('/client-login/send-otp', [
            'email' => 'trader.rahul@example.com',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'email' => 'trader.rahul@example.com',
        ]);

        $this->assertDatabaseHas('users', [
            'email' => 'trader.rahul@example.com',
        ]);
    }

    /**
     * Test Client Portal OTP verification and authentication.
     */
    public function test_client_verify_otp_success_and_authenticates_session(): void
    {
        // 1. Request OTP (sent via mail, stored in cache, never in JSON)
        $sendResponse = $this->postJson('/client-login/send-otp', [
            'email' => 'trader.vikram@example.com',
        ]);
        $sendResponse->assertJsonMissing(['otp' => true]);
        $user = \App\Models\User::where('email', 'trader.vikram@example.com')->firstOrFail();
        $otp = \Illuminate\Support\Facades\Cache::get('client_otp_' . $user->id)['otp'] ?? null;
        $this->assertNotEmpty($otp);

        // 2. Verify OTP
        $verifyResponse = $this->postJson('/client-login/verify-otp', [
            'email' => 'trader.vikram@example.com',
            'otp' => $otp,
        ]);

        $verifyResponse->assertStatus(200);
        $verifyResponse->assertJson([
            'success' => true,
        ]);

        $this->assertAuthenticated('web');
    }

    /**
     * Test Client Portal OTP verification failure with invalid code.
     */
    public function test_client_verify_otp_fails_with_invalid_code(): void
    {
        $this->postJson('/client-login/send-otp', [
            'email' => 'trader.vikram@example.com',
        ]);

        $verifyResponse = $this->postJson('/client-login/verify-otp', [
            'email' => 'trader.vikram@example.com',
            'otp' => '0000', // Invalid OTP
        ]);

        $verifyResponse->assertStatus(422);
        $verifyResponse->assertJson([
            'success' => false,
        ]);

        $this->assertGuest('web');
    }

    /**
     * Test that guests cannot access the Client Dashboard.
     */
    public function test_guest_redirected_from_client_dashboard(): void
    {
        $response = $this->get('/client/dashboard');
        $response->assertRedirect('/client/login');
    }

    /**
     * Test that authenticated client can access the Client Dashboard.
     */
    public function test_authenticated_client_can_access_dashboard(): void
    {
        $user = \App\Models\User::factory()->create([
            'name' => 'Sunil Gupta',
            'email' => 'sunil.gupta@example.com',
        ]);

        $response = $this->actingAs($user, 'web')->get('/client/dashboard');
        $response->assertStatus(200);
        $response->assertSee('Welcome back, Sunil Gupta');
        $response->assertSee('SEBI Regulatory KYC Status');
    }

    /**
     * Test client logout terminates session.
     */
    public function test_client_logout_clears_session(): void
    {
        $user = \App\Models\User::factory()->create([
            'name' => 'Sunil Gupta',
            'email' => 'sunil.gupta@example.com',
        ]);

        $response = $this->actingAs($user, 'web')->post('/client-logout');
        $response->assertRedirect('/');

        $this->assertGuest('web');
    }

    /**
     * Test that guest sees "Client Login" button on homepage, not Dashboard.
     */
    public function test_guest_sees_client_login_button_on_homepage(): void
    {
        $response = $this->get('/');
        $response->assertStatus(200);
        $response->assertSee('Client Login');
        $response->assertDontSee('data-auth-type="admin"', false);
        $response->assertDontSee('data-auth-type="client"', false);
    }

    /**
     * Test that authenticated client sees "Dashboard" button on homepage.
     */
    public function test_authenticated_client_sees_dashboard_button_on_homepage(): void
    {
        $user = \App\Models\User::factory()->create([
            'name' => 'Anil Sharma',
            'email' => 'anil@example.com',
        ]);

        $response = $this->actingAs($user, 'web')->get('/');
        $response->assertStatus(200);
        $response->assertSee('Dashboard');
        $response->assertSee('data-auth-type="client"', false);
    }

    /**
     * Test that authenticated regular admin sees "Dashboard" button pointing to regular admin secret route.
     */
    public function test_authenticated_admin_sees_dashboard_button_on_homepage(): void
    {
        $admin = \App\Models\Admin::create([
            'name' => 'Admin User',
            'email' => 'admin@example.com',
            'password' => bcrypt('password123'),
            'role' => 'admin',
        ]);

        $adminCode = config('admin.panel_route_code');
        $response = $this->actingAs($admin, 'admin')->get('/');
        $response->assertStatus(200);
        $response->assertSee('Dashboard');
        $response->assertSee('data-auth-type="admin"', false);
        $response->assertSee('/'.$adminCode);
    }

    /**
     * Test that authenticated super admin sees "Dashboard" button pointing to super admin secret route.
     */
    public function test_authenticated_super_admin_sees_dashboard_button_on_homepage(): void
    {
        $superAdmin = \App\Models\Admin::create([
            'name' => 'Super Admin User',
            'email' => 'superadmin.header@example.com',
            'password' => bcrypt('password123'),
            'role' => 'super_admin',
        ]);

        $superAdminCode = config('admin.route_code');
        $response = $this->actingAs($superAdmin, 'admin')->get('/');
        $response->assertStatus(200);
        $response->assertSee('Dashboard');
        $response->assertSee('data-auth-type="super_admin"', false);
        $response->assertSee('/'.$superAdminCode);
    }

    /**
     * Test auth-status API endpoint for guest, client, regular admin, and super admin.
     */
    public function test_auth_status_api_endpoint(): void
    {
        $superAdminCode = config('admin.route_code');
        $adminCode = config('admin.panel_route_code');

        // 1. Guest
        $guestRes = $this->getJson('/api/auth-status');
        $guestRes->assertStatus(200)
            ->assertJson([
                'authenticated' => false,
                'role' => null,
                'button_text' => 'Client Login',
            ]);

        // 2. Client
        $user = \App\Models\User::factory()->create(['name' => 'Client Demo']);
        $clientRes = $this->actingAs($user, 'web')->getJson('/api/auth-status');
        $clientRes->assertStatus(200)
            ->assertJson([
                'authenticated' => true,
                'role' => 'client',
                'button_text' => 'Dashboard',
            ]);
        $this->assertStringContainsString('/client', $clientRes->json('dashboard_url'));

        // 3. Regular Admin
        $admin = \App\Models\Admin::create([
            'name' => 'Regular Admin Demo',
            'email' => 'regadmin@example.com',
            'password' => bcrypt('password123'),
            'role' => 'admin',
        ]);
        $adminRes = $this->actingAs($admin, 'admin')->getJson('/api/auth-status');
        $adminRes->assertStatus(200)
            ->assertJson([
                'authenticated' => true,
                'role' => 'admin',
                'button_text' => 'Dashboard',
            ]);
        $this->assertStringContainsString('/'.$adminCode, $adminRes->json('dashboard_url'));

        // 4. Super Admin
        $superAdmin = \App\Models\Admin::create([
            'name' => 'Super Admin Demo',
            'email' => 'superadmindemo@example.com',
            'password' => bcrypt('password123'),
            'role' => 'super_admin',
        ]);
        $superAdminRes = $this->actingAs($superAdmin, 'admin')->getJson('/api/auth-status');
        $superAdminRes->assertStatus(200)
            ->assertJson([
                'authenticated' => true,
                'role' => 'super_admin',
                'button_text' => 'Dashboard',
            ]);
        $this->assertStringContainsString('/'.$superAdminCode, $superAdminRes->json('dashboard_url'));
    }

    /**
     * Test client hitting /dashboard is safely redirected to client portal.
     */
    public function test_authenticated_client_hitting_dashboard_redirects_to_client_portal(): void
    {
        $user = \App\Models\User::factory()->create();
        $response = $this->actingAs($user, 'web')->get('/dashboard');
        $response->assertRedirect('/client');
    }

    /**
     * Test web logout route redirects to home with logout parameter and removes cookies.
     */
    public function test_web_logout_route(): void
    {
        $user = \App\Models\User::factory()->create();
        $response = $this->actingAs($user, 'web')->get('/logout');
        $response->assertRedirect('/');
        $this->assertGuest('web');
    }

    /**
     * Test authenticated admin visiting public kyc or mitc routes sees the normal public forms without redirecting to admin panel.
     */
    public function test_admin_visiting_kyc_and_mitc_routes_sees_public_forms(): void
    {
        $admin = \App\Models\Admin::create([
            'name' => 'KYC Admin',
            'email' => 'kycadmin@example.com',
            'password' => bcrypt('password123'),
            'role' => 'admin',
        ]);

        // When admin visits /kyc, public KYC form is rendered
        $kycResponse = $this->actingAs($admin, 'admin')->get('/kyc');
        $kycResponse->assertStatus(200);
        $kycResponse->assertSee('KYC', false);

        // When admin visits /mitc, public MITC form is rendered
        $mitcResponse = $this->actingAs($admin, 'admin')->get('/mitc');
        $mitcResponse->assertStatus(200);
        $mitcResponse->assertSee('MITC', false);
    }

    /**
     * Test guest visiting public kyc or mitc routes sees the normal public marketing/onboarding pages.
     */
    public function test_guest_visiting_kyc_and_mitc_sees_public_forms(): void
    {
        $kycResponse = $this->get('/kyc');
        $kycResponse->assertStatus(200);
        $kycResponse->assertSee('KYC', false);

        $mitcResponse = $this->get('/mitc');
        $mitcResponse->assertStatus(200);
        $mitcResponse->assertSee('MITC', false);
    }

    /**
     * Test that Header and Footer dynamically render active ServiceCategory records,
     * single /services/{slug} route fetches that category's services and dynamic features,
     * and inactive/non-existent category slugs return 404.
     */
    public function test_dynamic_service_categories_header_footer_and_features(): void
    {
        $moneyMantra = \App\Models\ServiceCategory::create([
            'name' => 'Money Mantra',
            'slug' => 'money-mantra',
            'description' => 'Curated swing & positional equity ideas',
            'status' => 'active',
            'sort_order' => 1,
        ]);

        $expressServices = \App\Models\ServiceCategory::create([
            'name' => 'Express Services',
            'slug' => 'express-services',
            'description' => 'Fast intraday options & index calls',
            'status' => 'active',
            'sort_order' => 2,
        ]);

        $inactiveCategory = \App\Models\ServiceCategory::create([
            'name' => 'Archived Category',
            'slug' => 'archived-category',
            'description' => 'Should stay hidden everywhere',
            'status' => 'inactive',
            'sort_order' => 3,
        ]);

        \App\Models\Service::create([
            'category_id' => $moneyMantra->id,
            'name' => 'Mantra Alpha Pick',
            'slug' => 'mantra-alpha-pick',
            'short_description' => 'Focused positional equity picks with risk control.',
            'features' => [
                'Dynamic Weekly Rebalancing',
                'Custom Risk-Reward Matrix',
            ],
            'status' => 'active',
            'sort_order' => 1,
        ]);

        \App\Models\Service::create([
            'category_id' => $moneyMantra->id,
            'name' => 'Hidden Inactive Service',
            'slug' => 'hidden-inactive-service',
            'short_description' => 'Should not show',
            'features' => ['Hidden Feature'],
            'status' => 'inactive',
            'sort_order' => 2,
        ]);

        \App\Models\Service::create([
            'category_id' => $expressServices->id,
            'name' => 'Express Nifty Scalp',
            'slug' => 'express-nifty-scalp',
            'short_description' => 'Rapid intraday Nifty alerts.',
            'features' => [
                'Instant Telegram & App Push',
                'Intraday Trailing Stop-Loss',
            ],
            'status' => 'active',
            'sort_order' => 1,
        ]);

        // 1. Homepage header & footer dynamically show active categories and hide inactive ones
        $home = $this->get('/');
        $home->assertStatus(200);
        $home->assertSee('/services/money-mantra', false);
        $home->assertSee('Money Mantra', false);
        $home->assertSee('/services/express-services', false);
        $home->assertSee('Express Services', false);
        $home->assertDontSee('/services/archived-category', false);
        $home->assertDontSee('Archived Category', false);

        // 2. Clicking Money Mantra renders its services and dynamic features (no hardcoded static bullets)
        $mantraRes = $this->get('/services/money-mantra');
        $mantraRes->assertStatus(200);
        $mantraRes->assertSee('Money Mantra', false);
        $mantraRes->assertSee('Mantra Alpha Pick', false);
        $mantraRes->assertSee('Dynamic Weekly Rebalancing', false);
        $mantraRes->assertSee('Custom Risk-Reward Matrix', false);
        $mantraRes->assertDontSee('Hidden Inactive Service', false);
        $mantraRes->assertDontSee('Express Nifty Scalp', false);
        $mantraRes->assertDontSee('Precise entry, stop-loss and multiple profit targets', false);

        // 3. Clicking Express Services uses the same unified page and renders its dynamic features
        $expressRes = $this->get('/services/express-services');
        $expressRes->assertStatus(200);
        $expressRes->assertSee('Express Services', false);
        $expressRes->assertSee('Express Nifty Scalp', false);
        $expressRes->assertSee('Instant Telegram & App Push');
        $expressRes->assertSee('Intraday Trailing Stop-Loss', false);
        $expressRes->assertDontSee('Mantra Alpha Pick', false);

        // 4. Legacy URLs (/services/for-trader, /services/for-investor) render directly with 200 (zero redirect loop)
        $this->get('/services/for-trader')->assertStatus(200)->assertSee('Money Mantra', false);
        $this->get('/services/for-investor')->assertStatus(200)->assertSee('Express Services', false);

        // 5. Inactive or non-existent category slugs return 404
        $this->get('/services/archived-category')->assertStatus(404);
        $this->get('/services/does-not-exist')->assertStatus(404);

        // 6. Category with zero active services renders graceful empty state instead of stale fallback cards
        $emptyCategory = \App\Models\ServiceCategory::create([
            'name' => 'Coming Soon Desk',
            'slug' => 'coming-soon-desk',
            'description' => 'Fresh category with no services yet',
            'status' => 'active',
            'sort_order' => 4,
        ]);
        $emptyRes = $this->get('/services/' . $emptyCategory->slug);
        $emptyRes->assertStatus(200);
        $emptyRes->assertSee('Coming Soon Desk', false);
        $emptyRes->assertSee('Services Coming Soon', false);
        $emptyRes->assertDontSee('Delite Stock Cash', false);
    }
}
