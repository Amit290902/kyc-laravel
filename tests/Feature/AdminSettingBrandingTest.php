<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminSettingBrandingTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminWithToken(): array
    {
        $token = 'test_token_' . bin2hex(random_bytes(16));
        $admin = Admin::create([
            'name' => 'Super Admin',
            'email' => 'superadmin@trading.local',
            'role' => 'super_admin',
            'password' => bcrypt('password123'),
            'remember_token' => $token,
        ]);

        Cache::put('admin_token_' . $token, $admin->id, now()->addDays(90));

        return [$admin, $token];
    }

    public function test_unauthenticated_requests_to_settings_are_rejected(): void
    {
        $response = $this->getJson('/api/admin/settings');
        $response->assertStatus(401);
    }

    public function test_admin_can_fetch_settings_using_bearer_token(): void
    {
        [$admin, $token] = $this->createAdminWithToken();

        $response = $this->getJson('/api/admin/settings', [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'settings',
                    'grouped',
                    'map',
                ],
            ]);
    }

    public function test_admin_can_fetch_settings_using_query_param_token(): void
    {
        [$admin, $token] = $this->createAdminWithToken();

        $response = $this->getJson('/api/admin/settings?admin_token=' . $token);

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'settings',
                    'grouped',
                    'map',
                ],
            ]);
    }

    public function test_admin_can_fetch_settings_using_cookie_token(): void
    {
        [$admin, $token] = $this->createAdminWithToken();

        $response = $this->call(
            'GET',
            '/api/admin/settings',
            [],
            ['admin_token' => $token],
            [],
            ['HTTP_ACCEPT' => 'application/json']
        );

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    'settings',
                    'grouped',
                    'map',
                ],
            ]);
    }

    public function test_admin_can_upload_branding_logo_and_favicon(): void
    {
        Storage::fake('public');
        [$admin, $token] = $this->createAdminWithToken();

        $logoFile = UploadedFile::fake()->image('my_logo.png', 400, 100);
        $faviconFile = UploadedFile::fake()->image('my_favicon.png', 32, 32);

        $response = $this->post('/api/admin/settings?admin_token=' . $token, [
            'settings' => [
                'site_name' => 'Moneyara Test Brand',
                'site_tagline' => 'Next Gen Trading',
            ],
            'site_logo' => $logoFile,
            'site_favicon' => $faviconFile,
        ], [
            'Accept' => 'application/json',
        ]);

        $response->assertOk();

        $this->assertEquals('Moneyara Test Brand', Setting::get('site_name'));
        $this->assertNotNull(Setting::get('site_logo'));
        $this->assertNotNull(Setting::get('site_favicon'));
        $this->assertNotNull(Setting::get('branding_version'));

        // Test public branding asset route serves the newly configured logo
        $assetResponse = $this->get('/branding-asset/site_logo');
        $assetResponse->assertOk();

        $faviconResponse = $this->get('/branding-asset/site_favicon');
        $faviconResponse->assertOk();
    }

    public function test_admin_can_upload_regular_admin_logo_and_favicon(): void
    {
        Storage::fake('public');
        [$admin, $token] = $this->createAdminWithToken();

        $logoFile = UploadedFile::fake()->image('regular_admin_logo.png', 400, 100);
        $faviconFile = UploadedFile::fake()->image('regular_admin_favicon.png', 32, 32);

        $response = $this->post('/api/admin/settings?admin_token=' . $token, [
            'regular_admin_logo' => $logoFile,
            'regular_admin_favicon' => $faviconFile,
        ], [
            'Accept' => 'application/json',
        ]);

        $response->assertOk();

        $this->assertNotNull(Setting::get('regular_admin_logo'));
        $this->assertNotNull(Setting::get('regular_admin_favicon'));
        $this->assertEquals(Setting::get('regular_admin_logo'), Setting::get('sub_admin_logo'));
        $this->assertEquals(Setting::get('regular_admin_favicon'), Setting::get('sub_admin_favicon'));

        // Test public branding asset route serves the newly configured regular admin logo and favicon
        $logoResponse = $this->get('/branding-asset/regular_admin_logo');
        $logoResponse->assertOk();

        $faviconResponse = $this->get('/branding-asset/regular_admin_favicon');
        $faviconResponse->assertOk();
    }
}
