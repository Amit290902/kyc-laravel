<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\ContactInquiry;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminContactInquiryTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): Admin
    {
        return Admin::create([
            'name' => 'Test Admin',
            'email' => 'admin@example.test',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);
    }

    public function test_guests_cannot_manage_contact_inquiries(): void
    {
        $this->getJson('/api/admin/contact-inquiries')->assertUnauthorized();
        $this->getJson('/api/admin/contact-inquiries/fake-uuid')->assertUnauthorized();
        $this->putJson('/api/admin/contact-inquiries/fake-uuid', [])->assertUnauthorized();
        $this->deleteJson('/api/admin/contact-inquiries/fake-uuid')->assertUnauthorized();
    }

    public function test_inquiry_listing_search_and_filters(): void
    {
        $this->actingAs($this->admin(), 'admin');

        ContactInquiry::create([
            'name' => 'Vijay Mallya',
            'email' => 'vijay@example.com',
            'phone' => '+91 9876543210',
            'subject' => 'HNI Advisory',
            'message' => 'Interested in bespoke advisory.',
            'status' => 'new',
        ]);

        ContactInquiry::create([
            'name' => 'Ananya Roy',
            'email' => 'ananya@example.com',
            'phone' => '+91 9123456780',
            'subject' => 'Index Option Query',
            'message' => 'What is the minimum capital required?',
            'status' => 'contacted',
        ]);

        // 1. List all
        $response = $this->getJson('/api/admin/contact-inquiries')
            ->assertOk()
            ->assertJsonPath('stats.total', 2)
            ->assertJsonPath('stats.new', 1)
            ->assertJsonPath('stats.contacted', 1);

        $this->assertCount(2, $response->json('data'));

        // 2. Search filter
        $searchResponse = $this->getJson('/api/admin/contact-inquiries?search=Ananya')
            ->assertOk();
        $this->assertCount(1, $searchResponse->json('data'));
        $this->assertEquals('Ananya Roy', $searchResponse->json('data.0.name'));

        // 3. Status filter
        $statusResponse = $this->getJson('/api/admin/contact-inquiries?status=new')
            ->assertOk();
        $this->assertCount(1, $statusResponse->json('data'));
        $this->assertEquals('Vijay Mallya', $statusResponse->json('data.0.name'));
    }

    public function test_inquiry_show_and_update(): void
    {
        $this->actingAs($this->admin(), 'admin');

        $inquiry = ContactInquiry::create([
            'name' => 'Rohit Sharma',
            'email' => 'rohit@example.com',
            'phone' => '+91 9988776655',
            'subject' => 'Trial Inquiry',
            'message' => 'Please provide trial access.',
            'status' => 'new',
        ]);

        // Show
        $this->getJson("/api/admin/contact-inquiries/{$inquiry->uuid}")
            ->assertOk()
            ->assertJsonPath('data.name', 'Rohit Sharma')
            ->assertJsonPath('data.status', 'new');

        // Update
        $this->putJson("/api/admin/contact-inquiries/{$inquiry->uuid}", [
            'status' => 'resolved',
            'admin_notes' => 'Spoke with client on WhatsApp, scheduled onboarding call.',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'resolved')
            ->assertJsonPath('data.admin_notes', 'Spoke with client on WhatsApp, scheduled onboarding call.');

        $this->assertDatabaseHas('contact_inquiries', [
            'id' => $inquiry->id,
            'status' => 'resolved',
            'admin_notes' => 'Spoke with client on WhatsApp, scheduled onboarding call.',
        ]);
    }

    public function test_inquiry_deletion(): void
    {
        $this->actingAs($this->admin(), 'admin');

        $inquiry = ContactInquiry::create([
            'name' => 'Spam Bot',
            'email' => 'spam@bot.com',
            'phone' => '+91 0000000000',
            'subject' => 'Crypto Spam',
            'message' => 'Click here for free bitcoin.',
            'status' => 'spam',
        ]);

        $this->deleteJson("/api/admin/contact-inquiries/{$inquiry->uuid}")
            ->assertOk();

        $this->assertDatabaseMissing('contact_inquiries', ['id' => $inquiry->id]);
    }
}
