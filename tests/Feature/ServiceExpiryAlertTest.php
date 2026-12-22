<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\DeviceNotificationToken;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServiceExpiryAlertLog;
use App\Models\Setting;
use App\Models\User;
use App\Models\UserService;
use App\Services\ServiceExpiryAlertService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class ServiceExpiryAlertTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminToken(Admin $admin): string
    {
        $token = 'token_' . bin2hex(random_bytes(16));
        $admin->remember_token = $token;
        $admin->save();
        Cache::put('admin_token_' . $token, $admin->id, now()->addDays(90));

        return $token;
    }

    public function test_offset_calculation_and_target_dates()
    {
        $service = app(ServiceExpiryAlertService::class);
        $today = Carbon::parse('2026-10-15');
        $offsets = [-3, -2, 0, 2, 3];

        $targetDatesMap = $service->getTargetDatesMap($offsets, $today);

        // offset -3 (3 days before expiry on Oct 15) -> service ends on Oct 18
        $this->assertEquals(-3, $targetDatesMap['2026-10-18']);

        // offset 0 (on expiry day) -> service ends on Oct 15
        $this->assertEquals(0, $targetDatesMap['2026-10-15']);

        // offset 2 (2 days after expiry on Oct 15) -> service ended on Oct 13
        $this->assertEquals(2, $targetDatesMap['2026-10-13']);

        // If service ends on Oct 15:
        // On Oct 12: offset is -3
        $mapOct12 = $service->getTargetDatesMap($offsets, Carbon::parse('2026-10-12'));
        $this->assertArrayHasKey('2026-10-15', $mapOct12);
        $this->assertEquals(-3, $mapOct12['2026-10-15']);

        // On Oct 15: offset is 0
        $mapOct15 = $service->getTargetDatesMap($offsets, Carbon::parse('2026-10-15'));
        $this->assertArrayHasKey('2026-10-15', $mapOct15);
        $this->assertEquals(0, $mapOct15['2026-10-15']);

        // On Oct 17: offset is 2
        $mapOct17 = $service->getTargetDatesMap($offsets, Carbon::parse('2026-10-17'));
        $this->assertArrayHasKey('2026-10-15', $mapOct17);
        $this->assertEquals(2, $mapOct17['2026-10-15']);
    }

    public function test_setting_validation_and_normalization()
    {
        $superAdmin = Admin::create([
            'name' => 'Super Admin',
            'email' => 'superadmin@moneyara.com',
            'role' => 'super_admin',
            'password' => bcrypt('password'),
        ]);
        $token = $this->createAdminToken($superAdmin);

        // Test invalid offset format
        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/admin/settings', [
                'settings' => [
                    'services_expired_alert_days' => '-3, abc, 0',
                ],
            ]);
        $response->assertStatus(422);

        // Test valid offset format with duplicates and random spacing
        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/admin/settings', [
                'settings' => [
                    'services_expired_alert_days' => ' 2, -3 , 0,  -3, 5 ',
                ],
            ]);
        $response->assertStatus(200);

        $saved = Setting::get('services_expired_alert_days');
        $this->assertEquals('-3, 0, 2, 5', $saved);
    }

    public function test_admin_permissions_on_settings()
    {
        $regularAdmin = Admin::create([
            'name' => 'Regular Admin',
            'email' => 'regularadmin_' . uniqid() . '@moneyara.com',
            'role' => 'admin',
            'permissions' => [],
            'password' => bcrypt('password'),
        ]);
        $token = $this->createAdminToken($regularAdmin);

        // Unauthorized admin should be rejected
        $response = $this->withHeader('Authorization', 'Bearer ' . $token)->getJson('/api/admin/settings');
        $response->assertStatus(403);

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)->postJson('/api/admin/settings', [
            'settings' => ['services_expired_alert_days' => '-1, 0, 1'],
        ]);
        $response->assertStatus(403);

        // Grant settings permission
        $regularAdmin->permissions = [
            'settings' => ['show' => true, 'edit' => true],
        ];
        $regularAdmin->save();

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)->getJson('/api/admin/settings');
        $response->assertStatus(200);

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)->postJson('/api/admin/settings', [
            'settings' => ['services_expired_alert_days' => '-2, 0, 2'],
        ]);
        $response->assertStatus(200);
    }

    public function test_alert_processing_idempotency()
    {
        Mail::fake();

        $user = User::create([
            'name' => 'Expiry Test User',
            'email' => 'expiry_test_' . uniqid() . '@example.com',
            'password' => bcrypt('secret123'),
            'status' => 'active',
        ]);

        $category = ServiceCategory::create([
            'name' => 'Options Trading',
            'slug' => 'options-trading-' . uniqid(),
            'status' => 'active',
        ]);

        $serviceModel = Service::create([
            'service_category_id' => $category->id,
            'name' => 'Nifty Pro Strategy',
            'slug' => 'nifty-pro-' . uniqid(),
            'status' => 'active',
        ]);

        Setting::set('services_expired_alert_days', '-3, 0, 2', 'logic');

        // Service expiring on 2026-10-15
        $userService = UserService::create([
            'user_id' => $user->id,
            'service_id' => $serviceModel->id,
            'service_name' => 'Nifty Pro Strategy',
            'start_date' => '2026-09-15',
            'end_date' => '2026-10-15',
            'status' => 'active',
        ]);

        $service = app(ServiceExpiryAlertService::class);

        // Run on 2026-10-12 (which matches offset -3 for expiry on 2026-10-15)
        $runDate = Carbon::parse('2026-10-12');
        $result = $service->processAlerts($runDate);

        $this->assertEquals(1, $result['total_matching_services']);
        $this->assertEquals(1, $result['total_clients_notified']);
        $this->assertEquals(0, $result['already_processed']);

        // Check log table
        $logCount = ServiceExpiryAlertLog::where('user_service_id', $userService->id)
            ->where('offset_day', -3)
            ->where('alert_date', '2026-10-12')
            ->count();
        $this->assertEquals(1, $logCount);

        // Re-running on same day must be idempotent (0 additional notifications)
        $rerun = $service->processAlerts($runDate);
        $this->assertEquals(0, $rerun['total_clients_notified']);
        $this->assertEquals(1, $rerun['already_processed']);
    }

    public function test_client_is_expired_logic()
    {
        $service = app(ServiceExpiryAlertService::class);

        $user = User::create([
            'name' => 'Expired Client',
            'email' => 'expired_client_' . uniqid() . '@example.com',
            'password' => bcrypt('secret123'),
            'status' => 'active',
        ]);

        $category = ServiceCategory::create([
            'name' => 'Equity Cash',
            'slug' => 'equity-cash-' . uniqid(),
            'status' => 'active',
        ]);

        $service1 = Service::create([
            'service_category_id' => $category->id,
            'name' => 'Active Options Advisory',
            'slug' => 'active-options-' . uniqid(),
            'status' => 'active',
        ]);

        $service2 = Service::create([
            'service_category_id' => $category->id,
            'name' => 'Expired Equity Research',
            'slug' => 'expired-equity-' . uniqid(),
            'status' => 'active',
        ]);

        // User with no services -> isExpired = false
        $statusNoServices = $service->getClientServiceStatus($user);
        $this->assertFalse($statusNoServices['isExpired']);
        $this->assertNull($statusNoServices['expiredAlert']);

        // User with 1 active service and 1 expired service -> isExpired = false, partial expiredAlert populated
        $activeSvc = UserService::create([
            'user_id' => $user->id,
            'service_id' => $service1->id,
            'service_name' => 'Active Options Advisory',
            'start_date' => today()->subDays(10),
            'end_date' => today()->addDays(20),
            'status' => 'active',
        ]);

        $expiredSvc = UserService::create([
            'user_id' => $user->id,
            'service_id' => $service2->id,
            'service_name' => 'Expired Equity Research',
            'start_date' => today()->subDays(40),
            'end_date' => today()->subDays(5),
            'status' => 'active',
        ]);

        $statusPartial = $service->getClientServiceStatus($user);
        $this->assertFalse($statusPartial['isExpired']);
        $this->assertNotNull($statusPartial['expiredAlert']);
        $this->assertCount(1, $statusPartial['expiredAlert']['expired_services']);

        // Now set active service to expired as well -> all services expired -> isExpired = true
        $activeSvc->update(['end_date' => today()->subDays(1)]);

        $statusAllExpired = $service->getClientServiceStatus($user);
        $this->assertTrue($statusAllExpired['isExpired']);
    }

    public function test_alert_engine_dispatches_email_and_firebase_notification()
    {
        Mail::fake();

        $user = User::create([
            'name' => 'FCM Test Client',
            'email' => 'fcm_client_' . uniqid() . '@example.com',
            'password' => bcrypt('secret123'),
            'status' => 'active',
        ]);

        $rawToken = 'mock_device_token_' . uniqid();
        DeviceNotificationToken::create([
            'user_id' => $user->id,
            'device_id' => 'device_' . uniqid(),
            'token' => $rawToken,
            'token_hash' => hash('sha256', $rawToken),
            'platform' => 'android',
        ]);

        $category = ServiceCategory::create([
            'name' => 'Index Advisory',
            'slug' => 'index-advisory-' . uniqid(),
            'status' => 'active',
        ]);

        $serviceModel = Service::create([
            'service_category_id' => $category->id,
            'name' => 'Bank Nifty Pro',
            'slug' => 'bank-nifty-' . uniqid(),
            'status' => 'active',
        ]);

        Setting::set('services_expired_alert_days', '0', 'logic');

        UserService::create([
            'user_id' => $user->id,
            'service_id' => $serviceModel->id,
            'service_name' => 'Bank Nifty Pro',
            'start_date' => '2026-10-01',
            'end_date' => '2026-10-25',
            'status' => 'active',
        ]);

        $mockFirebase = $this->createMock(\App\Services\FirebaseNotificationService::class);
        $mockFirebase->expects($this->once())
            ->method('sendToTokens')
            ->with(
                $this->isType('array'),
                $this->stringContains('Bank Nifty Pro'),
                $this->isType('string'),
                $this->isType('array')
            )
            ->willReturn(['success' => 1, 'failure' => 0]);

        $service = new ServiceExpiryAlertService($mockFirebase);
        $result = $service->processAlerts(Carbon::parse('2026-10-25'));

        $this->assertEquals(1, $result['total_clients_notified']);

        // Assert Email was dispatched
        Mail::assertSent(\App\Mail\ServiceExpiryAlertMail::class, function ($mail) use ($user) {
            return $mail->hasTo($user->email);
        });

        // Assert In-app notification was created
        $this->assertDatabaseHas('client_notifications', [
            'user_id' => $user->id,
            'type' => 'service_expiry',
        ]);
    }
}
