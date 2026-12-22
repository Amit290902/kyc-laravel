<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\AdminNotification;
use App\Models\KycProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminNotificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    private function authenticateAdmin(): Admin
    {
        $admin = Admin::create([
            'name' => 'Test Admin',
            'email' => 'admin@trade.test',
            'role' => 'super_admin',
            'password' => bcrypt('Secret123!'),
            'is_active' => true,
        ]);

        $this->actingAs($admin, 'admin');

        return $admin;
    }

    public function test_guest_cannot_access_notifications(): void
    {
        $response = $this->getJson('/api/admin/notifications');
        $response->assertStatus(401);
    }

    public function test_website_kyc_submission_generates_admin_notification(): void
    {
        $response = $this->postJson('/api/website/kyc', [
            'name' => 'Aditya Verma',
            'email' => 'aditya@example.com',
            'phone' => '9876543210',
            'pan_number' => 'ABCDE1234F',
            'aadhaar_number' => '123456789012',
            'dob' => '1995-05-15',
            'gender' => 'Male',
            'address' => '123 Marine Drive',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pincode' => '400001',
            'panDoc' => UploadedFile::fake()->create('pan.pdf', 500, 'application/pdf'),
        ]);

        $response->assertStatus(201);

        $this->assertDatabaseHas('admin_notifications', [
            'type' => 'kyc_submission',
            'title' => 'New KYC Submitted',
            'is_read' => false,
        ]);

        $notification = AdminNotification::first();
        $this->assertNotNull($notification);
        $this->assertNotNull($notification->kyc_profile_id);
        $this->assertEquals('aditya@example.com', $notification->data['email']);
        $this->assertEquals('Aditya Verma', $notification->data['client_name']);
        $this->assertEquals("kyc/show/{$notification->kyc_profile_id}", $notification->link);
    }

    public function test_multiple_kyc_submissions_generate_multiple_notifications(): void
    {
        // 10 clients submit KYC
        for ($i = 1; $i <= 10; $i++) {
            $this->postJson('/api/website/kyc', [
                'name' => "Client {$i}",
                'email' => "client{$i}@example.com",
                'phone' => "987654321{$i}",
                'pan_number' => "ABCDE123{$i}F",
                'aadhaar_number' => "12345678901{$i}",
                'dob' => '1995-05-15',
                'gender' => 'Male',
                'address' => "Address {$i}",
                'city' => 'Mumbai',
                'state' => 'Maharashtra',
                'pincode' => '400001',
            ])->assertStatus(201);
        }

        $this->assertEquals(10, AdminNotification::count());
        $this->assertEquals(10, AdminNotification::unread()->count());

        $this->authenticateAdmin();

        $response = $this->getJson('/api/admin/notifications');
        $response->assertStatus(200);
        $response->assertJsonPath('data.unread_count', 10);
        $this->assertCount(10, $response->json('data.notifications'));
    }

    public function test_admin_can_mark_notification_as_read(): void
    {
        $admin = $this->authenticateAdmin();

        $user = User::factory()->create(['name' => 'Rohan Sharma']);
        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'pan_number' => 'ABCDE9999Z',
            'verification_status' => 'pending',
        ]);

        $notification = AdminNotification::create([
            'type' => 'kyc_submission',
            'title' => 'New KYC Submitted',
            'message' => 'Rohan Sharma submitted KYC documents.',
            'kyc_profile_id' => $kyc->id,
            'user_id' => $user->id,
            'link' => "kyc/show/{$kyc->id}",
            'is_read' => false,
        ]);

        $this->assertEquals(1, AdminNotification::unread()->count());

        $response = $this->postJson("/api/admin/notifications/{$notification->id}/read");
        $response->assertStatus(200);
        $response->assertJsonPath('data.unread_count', 0);
        $response->assertJsonPath('data.notification.is_read', true);

        $this->assertDatabaseHas('admin_notifications', [
            'id' => $notification->id,
            'is_read' => true,
        ]);
    }

    public function test_admin_can_mark_all_notifications_as_read(): void
    {
        $this->authenticateAdmin();

        $user = User::factory()->create();
        for ($i = 0; $i < 5; $i++) {
            AdminNotification::create([
                'type' => 'kyc_submission',
                'title' => "New KYC {$i}",
                'user_id' => $user->id,
                'is_read' => false,
            ]);
        }

        $this->assertEquals(5, AdminNotification::unread()->count());

        $response = $this->postJson('/api/admin/notifications/mark-all-read');
        $response->assertStatus(200);
        $response->assertJsonPath('data.unread_count', 0);

        $this->assertEquals(0, AdminNotification::unread()->count());
    }

    public function test_admin_can_delete_and_clear_notifications(): void
    {
        $this->authenticateAdmin();

        $user = User::factory()->create();
        $notif1 = AdminNotification::create([
            'type' => 'kyc_submission',
            'title' => 'Notif 1',
            'user_id' => $user->id,
            'is_read' => true,
        ]);
        $notif2 = AdminNotification::create([
            'type' => 'kyc_submission',
            'title' => 'Notif 2',
            'user_id' => $user->id,
            'is_read' => false,
        ]);

        // Delete single
        $this->deleteJson("/api/admin/notifications/{$notif2->id}")->assertStatus(200);
        $this->assertDatabaseMissing('admin_notifications', ['id' => $notif2->id]);

        // Clear read
        $this->deleteJson('/api/admin/notifications/clear-all')->assertStatus(200);
        $this->assertDatabaseMissing('admin_notifications', ['id' => $notif1->id]);
        $this->assertEquals(0, AdminNotification::count());
    }
}
