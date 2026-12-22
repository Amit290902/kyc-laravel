<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\User;
use App\Models\UserService;
use App\Services\ClientServiceExpiryService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class ServiceExpiryMessageRestrictionTest extends TestCase
{
    use RefreshDatabase;

    protected Admin $superAdmin;
    protected Service $serviceA;
    protected Service $serviceB;
    protected User $clientActiveA;
    protected User $clientExpiredA;
    protected User $clientBothServices;
    protected User $clientNoServices;

    protected function setUp(): void
    {
        parent::setUp();
        Queue::fake();

        $this->superAdmin = Admin::create([
            'name' => 'Super Admin',
            'email' => 'superadmin@example.com',
            'role' => 'super_admin',
            'status' => 'active',
            'password' => 'secret123',
        ]);

        $category = ServiceCategory::create([
            'name' => 'Equity Services',
            'slug' => 'equity-services',
            'status' => 'active',
        ]);

        $this->serviceA = Service::create([
            'category_id' => $category->id,
            'name' => 'Intraday Trading',
            'slug' => 'intraday-trading',
            'status' => 'active',
        ]);

        $this->serviceB = Service::create([
            'category_id' => $category->id,
            'name' => 'Stock Options',
            'slug' => 'stock-options',
            'status' => 'active',
        ]);

        // Client 1: Has active Service A
        $this->clientActiveA = User::factory()->create(['status' => 'active']);
        UserService::create([
            'user_id' => $this->clientActiveA->id,
            'service_id' => $this->serviceA->id,
            'service_name' => $this->serviceA->name,
            'start_date' => now()->subDays(10)->toDateString(),
            'end_date' => now()->addDays(20)->toDateString(),
            'status' => 'active',
        ]);

        // Client 2: Has expired Service A
        $this->clientExpiredA = User::factory()->create(['status' => 'active']);
        UserService::create([
            'user_id' => $this->clientExpiredA->id,
            'service_id' => $this->serviceA->id,
            'service_name' => $this->serviceA->name,
            'start_date' => now()->subDays(30)->toDateString(),
            'end_date' => now()->subDays(2)->toDateString(),
            'status' => 'expired',
        ]);

        // Client 3: Has Service A (active) AND Service B (expired)
        $this->clientBothServices = User::factory()->create(['status' => 'active']);
        UserService::create([
            'user_id' => $this->clientBothServices->id,
            'service_id' => $this->serviceA->id,
            'service_name' => $this->serviceA->name,
            'start_date' => now()->subDays(5)->toDateString(),
            'end_date' => now()->addDays(25)->toDateString(),
            'status' => 'active',
        ]);
        UserService::create([
            'user_id' => $this->clientBothServices->id,
            'service_id' => $this->serviceB->id,
            'service_name' => $this->serviceB->name,
            'start_date' => now()->subDays(40)->toDateString(),
            'end_date' => now()->subDays(5)->toDateString(),
            'status' => 'expired',
        ]);

        // Client 4: Has no assigned services
        $this->clientNoServices = User::factory()->create(['status' => 'active']);
    }

    public function test_task1_service_expiry_service_filters_out_expired_clients_and_deduplicates(): void
    {
        $service = app(ClientServiceExpiryService::class);

        // When querying for Service A: clientActiveA and clientBothServices are eligible. clientExpiredA is excluded!
        $eligibleA = $service->getActiveClientIdsForServices([$this->serviceA->id]);
        $this->assertContains($this->clientActiveA->id, $eligibleA);
        $this->assertContains($this->clientBothServices->id, $eligibleA);
        $this->assertNotContains($this->clientExpiredA->id, $eligibleA);
        $this->assertNotContains($this->clientNoServices->id, $eligibleA);

        // When querying for Service B: clientBothServices is expired for B, so eligible list for B is empty
        $eligibleB = $service->getActiveClientIdsForServices([$this->serviceB->id]);
        $this->assertNotContains($this->clientBothServices->id, $eligibleB);
        $this->assertEmpty($eligibleB);

        // When broadcasting to BOTH Service A and B: deduplication ensures unique client IDs
        $eligibleBoth = $service->getActiveClientIdsForServices([$this->serviceA->id, $this->serviceB->id]);
        $this->assertEquals(2, count($eligibleBoth));
        $this->assertEquals(count(array_unique($eligibleBoth)), count($eligibleBoth));
    }

    public function test_task1_admin_broadcast_delivers_only_to_clients_with_active_subscription(): void
    {
        $response = $this->actingAs($this->superAdmin, 'admin')
            ->postJson('/api/admin/messages', [
                'service_ids' => [$this->serviceA->id],
                'message' => 'Nifty 50 Buy Call: Target 25500, Stop Loss 25300.',
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'data' => [
                'recipient_count' => 2, // clientActiveA and clientBothServices
            ],
        ]);

        // clientExpiredA must NOT have received any message
        $this->assertDatabaseMissing('messages', [
            'recipient_user_id' => $this->clientExpiredA->id,
        ]);

        // clientActiveA and clientBothServices MUST have received the message
        $this->assertDatabaseHas('messages', [
            'recipient_user_id' => $this->clientActiveA->id,
        ]);
        $this->assertDatabaseHas('messages', [
            'recipient_user_id' => $this->clientBothServices->id,
        ]);
    }

    public function test_task2_client_expiry_status_payload_is_accurate_and_flutter_compatible(): void
    {
        $service = app(ClientServiceExpiryService::class);

        // Case 1: All active (clientActiveA)
        $statusActive = $service->getClientExpiryStatus($this->clientActiveA);
        $this->assertFalse($statusActive['isExpired']);
        $this->assertNull($statusActive['expiredAlert']);
        $this->assertTrue($statusActive['serviceAccess']['hasActiveServices']);
        $this->assertTrue($statusActive['serviceAccess']['canViewServiceMessages']);

        // Case 2: Partial expiry (clientBothServices - Service A active, Service B expired)
        $statusPartial = $service->getClientExpiryStatus($this->clientBothServices);
        $this->assertFalse($statusPartial['isExpired']);
        $this->assertNotNull($statusPartial['expiredAlert']);
        $this->assertStringContainsString('Stock Options', json_encode($statusPartial['expiredAlert']['services']));
        $this->assertTrue($statusPartial['serviceAccess']['hasActiveServices']);
        $this->assertEquals(1, $statusPartial['serviceAccess']['activeServicesCount']);
        $this->assertEquals(1, $statusPartial['serviceAccess']['expiredServicesCount']);
        $this->assertTrue($statusPartial['serviceAccess']['canViewServiceMessages']);

        // Case 3: All assigned services expired (clientExpiredA)
        $statusAllExpired = $service->getClientExpiryStatus($this->clientExpiredA);
        $this->assertTrue($statusAllExpired['isExpired']);
        $this->assertNotNull($statusAllExpired['expiredAlert']);
        $this->assertFalse($statusAllExpired['serviceAccess']['hasActiveServices']);
        $this->assertFalse($statusAllExpired['serviceAccess']['canViewServiceMessages']);
        $this->assertStringContainsString('Your services have expired', $statusAllExpired['expiredAlert']['message']);

        // Case 4: No services assigned (clientNoServices)
        $statusNoServices = $service->getClientExpiryStatus($this->clientNoServices);
        $this->assertFalse($statusNoServices['isExpired']);
        $this->assertNull($statusNoServices['expiredAlert']);
        $this->assertFalse($statusNoServices['serviceAccess']['hasActiveServices']);
        $this->assertTrue($statusNoServices['serviceAccess']['canViewServiceMessages']);
    }

    public function test_task2_client_messages_and_dashboard_endpoints_return_expiry_fields(): void
    {
        $response = $this->actingAs($this->clientBothServices, 'web')
            ->getJson('/api/client/messages');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'data' => [
                'cards',
                'messages',
                'isExpired',
                'expiredAlert',
                'serviceAccess' => [
                    'hasActiveServices',
                    'activeServicesCount',
                    'expiredServicesCount',
                    'canViewServiceMessages',
                ],
            ],
        ]);

        $dashboardResponse = $this->actingAs($this->clientBothServices, 'web')
            ->getJson('/api/client/dashboard');

        $dashboardResponse->assertStatus(200);
        $dashboardResponse->assertJsonStructure([
            'data' => [
                'user',
                'isExpired',
                'expiredAlert',
                'serviceAccess',
            ],
        ]);

        $serviceAccessResponse = $this->actingAs($this->clientBothServices, 'web')
            ->getJson('/api/client/service-access');

        $serviceAccessResponse->assertStatus(200);
        $serviceAccessResponse->assertJsonStructure([
            'data' => [
                'isExpired',
                'expiredAlert',
                'serviceAccess',
            ],
        ]);
    }

    public function test_task4_send_message_works_without_subject_and_auto_generates_subject(): void
    {
        // When sending to service without subject, auto-generates from service names
        $response = $this->actingAs($this->superAdmin, 'admin')
            ->postJson('/api/admin/messages', [
                'service_ids' => [$this->serviceA->id],
                'message' => 'Important intraday market update for equity traders.',
            ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('messages', [
            'subject' => 'Intraday Trading',
            'recipient_user_id' => $this->clientActiveA->id,
        ]);

        // When sending directly without service or subject, auto-generates from message snippet
        $messageBody = 'Holiday notice: Equity and Commodity markets will remain closed tomorrow.';
        $responseGeneral = $this->actingAs($this->superAdmin, 'admin')
            ->postJson('/api/admin/messages', [
                'audience' => 'selected',
                'user_ids' => [$this->clientActiveA->id],
                'message' => $messageBody,
            ]);

        $responseGeneral->assertStatus(200);
        $this->assertDatabaseHas('messages', [
            'subject' => \Illuminate\Support\Str::limit($messageBody, 60, '...'),
            'recipient_user_id' => $this->clientActiveA->id,
        ]);
    }
}
