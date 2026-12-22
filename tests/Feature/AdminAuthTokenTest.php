<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminAuthTokenTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(): Admin
    {
        return Admin::create([
            'name' => 'Super Admin',
            'email' => 'admin@moneyararesearch.in',
            'role' => 'super_admin',
            'password' => 'SecurePassword123!',
        ]);
    }

    public function test_unauthenticated_admin_request_returns_401_with_bearer_challenge(): void
    {
        $response = $this->getJson('/api/admin/settings');

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Unauthenticated.']);
        $this->assertSame('Bearer', $response->headers->get('WWW-Authenticate'));
    }

    public function test_admin_verify_otp_returns_bearer_token(): void
    {
        $admin = $this->createAdmin();

        // Step 1: Login triggers OTP
        $this->postJson('/api/super-admin/login', [
            'email' => 'admin@moneyararesearch.in',
            'password' => 'SecurePassword123!',
        ])->assertOk()->assertJsonPath('data.requires_otp', true);

        $admin->refresh();
        $otp = $admin->otp ?? (Cache::get('admin_otp_'.$admin->id)['otp'] ?? null);
        $this->assertNotNull($otp);

        // Step 2: Verify OTP returns token
        $verifyRes = $this->postJson('/api/super-admin/verify-otp', [
            'email' => 'admin@moneyararesearch.in',
            'otp' => $otp,
        ])->assertOk();

        $token = $verifyRes->json('data.token');
        $this->assertNotEmpty($token);
        $this->assertSame(64, strlen($token));

        // Token is stored in cache & admins table
        $this->assertSame($admin->id, Cache::get('admin_token_'.$token));
        $this->assertSame($token, $admin->fresh()->remember_token);
    }

    public function test_bearer_token_authenticates_settings_get_request(): void
    {
        $admin = $this->createAdmin();
        $token = 'test_token_1234567890_abcdefghijklmnopqrstuvwxyz_0987654321';
        $admin->forceFill(['remember_token' => $token])->save();
        Cache::put('admin_token_'.$token, $admin->id, now()->addDays(30));

        Setting::set('site_name', 'Moneyara Research');

        // Request with Bearer token header
        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/admin/settings');

        $response->assertOk();
        $response->assertJsonPath('data.map.site_name', 'Moneyara Research');
    }

    public function test_bearer_token_authenticates_settings_post_and_logo_upload(): void
    {
        Storage::fake('public');
        $admin = $this->createAdmin();
        $token = 'test_token_logo_upload_1234567890_abcdefghijklmnopqrstuvwxyz';
        $admin->forceFill(['remember_token' => $token])->save();
        Cache::put('admin_token_'.$token, $admin->id, now()->addDays(90));

        $fakeLogo = UploadedFile::fake()->image('custom_admin_logo.png', 200, 200);

        // Scenario 1: Authorization Header
        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->post('/api/admin/settings', [
                'settings' => [
                    'company_name' => 'Moneyara Research Pvt Ltd',
                ],
                'admin_logo' => $fakeLogo,
            ]);

        $response->assertOk();
        $this->assertSame('Moneyara Research Pvt Ltd', Setting::get('company_name'));
        $this->assertNotNull(Setting::get('admin_logo'));

        // Scenario 2: Token passed directly in FormData (when cPanel/LiteSpeed strips Authorization headers on multipart)
        $fakeFavicon = UploadedFile::fake()->image('custom_admin_favicon.png', 32, 32);
        $response2 = $this->post('/api/admin/settings', [
            'settings' => [
                'support_email' => 'support@moneyararesearch.in',
            ],
            'admin_favicon' => $fakeFavicon,
            'bearer_token' => $token,
        ]);

        $response2->assertOk();
        $this->assertSame('support@moneyararesearch.in', Setting::get('support_email'));
        $this->assertNotNull(Setting::get('admin_favicon'));

        // Scenario 3: Token passed in URL query param
        $response3 = $this->getJson('/api/admin/settings?admin_token='.$token);
        $response3->assertOk();
        $response3->assertJsonPath('data.map.support_email', 'support@moneyararesearch.in');

        // Scenario 4: Token passed in X-Admin-Token header
        $response4 = $this->withHeader('X-Admin-Token', $token)
            ->getJson('/api/admin/settings');
        $response4->assertOk();
    }

    public function test_invalid_bearer_token_returns_401(): void
    {
        $response = $this->withHeader('Authorization', 'Bearer invalid_nonexistent_token')
            ->getJson('/api/admin/settings');

        $response->assertStatus(401);
        $response->assertJson(['message' => 'Unauthenticated.']);
    }

    public function test_admin_logout_revokes_bearer_token(): void
    {
        $admin = $this->createAdmin();
        $token = 'test_token_logout_1234567890_abcdefghijklmnopqrstuvwxyz';
        $admin->forceFill(['remember_token' => $token])->save();
        Cache::put('admin_token_'.$token, $admin->id, now()->addDays(30));

        // Logout using Bearer token
        $logoutRes = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/super-admin/logout');

        $logoutRes->assertOk();

        // Token revoked from cache and rotated in database
        $this->assertNull(Cache::get('admin_token_'.$token));
        $this->assertNotSame($token, $admin->fresh()->remember_token);

        // Next request with same token fails
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/admin/settings')
            ->assertStatus(401);
    }

    public function test_admin_session_auth_works_without_db_remember_token(): void
    {
        $admin = $this->createAdmin();
        $admin->forceFill(['remember_token' => null])->save();
        Cache::flush();

        // 1. Verify OTP with session
        $admin->forceFill([
            'otp' => '9999',
            'otp_expires_at' => now()->addMinutes(10),
            'otp_attempts' => 0,
        ])->save();

        $verifyRes = $this->postJson('/api/super-admin/verify-otp', [
            'email' => 'admin@moneyararesearch.in',
            'otp' => '9999',
        ]);
        $verifyRes->assertOk();
        $token = $verifyRes->json('data.token');

        // Clear remember_token and Cache again to simulate DB wipe/out-of-sync DB
        $admin->forceFill(['remember_token' => null])->save();
        Cache::flush();

        // Request with session and token should succeed seamlessly
        $res = $this->withSession(['admin_id' => $admin->id, 'admin_token' => $token])
            ->getJson('/api/admin/settings?admin_token='.$token);
        $res->assertOk();

        // POST request to settings with session should also succeed seamlessly
        $postRes = $this->withSession(['admin_id' => $admin->id, 'admin_token' => $token])
            ->postJson('/api/admin/settings?admin_token='.$token, [
                'settings' => ['company_name' => 'Session Driven Corp'],
            ]);
        $postRes->assertOk();
        $this->assertSame('Session Driven Corp', Setting::get('company_name'));
    }

    public function test_admin_secret_route_accepts_both_exact_code_and_typo_variation(): void
    {
        $responseExact = $this->get('/KaJkIoePWm');
        $responseExact->assertOk();

        $responseTypo = $this->get('/KaJkloePWm');
        $responseTypo->assertOk();
    }
}
