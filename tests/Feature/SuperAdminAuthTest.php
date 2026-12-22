<?php

namespace Tests\Feature;

use App\Mail\LoginOtpMail;
use App\Models\Admin;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class SuperAdminAuthTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_super_admin_account_exists_and_is_unique_after_seeding(): void
    {
        $superAdmin = Admin::where('email', 'moneyararesearch@gmail.com')->first();

        $this->assertNotNull($superAdmin, 'Super Admin account must exist.');
        $this->assertSame('super_admin', $superAdmin->role);
        $this->assertTrue($superAdmin->isSuperAdmin());
        $this->assertTrue(Hash::check('moneyara@#2026', $superAdmin->password));

        // Exactly one super_admin account must exist
        $this->assertSame(1, Admin::where('role', 'super_admin')->count());

        // Obsolete admin@trading.local must be deleted
        $this->assertNull(Admin::where('email', 'admin@trading.local')->first());

        // Anuj admin account is preserved with role admin
        $anuj = Admin::where('email', 'anujnirmalkar01@gmail.com')->first();
        $this->assertNotNull($anuj);
        $this->assertSame('admin', $anuj->role);
        $this->assertFalse($anuj->isSuperAdmin());
    }

    public function test_super_admin_login_dispatches_otp_to_developer_email_without_exposing_it(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/super-admin/login', [
            'email' => 'moneyararesearch@gmail.com',
            'password' => 'moneyara@#2026',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.requires_otp', true)
            ->assertJsonPath('data.email', 'moneyararesearch@gmail.com')
            ->assertJsonMissingPath('data.otp');

        // OTP must be sent to the configured developer email (SUPER_ADMIN_OTP_EMAIL)
        $developerEmail = config('admin.super_admin_otp_email', 'moneyararesearch@gmail.com');
        Mail::assertSent(LoginOtpMail::class, function ($mail) use ($developerEmail) {
            return $mail->hasTo($developerEmail)
                && $mail->lifetimeMinutes === 10
                && strlen($mail->otp) === 4;
        });

        // OTP is stored in database and cache, never exposed to user
        $superAdmin = Admin::where('email', 'moneyararesearch@gmail.com')->first();
        $this->assertNotNull($superAdmin->otp);
        $this->assertSame(4, strlen($superAdmin->otp));
    }

    public function test_super_admin_login_rejects_regular_admin(): void
    {
        $response = $this->postJson('/api/super-admin/login', [
            'email' => 'anujnirmalkar01@gmail.com',
            'password' => 'Admin@12345',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_super_admin_login_rejects_incorrect_password(): void
    {
        $response = $this->postJson('/api/super-admin/login', [
            'email' => 'moneyararesearch@gmail.com',
            'password' => 'wrong_password',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_super_admin_verify_otp_fails_with_incorrect_code(): void
    {
        $this->postJson('/api/super-admin/login', [
            'email' => 'moneyararesearch@gmail.com',
            'password' => 'moneyara@#2026',
        ])->assertOk();

        $response = $this->postJson('/api/super-admin/verify-otp', [
            'email' => 'moneyararesearch@gmail.com',
            'otp' => '0000',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['otp']);
    }

    public function test_super_admin_verify_otp_succeeds_and_issues_token(): void
    {
        $this->postJson('/api/super-admin/login', [
            'email' => 'moneyararesearch@gmail.com',
            'password' => 'moneyara@#2026',
        ])->assertOk();

        $superAdmin = Admin::where('email', 'moneyararesearch@gmail.com')->first();
        $otp = $superAdmin->otp;

        $response = $this->postJson('/api/super-admin/verify-otp', [
            'email' => 'moneyararesearch@gmail.com',
            'otp' => $otp,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.email', 'moneyararesearch@gmail.com')
            ->assertJsonPath('data.role', 'super_admin');

        $token = $response->json('data.token');
        $this->assertNotEmpty($token);
        $this->assertSame(64, strlen($token));

        // OTP is cleared from database
        $superAdmin->refresh();
        $this->assertNull($superAdmin->otp);

        // Access protected super admin endpoints with Bearer token
        $meRes = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/super-admin/me');

        $meRes->assertOk()
            ->assertJsonPath('data.email', 'moneyararesearch@gmail.com')
            ->assertJsonPath('data.role', 'super_admin');

        // Access super admin dashboard
        $dashRes = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/super-admin/dashboard');

        $dashRes->assertOk();
    }

    public function test_regular_admin_is_forbidden_from_super_admin_protected_routes(): void
    {
        $regularAdmin = Admin::where('email', 'anujnirmalkar01@gmail.com')->first();
        $token = 'regular_admin_token_abcdef1234567890abcdef1234567890abcdef1234567890';
        $regularAdmin->forceFill(['remember_token' => $token])->save();
        Cache::put('admin_token_'.$token, $regularAdmin->id, now()->addDays(30));

        // Regular admin trying to access Super Admin me endpoint receives 403 Forbidden
        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/super-admin/me');

        $response->assertStatus(403);

        // Regular admin trying to access Super Admin dashboard receives 403 Forbidden
        $dashResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/super-admin/dashboard');

        $dashResponse->assertStatus(403);

        // Obvious panel routes stay concealed.
        $this->actingAs($regularAdmin, 'admin')->get('/super-admin/users')->assertNotFound();
    }

    public function test_super_admin_resend_otp_dispatches_to_developer_email(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/super-admin/resend-otp', [
            'email' => 'moneyararesearch@gmail.com',
        ]);

        $response->assertOk();

        $developerEmail = config('admin.super_admin_otp_email', 'moneyararesearch@gmail.com');
        Mail::assertSent(LoginOtpMail::class, function ($mail) use ($developerEmail) {
            return $mail->hasTo($developerEmail);
        });
    }

    public function test_super_admin_logout_clears_token(): void
    {
        $superAdmin = Admin::where('email', 'moneyararesearch@gmail.com')->first();
        $token = 'super_admin_token_1234567890_abcdefghijklmnopqrstuvwxyz_0987654321';
        $superAdmin->forceFill(['remember_token' => $token])->save();
        Cache::put('admin_token_'.$token, $superAdmin->id, now()->addDays(30));

        // Logout
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/super-admin/logout')
            ->assertOk();

        // Cached token removed
        $this->assertNull(Cache::get('admin_token_'.$token));

        // Subsequent call returns 401 Unauthenticated
        $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/super-admin/me')
            ->assertUnauthorized();
    }

    public function test_super_admin_cannot_login_via_regular_admin_api(): void
    {
        Mail::fake();

        $response = $this->postJson('/api/admin/login', [
            'email' => 'moneyararesearch@gmail.com',
            'password' => 'moneyara@#2026',
        ]);

        $response->assertUnprocessable()->assertJsonValidationErrors('email');
        Mail::assertNothingSent();
    }

    public function test_super_admin_web_routes_render_cleanly(): void
    {
        $secret = config('admin.route_code');
        $this->get('/'.$secret)->assertOk();
        $this->get('/'.$secret.'/dashboard')->assertOk();
        $this->get('/super-admin/login')->assertNotFound();
        $this->get('/super-admin')->assertNotFound();
    }

    public function test_run_migrate_setup_route_with_valid_secret(): void
    {
        $secret = config('admin.route_code', 'KaJkIoePWm');

        // Invalid secret returns 404
        $this->get('/run-migrate-setup/invalidSecret')->assertNotFound();

        // Valid secret runs migration and returns 200
        $res = $this->get('/run-migrate-setup/'.$secret);
        $res->assertOk();
        $this->assertStringContainsString('Database Migration Status', $res->getContent());
    }
}
