<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\ClientNotification;
use App\Models\KycProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ClientPortalTest extends TestCase
{
    use RefreshDatabase;

    public function test_client_can_login_with_email_and_password_and_receives_prefilled_otp(): void
    {
        $user = User::factory()->create([
            'email' => 'client_test@moneyara.com',
            'password' => Hash::make('secret123'),
            'status' => 'active',
        ]);

        $response = $this->postJson('/api/client/login', [
            'email' => 'client_test@moneyara.com',
            'password' => 'secret123',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.requires_otp', true)
            ->assertJsonPath('data.email', 'client_test@moneyara.com')
            ->assertJsonMissingPath('data.otp');

        $otp = Cache::get('client_otp_' . $user->id)['otp'] ?? null;
        $this->assertNotEmpty($otp);
        $this->assertEquals(4, strlen($otp));
    }

    public function test_client_login_fails_with_invalid_or_old_password_after_reset(): void
    {
        $user = User::factory()->create([
            'email' => 'client_pwd_test@moneyara.com',
            'password' => Hash::make('InitialPassword123!'),
            'status' => 'active',
        ]);

        // Wrong password must fail with 422
        $wrongResponse = $this->postJson('/api/client/login', [
            'email' => 'client_pwd_test@moneyara.com',
            'password' => 'WrongPassword999!',
        ]);
        $wrongResponse->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        // Non-existent user must fail with 422
        $nonExistentResponse = $this->postJson('/api/client/login', [
            'email' => 'nonexistent_user@moneyara.com',
            'password' => 'AnyPassword123!',
        ]);
        $nonExistentResponse->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        // Update password to new password
        $user->password = Hash::make('NewUpdatedPassword123!');
        $user->save();

        // Old password must now fail
        $oldPwdResponse = $this->postJson('/api/client/login', [
            'email' => 'client_pwd_test@moneyara.com',
            'password' => 'InitialPassword123!',
        ]);
        $oldPwdResponse->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        // New password must succeed
        $newPwdResponse = $this->postJson('/api/client/login', [
            'email' => 'client_pwd_test@moneyara.com',
            'password' => 'NewUpdatedPassword123!',
        ]);
        $newPwdResponse->assertOk()
            ->assertJsonPath('data.requires_otp', true);
    }

    public function test_client_can_verify_otp_and_login_to_portal(): void
    {
        $user = User::factory()->create([
            'email' => 'client_otp_test@moneyara.com',
            'password' => Hash::make('secret123'),
        ]);

        Cache::put('client_otp_' . $user->id, [
            'otp' => '4821',
            'attempts' => 0,
        ], now()->addMinutes(10));

        $response = $this->postJson('/api/client/verify-otp', [
            'email' => 'client_otp_test@moneyara.com',
            'otp' => '4821',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.email', 'client_otp_test@moneyara.com');

        $this->assertAuthenticatedAs($user, 'web');
    }

    public function test_client_me_endpoint_returns_user_with_kyc_and_unread_notifications(): void
    {
        $user = User::factory()->create(['email' => 'me_test@moneyara.com']);
        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'pan_number' => 'ABCDE1234F',
            'father_name' => 'Test Father',
            'address' => 'Test Address',
            'city' => 'Seoni',
            'state' => 'Madhya Pradesh',
            'pincode' => '480661',
            'country' => 'India',
            'declaration_accepted' => true,
            'verification_status' => 'pending',
        ]);

        ClientNotification::create([
            'user_id' => $user->id,
            'type' => 'general',
            'title' => 'Welcome',
            'message' => 'Welcome to Moneyara',
            'is_read' => false,
        ]);

        $response = $this->actingAs($user, 'web')->getJson('/api/client/me');

        $response->assertOk()
            ->assertJsonPath('data.email', 'me_test@moneyara.com')
            ->assertJsonPath('data.kyc.pan_number', 'ABCDE1234F')
            ->assertJsonPath('data.kyc.verification_status', 'pending')
            ->assertJsonPath('data.unread_notifications', 1);
    }

    public function test_messages_tab_returns_four_cards_metrics(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'web')->getJson('/api/client/messages');

        $response->assertOk()
            ->assertJsonCount(4, 'data.cards');

        $cards = $response->json('data.cards');
        $cardIds = array_column($cards, 'id');
        $this->assertContains('total_messages', $cardIds);
        $this->assertContains('unread_messages', $cardIds);
        $this->assertContains('read_messages', $cardIds);
        $this->assertContains('weekly_messages', $cardIds);
    }

    public function test_admin_accepting_kyc_generates_onsite_client_notification(): void
    {
        $admin = Admin::create([
            'name' => 'Admin Officer',
            'email' => 'admin_officer@trading.local',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);

        $user = User::factory()->create(['email' => 'kyc_user@moneyara.com']);
        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'pan_number' => 'ABCDE1234F',
            'father_name' => 'Test Father',
            'address' => 'Test Address',
            'city' => 'Seoni',
            'state' => 'Madhya Pradesh',
            'pincode' => '480661',
            'country' => 'India',
            'declaration_accepted' => true,
            'verification_status' => 'pending',
        ]);

        $this->actingAs($admin, 'admin')->postJson("/api/admin/kyc-profiles/{$kyc->id}/accept", [
            'admin_remarks' => 'Verified through SEBI portal',
        ])->assertOk();

        // Check DB has ClientNotification
        $this->assertDatabaseHas('client_notifications', [
            'user_id' => $user->id,
            'type' => 'kyc_approved',
            'title' => 'KYC Verification Approved',
        ]);

        // Client fetches notifications
        $response = $this->actingAs($user, 'web')->getJson('/api/client/notifications');

        $response->assertOk()
            ->assertJsonPath('data.unread_count', 1);

        $notification = $response->json('data.notifications.0');
        $this->assertEquals('kyc_approved', $notification['type']);
        $this->assertEquals('KYC Verification Approved', $notification['title']);
    }

    public function test_normal_client_me_endpoint_returns_is_impersonating_false_and_clears_stale_impersonation_cookie(): void
    {
        $user = User::factory()->create(['status' => 'active']);

        // Call /me with stale admin_impersonating cookie as a normal client
        $response = $this->actingAs($user, 'web')
            ->withCookie('admin_impersonating', 'true')
            ->getJson('/api/client/me');

        $response->assertOk()
            ->assertJsonPath('data.is_impersonating', false);

        // Server must strip the stale cookie
        $response->assertCookieExpired('admin_impersonating');
    }

    public function test_super_admin_can_login_as_client_and_me_returns_is_impersonating_true(): void
    {
        $superAdmin = Admin::create([
            'name' => 'Super Administrator',
            'email' => 'super_admin_test@moneyara.com',
            'password' => Hash::make('Secret123!'),
            'role' => 'super_admin',
        ]);
        $superAdminToken = \Illuminate\Support\Str::random(64);
        $superAdmin->forceFill(['remember_token' => $superAdminToken])->save();
        Cache::put('admin_token_' . $superAdminToken, $superAdmin->id, now()->addDays(90));

        $user = User::factory()->create(['status' => 'active']);

        // Super Admin calls login-as
        $loginAsResponse = $this->withHeader('Authorization', 'Bearer ' . $superAdminToken)
            ->postJson("/api/admin/users/{$user->id}/login-as");

        $loginAsResponse->assertOk()
            ->assertJsonPath('success', true);

        $clientToken = $loginAsResponse->json('data.token');
        $this->assertNotEmpty($clientToken);

        // Fetch /me using the impersonation token
        $meResponse = $this->withHeader('Authorization', 'Bearer ' . $clientToken)
            ->getJson('/api/client/me');

        $meResponse->assertOk()
            ->assertJsonPath('data.is_impersonating', true);
    }

    public function test_regular_admin_cannot_login_as_client(): void
    {
        $regularAdmin = Admin::create([
            'name' => 'Regular Admin',
            'email' => 'regular_admin_test@moneyara.com',
            'password' => Hash::make('Secret123!'),
            'role' => 'admin',
        ]);
        $token = \Illuminate\Support\Str::random(64);
        $regularAdmin->forceFill(['remember_token' => $token])->save();
        Cache::put('admin_token_' . $token, $regularAdmin->id, now()->addDays(90));

        $user = User::factory()->create(['status' => 'active']);

        // Regular admin should be rejected from impersonating clients
        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson("/api/admin/users/{$user->id}/login-as");

        $response->assertStatus(403);
    }

    public function test_client_portal_spa_route_returns_ok(): void
    {
        $response = $this->get('/client');
        $response->assertStatus(200);

        $user = User::factory()->create();
        $dashboardResponse = $this->actingAs($user, 'web')->get('/client/dashboard');
        $dashboardResponse->assertStatus(200);
    }
}
