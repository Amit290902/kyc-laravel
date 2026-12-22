<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): Admin
    {
        return Admin::create(['name' => 'Test Admin', 'email' => 'admin@example.test', 'role' => 'super_admin', 'password' => 'Password123!']);
    }

    private function payload(array $overrides = []): array
    {
        return array_merge(['name' => 'Aarav Sharma', 'email' => 'aarav@example.test', 'phone' => '+91 98765 43210', 'password' => 'Password123!', 'status' => 'active'], $overrides);
    }

    public function test_all_architecture_tables_migrate(): void
    {
        foreach (['users', 'kyc_profiles', 'about_sections', 'contact_inquiries', 'service_categories', 'services', 'locations', 'projects', 'legal_pages', 'job_openings', 'job_applications', 'blog_categories', 'blog_posts', 'blog_tags', 'blog_post_tag', 'galleries', 'gallery_images'] as $table) {
            $this->assertTrue(Schema::hasTable($table), $table);
        }
    }

    public function test_guests_and_clients_cannot_manage_users(): void
    {
        $this->getJson('/api/admin/users')->assertUnauthorized();
        $this->postJson('/api/admin/users', $this->payload())->assertUnauthorized();
        $this->actingAs(User::factory()->create())->getJson('/api/admin/users')->assertUnauthorized();
    }

    public function test_ten_letter_secret_route_and_authenticated_direct_routes(): void
    {
        // 10-letter secret route succeeds and serves Admin
        $response = $this->get('/KaJkIoePWm')->assertOk();
        $this->assertStringContainsString('moneyara research', strtolower($response->getContent()));
        $this->get('/admin/KaJkIoePWm')->assertOk();
        $this->get('/KaJkIoePWm/services/create')->assertOk();
        $this->get('/KaJkIoePWm/users/1/edit')->assertOk();
        $this->get('/admin/KaJkIoePWm/services')->assertOk();

        // Direct hit WITHOUT admin auth returns 404 (concealed from public direct hits)
        $this->get('/dashboard')->assertNotFound();
        $this->get('/users')->assertNotFound();
        $this->get('/services')->assertNotFound();
        $this->get('/blog')->assertNotFound();
        $this->get('/blogs')->assertNotFound();

        // Direct hit WITH active admin session succeeds
        $admin = $this->admin();
        $this->actingAs($admin, 'admin')->get('/dashboard')->assertOk();
        $this->actingAs($admin, 'admin')->get('/users')->assertOk();
        $this->actingAs($admin, 'admin')->get('/services')->assertOk();
        $this->actingAs($admin, 'admin')->get('/blog')->assertOk();
        $this->actingAs($admin, 'admin')->get('/blogs')->assertOk();

        // Invalid code or standard admin paths return 404
        $this->get('/admin/InvalidCod')->assertNotFound();
        $this->get('/admin')->assertNotFound();
        $this->get('/login')->assertNotFound();
    }

    public function test_admin_can_login_with_four_digit_otp_and_logout(): void
    {
        $admin = $this->admin();
        $admin->forceFill(['role' => 'admin'])->save();
        $this->postJson('/api/admin/login', ['email' => 'admin@example.test', 'password' => 'wrong'])->assertUnprocessable();

        // Submit credentials -> requires OTP and sends via Mail/Cache (never in response)
        $loginRes = $this->postJson('/api/admin/login', ['email' => 'admin@example.test', 'password' => 'Password123!'])
            ->assertOk()
            ->assertJsonPath('data.requires_otp', true)
            ->assertJsonMissingPath('data.otp');

        $otpData = cache()->get('admin_otp_' . \App\Models\Admin::where('email', 'admin@example.test')->value('id'));
        $this->assertIsArray($otpData);
        $otp = $otpData['otp'] ?? null;
        $this->assertNotEmpty($otp);
        $this->assertSame(4, strlen($otp));

        // Attempting to verify with wrong OTP fails
        $this->postJson('/api/admin/verify-otp', ['email' => 'admin@example.test', 'otp' => '0000'])->assertUnprocessable();

        // Verify with the 4-digit OTP succeeds and establishes session
        $this->postJson('/api/admin/verify-otp', ['email' => 'admin@example.test', 'otp' => $otp])
            ->assertOk()
            ->assertJsonMissingPath('data.password');

        $this->getJson('/api/admin/me')->assertOk();
        $this->postJson('/api/admin/logout')->assertOk();
        $this->getJson('/api/admin/me')->assertUnauthorized();
    }

    public function test_complete_user_lifecycle_with_soft_delete(): void
    {
        $this->actingAs($this->admin(), 'admin');
        $response = $this->postJson('/api/admin/users', $this->payload())->assertCreated()->assertJsonPath('data.name', 'Aarav Sharma')->assertJsonMissingPath('data.password');
        $uuid = $response->json('data.uuid');
        $user = User::where('uuid', $uuid)->firstOrFail();
        $this->assertTrue(Hash::check('Password123!', $user->password));
        $this->getJson('/api/admin/users/'.$uuid)->assertOk()->assertJsonPath('data.uuid', $uuid);
        $this->putJson('/api/admin/users/'.$uuid, $this->payload(['name' => 'Updated Name', 'status' => 'inactive', 'password' => '']))->assertOk()->assertJsonPath('data.status', 'inactive');
        $this->assertTrue(Hash::check('Password123!', $user->fresh()->password));
        $this->putJson('/api/admin/users/'.$uuid, $this->payload(['password' => 'NewPassword123!']))->assertOk();
        $this->assertTrue(Hash::check('NewPassword123!', $user->fresh()->password));
        $this->deleteJson('/api/admin/users/'.$uuid)->assertOk();
        $this->assertSoftDeleted('users', ['uuid' => $uuid]);
        $this->getJson('/api/admin/users/'.$uuid)->assertNotFound();
        $this->getJson('/api/admin/users')->assertJsonCount(0, 'data')->assertJsonPath('stats.total', 0);
        $this->postJson('/api/admin/users', $this->payload())->assertUnprocessable()->assertJsonValidationErrors('email');
    }

    public function test_validation_filters_and_pagination(): void
    {
        $this->actingAs($this->admin(), 'admin');
        $this->postJson('/api/admin/users', $this->payload(['email' => 'bad', 'password' => 'short', 'status' => 'unknown', 'phone' => 'abc']))->assertUnprocessable()->assertJsonValidationErrors(['email', 'password', 'status', 'phone']);
        $this->postJson('/api/admin/users', $this->payload())->assertCreated();
        $this->postJson('/api/admin/users', $this->payload(['email' => 'AARAV@example.test']))->assertUnprocessable()->assertJsonValidationErrors('email');
        User::factory()->count(12)->create(['status' => 'inactive']);
        $this->getJson('/api/admin/users?search=aarav&status=active')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('stats.total', 13);
        $this->getJson('/api/admin/users?per_page=10&page=2')->assertOk()->assertJsonCount(3, 'data');
        $this->getJson('/api/admin/users?status=blocked')->assertJsonCount(0, 'data');
        $this->getJson('/api/admin/users?per_page=1000')->assertUnprocessable();
        $this->getJson('/api/admin/users/not-a-uuid')->assertNotFound();
    }

    public function test_profile_upload_replace_remove_and_validation(): void
    {
        Storage::fake('local');
        $this->actingAs($this->admin(), 'admin');
        $response = $this->post('/api/admin/users', $this->payload(['profile_image' => UploadedFile::fake()->image('avatar.jpg')]), ['Accept' => 'application/json'])->assertCreated();
        $user = User::where('uuid', $response->json('data.uuid'))->firstOrFail();
        $original = $user->profile_image;
        Storage::disk('local')->assertExists($original);
        $this->get('/api/admin/users/'.$user->uuid.'/image')->assertOk();
        $this->post('/api/admin/users/'.$user->uuid, $this->payload(['_method' => 'PUT', 'profile_image' => UploadedFile::fake()->image('replacement.png')]), ['Accept' => 'application/json'])->assertOk();
        Storage::disk('local')->assertMissing($original);
        $replacement = $user->fresh()->profile_image;
        Storage::disk('local')->assertExists($replacement);
        $this->putJson('/api/admin/users/'.$user->uuid, $this->payload(['remove_image' => true]))->assertOk()->assertJsonPath('data.profile_image', null);
        Storage::disk('local')->assertMissing($replacement);
        $this->post('/api/admin/users', $this->payload(['email' => 'other@example.test', 'profile_image' => UploadedFile::fake()->create('bad.svg', 2, 'image/svg+xml')]), ['Accept' => 'application/json'])->assertUnprocessable();
    }

    public function test_user_sorting_and_id_field(): void
    {
        $this->actingAs($this->admin(), 'admin');
        $userA = User::factory()->create(['name' => 'Alice Adams', 'email' => 'alice@test.com', 'created_at' => now()->subDays(2)]);
        $userB = User::factory()->create(['name' => 'Bob Builder', 'email' => 'bob@test.com', 'created_at' => now()->subDay()]);

        // Ascending by name
        $res = $this->getJson('/api/admin/users?sort_by=name&sort_dir=asc')->assertOk();
        $this->assertSame('Alice Adams', $res->json('data.0.name'));
        $this->assertNotNull($res->json('data.0.id'));

        // Descending by name
        $res = $this->getJson('/api/admin/users?sort_by=name&sort_dir=desc')->assertOk();
        $this->assertSame('Bob Builder', $res->json('data.0.name'));
    }
}
