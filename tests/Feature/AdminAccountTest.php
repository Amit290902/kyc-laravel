<?php

namespace Tests\Feature;

use App\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminAccountTest extends TestCase
{
    use RefreshDatabase;

    private function createSuperAdmin(string $email = 'superadmin@example.com'): array
    {
        $token = Str::random(64);
        $admin = Admin::create([
            'name' => 'Super Administrator',
            'email' => $email,
            'password' => Hash::make('Secret123!'),
            'role' => 'super_admin',
            'remember_token' => $token,
        ]);

        Cache::put('admin_token_' . $token, $admin->id, now()->addDays(90));

        return [$admin, $token];
    }

    private function createRegularAdmin(string $email = 'admin@example.com'): array
    {
        $token = Str::random(64);
        $admin = Admin::create([
            'name' => 'Regular Admin',
            'email' => $email,
            'password' => Hash::make('Secret123!'),
            'role' => 'admin',
            'remember_token' => $token,
        ]);

        Cache::put('admin_token_' . $token, $admin->id, now()->addDays(90));

        return [$admin, $token];
    }

    public function test_super_admin_can_list_and_search_admin_accounts(): void
    {
        [$superAdmin, $token] = $this->createSuperAdmin();
        [$admin1] = $this->createRegularAdmin('rajesh@example.com');
        [$admin2] = $this->createRegularAdmin('priya@example.com');

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/admin/admin-accounts');

        $response->assertOk()
            ->assertJsonStructure(['data', 'total', 'current_page']);

        // Verify super_admin is NOT included in the list
        $emails = collect($response->json('data'))->pluck('email')->all();
        $this->assertNotContains('superadmin@example.com', $emails);
        $this->assertContains('rajesh@example.com', $emails);
        $this->assertContains('priya@example.com', $emails);

        $searchResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/admin/admin-accounts?search=rajesh');

        $searchResponse->assertOk();
        $this->assertEquals(1, $searchResponse->json('total'));
        $this->assertEquals('rajesh@example.com', $searchResponse->json('data.0.email'));
    }

    public function test_super_admin_can_create_new_admin_account(): void
    {
        [$superAdmin, $token] = $this->createSuperAdmin();

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/admin/admin-accounts', [
                'name' => 'New Staff Admin',
                'email' => 'newstaff@example.com',
                'password' => 'StaffPass123!',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.email', 'newstaff@example.com')
            ->assertJsonPath('data.role', 'admin');

        $this->assertDatabaseHas('admins', [
            'email' => 'newstaff@example.com',
            'role' => 'admin',
        ]);
    }

    public function test_super_admin_can_update_admin_account(): void
    {
        [$superAdmin, $token] = $this->createSuperAdmin();
        [$admin] = $this->createRegularAdmin('target@example.com');

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->putJson("/api/admin/admin-accounts/{$admin->id}", [
                'name' => 'Updated Admin Name',
                'email' => 'updatedadmin@example.com',
            ]);

        $response->assertOk()
            ->assertJsonPath('data.name', 'Updated Admin Name')
            ->assertJsonPath('data.email', 'updatedadmin@example.com');

        $this->assertDatabaseHas('admins', [
            'id' => $admin->id,
            'name' => 'Updated Admin Name',
            'email' => 'updatedadmin@example.com',
        ]);
    }

    public function test_super_admin_cannot_update_super_admin_via_admin_accounts_crud(): void
    {
        [$superAdmin, $token] = $this->createSuperAdmin();

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->putJson("/api/admin/admin-accounts/{$superAdmin->id}", [
                'name' => 'Hacked Name',
                'email' => 'hacked@example.com',
            ]);

        $response->assertStatus(422);
    }

    public function test_super_admin_can_delete_regular_admin_account(): void
    {
        [$superAdmin, $token] = $this->createSuperAdmin();
        [$admin] = $this->createRegularAdmin('delete_me@example.com');

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->deleteJson("/api/admin/admin-accounts/{$admin->id}");

        $response->assertOk();
        $this->assertDatabaseMissing('admins', [
            'id' => $admin->id,
        ]);
    }

    public function test_super_admin_can_login_as_regular_admin_and_exit_impersonate(): void
    {
        [$superAdmin, $superToken] = $this->createSuperAdmin();
        [$targetAdmin] = $this->createRegularAdmin('agent@example.com');

        // 1. Perform Login As
        $loginAsResponse = $this->withHeader('Authorization', 'Bearer ' . $superToken)
            ->postJson("/api/admin/admin-accounts/{$targetAdmin->id}/login-as");

        $loginAsResponse->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['data' => ['token', 'redirect', 'admin']])
            ->assertPlainCookie('admin_token')
            ->assertPlainCookie('super_admin_impersonating', 'true')
            ->assertPlainCookie('original_super_admin_token');

        $targetToken = $loginAsResponse->json('data.token');
        $this->assertNotEmpty($targetToken);

        // 2. Perform Exit Impersonate
        $exitResponse = $this->withHeader('Authorization', 'Bearer ' . $targetToken)
            ->withUnencryptedCookie('original_super_admin_token', $superToken)
            ->postJson('/api/admin/admin-accounts/exit-impersonate', [
                'original_super_admin_token' => $superToken,
            ]);

        $exitResponse->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure(['data' => ['token', 'redirect', 'admin']])
            ->assertPlainCookie('admin_token');
    }

    public function test_regular_admin_cannot_access_admin_accounts_crud_or_login_as(): void
    {
        [$regularAdmin, $regularToken] = $this->createRegularAdmin('reg@example.com');
        [$otherAdmin] = $this->createRegularAdmin('other@example.com');

        $indexResponse = $this->withHeader('Authorization', 'Bearer ' . $regularToken)
            ->getJson('/api/admin/admin-accounts');
        $indexResponse->assertForbidden();

        $loginAsResponse = $this->withHeader('Authorization', 'Bearer ' . $regularToken)
            ->postJson("/api/admin/admin-accounts/{$otherAdmin->id}/login-as");
        $loginAsResponse->assertForbidden();
    }

    public function test_visiting_super_admin_secret_while_impersonating_restores_super_admin_without_403(): void
    {
        [$superAdmin, $superToken] = $this->createSuperAdmin();
        [$targetAdmin, $targetToken] = $this->createRegularAdmin('agent2@example.com');
        $superCode = (string) config('admin.route_code', 'KaJkIoePWm');

        // Simulate visiting super admin secret with impersonation cookies and regular admin session
        $response = $this->withSession([
            'impersonated_by_super_admin' => true,
            'original_super_admin_id' => $superAdmin->id,
            'original_super_admin_token' => $superToken,
            'admin_id' => $targetAdmin->id,
        ])
        ->withUnencryptedCookie('super_admin_impersonating', 'true')
        ->withUnencryptedCookie('original_super_admin_token', $superToken)
        ->withUnencryptedCookie('admin_token', $targetToken)
        ->get("/{$superCode}");

        $response->assertOk();
        $this->assertFalse($response->isForbidden());
        $this->assertTrue(auth()->guard('admin')->user()->isSuperAdmin());
    }

    public function test_regular_admin_visiting_super_admin_secret_redirects_to_regular_dashboard_without_403(): void
    {
        [$regularAdmin, $regularToken] = $this->createRegularAdmin('agent3@example.com');
        $superCode = (string) config('admin.route_code', 'KaJkIoePWm');
        $adminCode = (string) config('admin.panel_route_code', 'XqRkPmVzNt');

        $response = $this->withSession([
            'admin_id' => $regularAdmin->id,
        ])
        ->actingAs($regularAdmin, 'admin')
        ->get("/{$superCode}");

        $response->assertRedirect("/{$adminCode}/dashboard");
        $this->assertFalse($response->isForbidden());
    }
}
