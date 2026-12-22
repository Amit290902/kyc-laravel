<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\ClientNotification;
use App\Models\Message;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class AdminMessagingPanelTest extends TestCase
{
    use RefreshDatabase;

    public function test_message_times_are_saved_in_india_timezone(): void
    {
        Queue::fake();
        $fixedNow = CarbonImmutable::parse('2026-10-16 19:31:46', 'Asia/Kolkata');
        CarbonImmutable::setTestNow($fixedNow);

        try {
            $admin = Admin::create([
                'name' => 'Timezone Admin',
                'email' => 'timezone-admin@example.com',
                'role' => 'admin',
                'password' => 'password123',
            ]);
            $user = User::factory()->create(['status' => 'active']);

            $this->actingAs($admin, 'admin')->postJson('/api/admin/messages', [
                'audience' => 'selected',
                'user_ids' => [$user->id],
                'subject' => 'Timezone check',
                'message' => 'This message must use Indian Standard Time.',
            ])->assertOk();

            $row = DB::table('messages')->where('subject', 'Timezone check')->first();
            $this->assertSame('2026-10-16 19:31:46', $row->sent_at);
            $this->assertSame('2026-10-16 19:31:46', $row->created_at);
            $this->assertSame('Asia/Kolkata', config('app.timezone'));
        } finally {
            CarbonImmutable::setTestNow();
        }
    }

    public function test_regular_admin_can_send_a_message_to_selected_active_clients(): void
    {
        $admin = Admin::create([
            'name' => 'Message Admin',
            'email' => 'message-admin@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);
        $activeUser = User::factory()->create(['status' => 'active']);
        $inactiveUser = User::factory()->create(['status' => 'inactive']);

        $response = $this->actingAs($admin, 'admin')->postJson('/api/admin/messages', [
            'audience' => 'selected',
            'user_ids' => [$activeUser->id, $inactiveUser->id],
            'subject' => 'Market update',
            'message' => 'The research desk has published a new update.',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.recipient_count', 1)
            ->assertJsonStructure(['data' => ['group_id', 'recipient_count']]);
        $this->assertDatabaseHas('messages', [
            'group_id' => $response->json('data.group_id'),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $activeUser->id,
            'subject' => 'Market update',
        ]);
        $this->assertDatabaseMissing('messages', ['recipient_user_id' => $inactiveUser->id]);
        $this->assertDatabaseMissing('client_notifications', [
            'user_id' => $activeUser->id,
            'type' => 'message',
        ]);
        $this->assertTrue(Schema::hasColumn('messages', 'group_id'));
        $this->assertFalse(Schema::hasColumn('messages', 'category'));
        $this->assertFalse(Schema::hasColumn('messages', 'priority'));
    }

    public function test_regular_admin_cannot_access_super_admin_management_apis(): void
    {
        $admin = Admin::create([
            'name' => 'Limited Admin',
            'email' => 'limited@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);

        $this->actingAs($admin, 'admin')->getJson('/api/admin/users')->assertForbidden();
        $this->actingAs($admin, 'admin')->getJson('/api/admin/admin-accounts')->assertForbidden();
    }

    public function test_regular_admin_panel_uses_its_own_secret_route(): void
    {
        $adminSecret = config('admin.panel_route_code');

        $this->get('/'.$adminSecret)->assertOk();
        $this->get('/'.$adminSecret.'/send-messages')->assertOk();
        $this->get('/admin-panel')->assertNotFound();
        $this->get('/admin-panel/login')->assertNotFound();
        $this->get('/UnknownAbc')->assertNotFound();
    }

    public function test_super_admin_can_manage_regular_admins_but_cannot_send_messages(): void
    {
        $superAdmin = Admin::create([
            'name' => 'Super Admin',
            'email' => 'super@example.com',
            'role' => 'super_admin',
            'password' => 'password123',
        ]);

        $create = $this->actingAs($superAdmin, 'admin')->postJson('/api/admin/admin-accounts', [
            'name' => 'New Admin',
            'email' => 'new-admin@example.com',
            'password' => 'StrongPassword123',
        ]);

        $create->assertOk()->assertJsonPath('data.role', 'admin');
        $created = Admin::where('email', 'new-admin@example.com')->firstOrFail();
        $this->assertTrue(Hash::check('StrongPassword123', $created->password));

        $this->actingAs($superAdmin, 'admin')->postJson('/api/admin/messages', [
            'audience' => 'all',
            'subject' => 'Not allowed',
            'message' => 'Super Admin does not use the limited message endpoint.',
        ])->assertForbidden();
    }

    public function test_client_sees_only_their_messages_and_can_mark_them_read(): void
    {
        $admin = Admin::create([
            'name' => 'Research Desk',
            'email' => 'desk@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);
        $user = User::factory()->create(['status' => 'active']);
        $otherUser = User::factory()->create(['status' => 'active']);

        $message = Message::create([
            'group_id' => fake()->uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $user->id,
            'subject' => 'Your message',
            'message' => 'Visible only to the intended client.',
            'status' => 'sent',
            'sent_at' => now(),
        ]);
        Message::create([
            'group_id' => fake()->uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $otherUser->id,
            'subject' => 'Other message',
            'message' => 'This must remain private.',
            'status' => 'sent',
            'sent_at' => now(),
        ]);

        $this->actingAs($user)->getJson('/api/client/messages')
            ->assertOk()
            ->assertJsonCount(1, 'data.messages')
            ->assertJsonPath('data.messages.0.subject', 'Your message');

        $this->actingAs($user)->postJson("/api/client/messages/{$message->id}/read")->assertOk();
        $this->assertNotNull($message->fresh()->read_at);
    }

    public function test_admin_message_history_shows_one_row_per_group(): void
    {
        $admin = Admin::create([
            'name' => 'Group Admin',
            'email' => 'group-admin@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);
        $users = User::factory()->count(3)->create(['status' => 'active']);

        $send = $this->actingAs($admin, 'admin')->postJson('/api/admin/messages', [
            'audience' => 'selected',
            'user_ids' => $users->pluck('id')->all(),
            'subject' => 'One grouped broadcast',
            'message' => 'This should appear once in Admin message history.',
        ])->assertOk();

        $groupId = $send->json('data.group_id');
        Message::where('group_id', $groupId)->where('recipient_user_id', $users->first()->id)->update(['read_at' => now()]);

        $this->actingAs($admin, 'admin')->getJson('/api/admin/messages')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.group_id', $groupId)
            ->assertJsonPath('data.0.recipient_count', 3)
            ->assertJsonPath('data.0.read_count', 1)
            ->assertJsonPath('data.0.unread_count', 2);
    }

    public function test_global_api_v1_endpoints_work_with_bearer_token(): void
    {
        $admin = Admin::create([
            'name' => 'API Admin',
            'email' => 'api-admin@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);
        $key = $admin->getApiKey();
        User::factory()->create(['status' => 'active']);

        // Test GET /api/v1/company-details
        $this->withHeader('Authorization', 'Bearer ' . $key)
            ->getJson('/api/v1/company-details')
            ->assertOk()
            ->assertJsonPath('data.company_details.company_name', 'Moneyara Research')
            ->assertJsonPath('data.company_details.admin_name', 'API Admin');

        // Test POST /api/v1/send-message
        $this->withHeader('Authorization', 'Bearer ' . $key)
            ->postJson('/api/v1/send-message', [
                'subject' => 'Global API Broadcast',
                'message' => 'Dispatched via global REST API endpoint.',
                'audience' => 'all',
            ])
            ->assertOk()
            ->assertJsonPath('data.recipient_count', 1);

        // Test GET /api/v1/messages
        $this->withHeader('Authorization', 'Bearer ' . $key)
            ->getJson('/api/v1/messages')
            ->assertOk()
            ->assertJsonPath('total', 1);
    }

    public function test_broadcast_messages_never_appear_in_bell_icon_notifications_and_remain_in_messages_module(): void
    {
        $admin = Admin::create([
            'name' => 'Broadcast Desk',
            'email' => 'broadcast-desk@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);
        $user = User::factory()->create(['status' => 'active']);

        // 1. Admin sends a broadcast message
        $sendResponse = $this->actingAs($admin, 'admin')->postJson('/api/admin/messages', [
            'audience' => 'selected',
            'user_ids' => [$user->id],
            'subject' => 'Urgent Signal: BUY NIFTY',
            'message' => 'Nifty 50 call options buy signal at 24500.',
        ]);
        $sendResponse->assertOk();

        // 2. Client Bell Icon Notifications endpoint must be empty (0 unread notifications)
        $notifResponse = $this->actingAs($user, 'web')->getJson('/api/client/notifications');
        $notifResponse->assertOk()
            ->assertJsonPath('data.unread_count', 0)
            ->assertJsonCount(0, 'data.notifications');

        // 3. Client Messages endpoint contains the message
        $messagesResponse = $this->actingAs($user, 'web')->getJson('/api/client/messages');
        $messagesResponse->assertOk()
            ->assertJsonCount(1, 'data.messages')
            ->assertJsonPath('data.messages.0.subject', 'Urgent Signal: BUY NIFTY');

        // 4. Add a KYC notification for the user to confirm only KYC/compliance appears in bell icon
        ClientNotification::create([
            'user_id' => $user->id,
            'type' => 'kyc_approved',
            'title' => 'KYC Verified Successfully',
            'message' => 'Your trading identity has been verified.',
            'link' => '/client/kyc',
            'is_read' => false,
        ]);

        $afterKycNotif = $this->actingAs($user, 'web')->getJson('/api/client/notifications');
        $afterKycNotif->assertOk()
            ->assertJsonPath('data.unread_count', 1)
            ->assertJsonCount(1, 'data.notifications')
            ->assertJsonPath('data.notifications.0.type', 'kyc_approved')
            ->assertJsonPath('data.notifications.0.target', 'kyc');

        // 5. Even if a rogue/legacy notification with type 'message' or 'broadcast' exists, it is excluded
        ClientNotification::create([
            'user_id' => $user->id,
            'type' => 'message',
            'title' => 'Old Rogue Message Notification',
            'message' => 'This should be hidden from bell icon.',
            'is_read' => false,
        ]);

        $filteredNotif = $this->actingAs($user, 'web')->getJson('/api/client/notifications');
        $filteredNotif->assertOk()
            ->assertJsonPath('data.unread_count', 1)
            ->assertJsonCount(1, 'data.notifications')
            ->assertJsonPath('data.notifications.0.type', 'kyc_approved');
    }

    public function test_broadcast_message_succeeds_even_if_push_notifications_fail(): void
    {
        $admin = Admin::create([
            'name' => 'Broadcast Admin',
            'email' => 'broadcast-admin@example.com',
            'role' => 'admin',
            'password' => 'password123',
        ]);
        $user = User::factory()->create(['status' => 'active']);

        // Mock FirebaseNotificationService to throw an exception
        $mock = $this->createMock(\App\Services\FirebaseNotificationService::class);
        $mock->method('sendToUsers')->willThrowException(new \RuntimeException('Connection to FCM timed out'));
        $this->app->instance(\App\Services\FirebaseNotificationService::class, $mock);

        $response = $this->actingAs($admin, 'admin')->postJson('/api/admin/messages', [
            'audience' => 'all',
            'subject' => 'System Maintenance Alert',
            'message' => 'Trading systems will undergo maintenance at midnight.',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.recipient_count', 1);

        $this->assertDatabaseHas('messages', [
            'recipient_user_id' => $user->id,
            'subject' => 'System Maintenance Alert',
        ]);
    }
}
