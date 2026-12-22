<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Message;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Tests\TestCase;

class CrmGetMessagesApiTest extends TestCase
{
    use RefreshDatabase;

    private function createAdmin(): Admin
    {
        return Admin::create([
            'name' => 'Trading Desk Admin',
            'email' => 'desk@example.com',
            'password' => Hash::make('Secret123!'),
            'role' => 'admin',
            'remember_token' => Str::random(64),
        ]);
    }

    private function createUser(string $email = 'client@example.com', ?string $sos = null): User
    {
        return User::create([
            'name' => 'John Doe',
            'email' => $email,
            'password' => Hash::make('ClientPass123!'),
            'phone' => '+91 9876543210',
            'status' => 'active',
            'sos' => $sos,
        ]);
    }

    public function test_user_creation_auto_generates_unique_sos(): void
    {
        $user = $this->createUser();

        $this->assertNotNull($user->sos);
        $this->assertStringStartsWith('SOS_', $user->sos);
        $this->assertGreaterThanOrEqual(16, strlen($user->sos));
    }

    public function test_get_messages_without_sos_returns_401(): void
    {
        $response = $this->getJson('/api/v1/get-messages');

        $response->assertStatus(401)
            ->assertJsonPath('success', false)
            ->assertJsonStructure(['message']);
    }

    public function test_get_messages_with_invalid_sos_returns_401(): void
    {
        $response = $this->getJson('/api/v1/get-messages?sos=SOS_NON_EXISTENT_KEY');

        $response->assertStatus(401)
            ->assertJsonPath('success', false)
            ->assertJsonPath('message', 'Invalid SOS authentication key. No client record found matching the provided SOS.');
    }

    public function test_crm_can_fetch_messages_using_valid_sos_via_query_param(): void
    {
        $admin = $this->createAdmin();
        $user = $this->createUser('crmclient@example.com');

        // Create broadcast messages for this user
        Message::create([
            'group_id' => (string) Str::uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $user->id,
            'subject' => 'Nifty 25000 CE Call',
            'message' => 'Buy above 145, SL 120, TGT 180',
            'status' => 'delivered',
            'sent_at' => now()->subHour(),
        ]);

        Message::create([
            'group_id' => (string) Str::uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $user->id,
            'subject' => 'BankNifty Special Alert',
            'message' => 'Buy BankNifty 52000 PE',
            'status' => 'delivered',
            'sent_at' => now()->subMinutes(10),
            'read_at' => now()->subMinutes(5),
        ]);

        $response = $this->getJson("/api/v1/get-messages?sos={$user->sos}");

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.client.id', $user->id)
            ->assertJsonPath('data.client.email', 'crmclient@example.com')
            ->assertJsonPath('data.client.sos', $user->sos)
            ->assertJsonPath('data.metrics.total', 2)
            ->assertJsonPath('data.metrics.unread', 1)
            ->assertJsonPath('data.metrics.read', 1)
            ->assertJsonCount(2, 'data.messages');

        $this->assertEquals('BankNifty Special Alert', $response->json('data.messages.0.subject'));
        $this->assertTrue($response->json('data.messages.0.is_read'));
        $this->assertEquals('Nifty 25000 CE Call', $response->json('data.messages.1.subject'));
        $this->assertFalse($response->json('data.messages.1.is_read'));
    }

    public function test_crm_can_fetch_messages_via_post_body(): void
    {
        $admin = $this->createAdmin();
        $user = $this->createUser();

        Message::create([
            'group_id' => (string) Str::uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $user->id,
            'subject' => 'Post Body Test Alert',
            'message' => 'Trading alert details',
            'status' => 'delivered',
            'sent_at' => now(),
        ]);

        $response = $this->postJson('/api/v1/get-messages', [
            'sos' => $user->sos,
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.client.sos', $user->sos)
            ->assertJsonCount(1, 'data.messages');
    }

    public function test_crm_can_fetch_messages_via_x_sos_header(): void
    {
        $admin = $this->createAdmin();
        $user = $this->createUser();

        Message::create([
            'group_id' => (string) Str::uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $user->id,
            'subject' => 'Header Test Alert',
            'message' => 'Trading alert details',
            'status' => 'delivered',
            'sent_at' => now(),
        ]);

        $response = $this->withHeader('X-SOS', $user->sos)
            ->getJson('/api/v1/get-messages');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.client.id', $user->id);
    }

    public function test_crm_can_fetch_messages_via_bearer_token(): void
    {
        $admin = $this->createAdmin();
        $user = $this->createUser();

        Message::create([
            'group_id' => (string) Str::uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $user->id,
            'subject' => 'Bearer Token Alert',
            'message' => 'Trading alert details',
            'status' => 'delivered',
            'sent_at' => now(),
        ]);

        $response = $this->withHeader('Authorization', 'Bearer ' . $user->sos)
            ->getJson('/api/v1/get-messages');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.client.id', $user->id);
    }

    public function test_root_alias_api_get_messages_works(): void
    {
        $user = $this->createUser();

        $response = $this->getJson("/api/get-messages?sos={$user->sos}");

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.client.sos', $user->sos);
    }

    public function test_crm_can_filter_and_auto_mark_messages_read(): void
    {
        $admin = $this->createAdmin();
        $user = $this->createUser();

        Message::create([
            'group_id' => (string) Str::uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $user->id,
            'subject' => 'Gold Commodity Alert',
            'message' => 'Buy Gold Mini',
            'status' => 'delivered',
            'sent_at' => now()->subMinutes(20),
        ]);

        Message::create([
            'group_id' => (string) Str::uuid(),
            'sender_admin_id' => $admin->id,
            'recipient_user_id' => $user->id,
            'subject' => 'Silver Commodity Alert',
            'message' => 'Buy Silver',
            'status' => 'delivered',
            'sent_at' => now()->subMinutes(10),
        ]);

        // Filter search for Gold
        $searchResponse = $this->getJson("/api/v1/get-messages?sos={$user->sos}&search=Gold");
        $searchResponse->assertOk()
            ->assertJsonCount(1, 'data.messages')
            ->assertJsonPath('data.messages.0.subject', 'Gold Commodity Alert');

        // Fetch with mark_read=1
        $markResponse = $this->getJson("/api/v1/get-messages?sos={$user->sos}&mark_read=1");
        $markResponse->assertOk();

        // Verify unread count is now 0 in database
        $this->assertEquals(0, Message::where('recipient_user_id', $user->id)->whereNull('read_at')->count());
    }
}
