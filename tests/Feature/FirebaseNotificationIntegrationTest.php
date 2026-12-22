<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\ClientNotification;
use App\Jobs\SendFirebaseMessage;
use App\Models\DeviceNotificationToken;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class FirebaseNotificationIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_device_notification_token_can_be_registered_and_unregistered(): void
    {
        $user = User::factory()->create(['status' => 'active']);

        // 1. Register device token with auth
        $response = $this->actingAs($user, 'web')->putJson('/api/client/device-notification-token', [
            'token' => 'fcm_dummy_token_xyz_123',
            'platform' => 'android',
            'device_id' => 'device_hw_abc_999',
        ]);

        $response->assertOk();
        $this->assertDatabaseHas('device_notification_tokens', [
            'user_id' => $user->id,
            'token' => 'fcm_dummy_token_xyz_123',
            'platform' => 'android',
            'device_id' => 'device_hw_abc_999',
        ]);

        // 2. Unregister device token
        $unregResponse = $this->actingAs($user, 'web')->deleteJson('/api/client/device-notification-token', [
            'token' => 'fcm_dummy_token_xyz_123',
        ]);

        $unregResponse->assertOk();
        $this->assertDatabaseMissing('device_notification_tokens', [
            'token' => 'fcm_dummy_token_xyz_123',
        ]);
    }

    public function test_device_token_endpoint_requires_authentication(): void
    {
        $this->putJson('/api/client/device-notification-token', [
            'token' => 'must_not_be_saved',
            'platform' => 'android',
            'device_id' => 'anonymous-device',
        ])->assertUnauthorized();

        $this->assertDatabaseMissing('device_notification_tokens', ['token' => 'must_not_be_saved']);
    }

    public function test_legacy_authenticated_token_alias_remains_compatible(): void
    {
        $user = User::factory()->create(['status' => 'active']);

        $this->actingAs($user, 'web')->postJson('/api/client/device-token', [
            'device_token' => 'legacy_installed_app_token',
            'platform_name' => 'android',
        ])->assertOk();

        $this->assertDatabaseHas('device_notification_tokens', [
            'user_id' => $user->id,
            'token' => 'legacy_installed_app_token',
            'platform' => 'android',
        ]);
    }

    public function test_logout_removes_only_the_current_device_token(): void
    {
        $user = User::factory()->create(['status' => 'active']);
        foreach (['phone-a', 'phone-b'] as $deviceId) {
            DeviceNotificationToken::create([
                'user_id' => $user->id,
                'platform' => 'android',
                'device_id' => $deviceId,
                'token' => 'token-'.$deviceId,
                'token_hash' => hash('sha256', 'token-'.$deviceId),
                'last_seen_at' => now(),
            ]);
        }

        $this->actingAs($user, 'web')->postJson('/api/client/logout', [
            'platform' => 'android',
            'device_id' => 'phone-a',
        ])->assertOk();

        $this->assertDatabaseMissing('device_notification_tokens', ['device_id' => 'phone-a']);
        $this->assertDatabaseHas('device_notification_tokens', ['device_id' => 'phone-b']);
    }

    public function test_admin_broadcast_message_creates_fcm_dispatch_and_reaches_client_portal(): void
    {
        Queue::fake();

        $regularAdmin = Admin::create([
            'name' => 'Message Admin',
            'email' => 'regular-admin@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);

        $client1 = User::factory()->create(['status' => 'active']);
        $client2 = User::factory()->create(['status' => 'active']);

        // Register device tokens for client1
        DeviceNotificationToken::create([
            'user_id' => $client1->id,
            'token' => 'token_client1_phone',
            'token_hash' => hash('sha256', 'token_client1_phone'),
            'platform' => 'android',
            'device_id' => 'pixel_phone_01',
            'last_seen_at' => now(),
        ]);

        // Regular admin dispatches message to all clients
        $response = $this->actingAs($regularAdmin, 'admin')->postJson('/api/admin/messages', [
            'audience' => 'all',
            'subject' => 'Urgent Market Advisory Update',
            'message' => 'Nifty reached all-time high. Review your risk management parameters.',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.recipient_count', 2)
            ->assertJsonPath('data.firebase.queued', true)
            ->assertJsonStructure(['data' => ['group_id', 'recipient_count', 'firebase']]);

        Queue::assertPushed(SendFirebaseMessage::class, fn (SendFirebaseMessage $job) =>
            in_array($client1->id, $job->userIds, true) && in_array($client2->id, $job->userIds, true)
        );

        // Verify message created for both clients
        $this->assertDatabaseHas('messages', [
            'recipient_user_id' => $client1->id,
            'subject' => 'Urgent Market Advisory Update',
        ]);
        $this->assertDatabaseHas('messages', [
            'recipient_user_id' => $client2->id,
            'subject' => 'Urgent Market Advisory Update',
        ]);

        // Verify client in-app notification is NOT generated in client_notifications table
        $this->assertDatabaseMissing('client_notifications', [
            'user_id' => $client1->id,
            'title' => 'Urgent Market Advisory Update',
        ]);

        // Verify Client Portal can read this message in web panel
        $clientWebResponse = $this->actingAs($client1, 'web')->getJson('/api/client/messages');
        $clientWebResponse->assertOk()
            ->assertJsonPath('data.cards.0.value', 1);

        $clientNotificationsResponse = $this->actingAs($client1, 'web')->getJson('/api/client/notifications');
        $clientNotificationsResponse->assertOk()
            ->assertJsonPath('data.unread_count', 0);
    }
}
