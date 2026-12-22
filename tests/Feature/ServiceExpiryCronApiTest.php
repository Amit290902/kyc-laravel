<?php

namespace Tests\Feature;

use App\Mail\ServiceExpiryAlertMail;
use App\Models\Admin;
use App\Models\DeviceNotificationToken;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServicePricing;
use App\Models\Setting;
use App\Models\User;
use App\Models\UserService;
use App\Services\FirebaseNotificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ServiceExpiryCronApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Setting::set('services_expired_alert_days', '-2, 0, 2', 'logic');
    }

    private function createAdminToken(Admin $admin): string
    {
        $token = 'token_' . bin2hex(random_bytes(16));
        $admin->remember_token = $token;
        $admin->save();
        Cache::put('admin_token_' . $token, $admin->id, now()->addDays(90));

        return $token;
    }

    public function test_cron_api_executes_and_returns_json(): void
    {
        Mail::fake();

        $response = $this->getJson('/api/cron/services-expiry-alerts');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'date',
                    'offsets',
                    'total_matching_services',
                    'total_clients_notified',
                    'already_processed',
                    'channels_delivered',
                    'clients',
                    'errors',
                ],
            ]);
    }

    public function test_cron_api_sends_email_fcm_and_onsite_notifications_with_force(): void
    {
        Mail::fake();

        // Create active client
        $user = User::factory()->create([
            'email' => 'client.test@example.com',
            'status' => 'active',
        ]);

        // Create FCM Token
        DeviceNotificationToken::create([
            'user_id' => $user->id,
            'device_id' => 'device-uuid-test-999',
            'token' => 'fcm-device-test-token-12345',
            'token_hash' => hash('sha256', 'fcm-device-test-token-12345'),
            'platform' => 'android',
        ]);

        $category = ServiceCategory::create(['name' => 'Equity Services', 'status' => 'active']);
        $service = Service::create([
            'name' => 'Intraday Cash Advisory',
            'service_category_id' => $category->id,
            'status' => 'active',
        ]);
        $pricing = ServicePricing::create([
            'service_id' => $service->id,
            'plan_name' => 'Monthly Pro',
            'duration' => '1 Month',
            'price' => 5000,
            'status' => 'active',
        ]);

        // Evaluate today as 2026-10-26. End date is 2026-10-28 (offset -2, 2 days before)
        $evalDate = '2026-10-26';
        $endDate = '2026-10-28';

        $userService = UserService::create([
            'user_id' => $user->id,
            'service_id' => $service->id,
            'service_category_id' => $category->id,
            'service_pricing_id' => $pricing->id,
            'service_name' => $service->name,
            'start_date' => '2026-09-28',
            'end_date' => $endDate,
            'status' => 'active',
        ]);

        // Mock Firebase Service to succeed
        $mockFirebase = $this->createMock(FirebaseNotificationService::class);
        $mockFirebase->expects($this->once())
            ->method('sendToTokens')
            ->willReturn(['success' => true, 'sent_count' => 1, 'failure_count' => 0]);
        $this->app->instance(FirebaseNotificationService::class, $mockFirebase);

        $response = $this->postJson("/api/cron/services-expiry-alerts?date={$evalDate}&force=1");

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.total_matching_services', 1)
            ->assertJsonPath('data.total_clients_notified', 1)
            ->assertJsonPath('data.channels_delivered.email', 1)
            ->assertJsonPath('data.channels_delivered.fcm', 1)
            ->assertJsonPath('data.channels_delivered.onsite', 1);

        // 1. Email asserted
        Mail::assertSent(ServiceExpiryAlertMail::class, function ($mail) use ($user) {
            return $mail->hasTo('client.test@example.com');
        });

        // 2. Onsite notification asserted
        $this->assertDatabaseHas('client_notifications', [
            'user_id' => $user->id,
            'type' => 'service_expiry',
        ]);

        // 3. ServiceExpiryAlertLog asserted
        $this->assertDatabaseHas('service_expiry_alert_logs', [
            'user_id' => $user->id,
            'user_service_id' => $userService->id,
            'offset_day' => -2,
            'status' => 'sent',
        ]);
    }

    public function test_admin_trigger_expiry_alerts_endpoint(): void
    {
        Mail::fake();

        $admin = Admin::create([
            'name' => 'Admin Test',
            'email' => 'admintest@example.com',
            'password' => bcrypt('password123'),
            'role' => 'admin',
            'permissions' => ['settings' => ['show' => true, 'edit' => true]],
            'is_active' => true,
        ]);

        $token = $this->createAdminToken($admin);

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/admin/settings/trigger-expiry-alerts', [
                'force' => true,
            ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.success', true);
    }
}
