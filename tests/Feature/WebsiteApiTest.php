<?php

namespace Tests\Feature;

use App\Models\ContentType;
use App\Models\User;
use Database\Seeders\ContentAndPricingSeeder;
use Database\Seeders\SiteDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class WebsiteApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SiteDataSeeder::class);
        $this->seed(ContentAndPricingSeeder::class);
    }

    public function test_get_home_content_endpoint(): void
    {
        $response = $this->getJson('/api/website/content/home');
        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'page' => 'home',
        ]);

        $data = $response->json();
        $this->assertArrayHasKey('hero_title', $data['sections']);
        $this->assertStringContainsString('Making Markets', $data['sections']['hero_title']);
        $this->assertArrayHasKey('hero_eyebrow', $data['sections']);
        $this->assertArrayHasKey('stats_years', $data['sections']);
    }

    public function test_get_services_endpoint(): void
    {
        $response = $this->getJson('/api/website/services');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'success',
            'data' => [
                '*' => [
                    'id',
                    'name',
                    'slug',
                    'category',
                    'pricings',
                ],
            ],
        ]);
    }

    public function test_get_pricing_matrix_endpoint(): void
    {
        $response = $this->getJson('/api/website/pricing');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'success',
            'data' => [
                'trader' => [
                    'type_name',
                    'services',
                ],
                'investor' => [
                    'type_name',
                    'services',
                ],
            ],
        ]);
    }

    public function test_get_settings_endpoint(): void
    {
        $response = $this->getJson('/api/website/settings');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'success',
            'settings',
        ]);
    }

    public function test_submit_contact_inquiry(): void
    {
        $payload = [
            'name' => 'Rahul Sharma',
            'email' => 'rahul@example.com',
            'phone' => '+91 9999988888',
            'subject' => 'Service Pricing Inquiry',
            'message' => 'Please provide more details on Delite Stock Option.',
        ];

        $response = $this->postJson('/api/website/contact', $payload);
        $response->assertStatus(201);
        $this->assertDatabaseHas('contact_inquiries', [
            'email' => 'rahul@example.com',
        ]);
    }

    public function test_submit_kyc_flow_creates_user_and_profile(): void
    {
        Storage::fake('local');

        $payload = [
            'fullName' => 'Amit Kumar',
            'email' => 'amit.kyc@example.com',
            'phone' => '+91 9876543210',
            'panNumber' => 'ABCDE1234F',
            'aadhaarNumber' => '1234 5678 9012',
            'address1' => '123 Market Street',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pincode' => '400001',
            'panDoc' => UploadedFile::fake()->create('pan.pdf', 500, 'application/pdf'),
            'aadhaarFront' => UploadedFile::fake()->image('aadhaar_front.jpg'),
            'aadhaarBack' => UploadedFile::fake()->image('aadhaar_back.jpg'),
        ];

        $response = $this->postJson('/api/website/kyc', $payload);
        $response->assertStatus(201);
        $response->assertJson([
            'success' => true,
            'status' => 'pending',
        ]);

        $this->assertDatabaseHas('users', [
            'email' => 'amit.kyc@example.com',
            'name' => 'Amit Kumar',
        ]);

        $this->assertDatabaseHas('kyc_profiles', [
            'pan_number' => 'ABCDE1234F',
            'aadhaar_last_four' => '9012',
            'city' => 'Mumbai',
            'verification_status' => 'pending',
        ]);
    }
}
