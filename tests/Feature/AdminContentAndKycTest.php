<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Content;
use App\Models\ContentType;
use App\Models\KycProfile;
use App\Models\User;
use Database\Seeders\ContentAndPricingSeeder;
use Database\Seeders\SiteDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminContentAndKycTest extends TestCase
{
    use RefreshDatabase;

    protected Admin $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SiteDataSeeder::class);
        $this->seed(ContentAndPricingSeeder::class);

        $this->admin = Admin::firstOrCreate(
            ['email' => 'admin@trading.local'],
            [
                'name' => 'Admin User',
                'role' => 'super_admin',
                'password' => bcrypt('Admin@12345'),
            ]
        );
    }

    public function test_admin_can_list_and_update_home_content(): void
    {
        $homeType = ContentType::where('slug', 'home')->first();
        $content = Content::where('content_type_id', $homeType->id)->where('key', 'hero_title')->first();

        $response = $this->actingAs($this->admin, 'admin')->putJson("/api/admin/contents/{$content->id}", [
            'label' => 'Hero Main Heading',
            'value' => 'New Dynamic Hero Title for Testing',
            'status' => 'active',
        ]);

        $response->assertStatus(200);

        // Verify update in DB
        $this->assertDatabaseHas('contents', [
            'id' => $content->id,
            'value' => 'New Dynamic Hero Title for Testing',
        ]);

        // Verify key was NOT changed
        $this->assertEquals('hero_title', $content->fresh()->key);

        // Verify public API now immediately returns the updated title!
        $publicRes = $this->getJson('/api/website/content/home');
        $publicRes->assertStatus(200);
        $this->assertEquals('New Dynamic Hero Title for Testing', $publicRes->json('sections.hero_title'));
    }

    public function test_structural_content_deletion_is_protected(): void
    {
        $homeType = ContentType::where('slug', 'home')->first();
        $content = Content::where('content_type_id', $homeType->id)->where('key', 'hero_title')->first();

        $this->assertTrue($content->is_protected);

        $response = $this->actingAs($this->admin, 'admin')->deleteJson("/api/admin/contents/{$content->id}");
        $response->assertStatus(403);
        $this->assertDatabaseHas('contents', ['id' => $content->id]);
    }

    public function test_admin_can_accept_kyc_with_optional_remark(): void
    {
        $user = User::factory()->create(['name' => 'Kyc Candidate', 'email' => 'kyc@candidate.com', 'status' => 'pending']);
        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'pan_number' => 'ABCDE9999F',
            'aadhaar_last_four' => '9999',
            'verification_status' => 'pending',
        ]);

        $response = $this->actingAs($this->admin, 'admin')->postJson("/api/admin/kyc-profiles/{$kyc->id}/accept", [
            'admin_remarks' => 'All SEBI documents verified.',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'id' => $kyc->id,
            'verification_status' => 'verified',
            'admin_remarks' => 'All SEBI documents verified.',
        ]);
        $this->assertNotNull($kyc->fresh()->verified_at);
        $this->assertEquals('active', $user->fresh()->status);
    }

    public function test_admin_reject_kyc_requires_reason(): void
    {
        $user = User::factory()->create(['name' => 'Kyc Reject', 'email' => 'reject@candidate.com']);
        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'pan_number' => 'ABCDE8888F',
            'aadhaar_last_four' => '8888',
            'verification_status' => 'pending',
        ]);

        // Missing rejection_reason should fail validation
        $failResponse = $this->actingAs($this->admin, 'admin')->postJson("/api/admin/kyc-profiles/{$kyc->id}/reject", []);
        $failResponse->assertStatus(422);

        // With rejection_reason
        $response = $this->actingAs($this->admin, 'admin')->postJson("/api/admin/kyc-profiles/{$kyc->id}/reject", [
            'rejection_reason' => 'Aadhaar front image is blurry and illegible.',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'id' => $kyc->id,
            'verification_status' => 'rejected',
            'rejection_reason' => 'Aadhaar front image is blurry and illegible.',
        ]);
    }

    public function test_website_kyc_submission_fully_populates_user_and_shows_in_admin_panel(): void
    {
        \Illuminate\Support\Facades\Storage::fake('local');

        $panFile = \Illuminate\Http\UploadedFile::fake()->create('pan.jpg', 300, 'image/jpeg');
        $panBackFile = \Illuminate\Http\UploadedFile::fake()->create('pan_back.jpg', 300, 'image/jpeg');
        $aadhaarFront = \Illuminate\Http\UploadedFile::fake()->create('front.png', 400, 'image/png');
        $aadhaarBack = \Illuminate\Http\UploadedFile::fake()->create('back.png', 400, 'image/png');

        $payload = [
            'fullName' => 'Amit Sharma',
            'email' => 'amit.sharma@example.com',
            'mobile' => '+91 9876543210',
            'fatherSpouseName' => 'Ram Sharma',
            'motherName' => 'Sita Sharma',
            'dob' => '2002-09-29',
            'gender' => 'Male',
            'maritalStatus' => 'Single',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '1234 5678 9012',
            'address1' => 'Flat 402, Sunshine Heights',
            'address2' => 'Linking Road, Bandra West',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pincode' => '400050',
            'country' => 'India',
            'occupation' => 'Salaried',
            'income_range' => '₹5 Lakhs - ₹10 Lakhs',
            'experience' => '1 - 3 Years',
            'is_pep' => '0',
            'panDoc' => $panFile,
            'panBack' => $panBackFile,
            'aadhaarFront' => $aadhaarFront,
            'aadhaarBack' => $aadhaarBack,
        ];

        // Submit via website form endpoint
        $response = $this->postJson('/kyc', $payload);
        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'applicantName' => 'Amit Sharma',
        ]);

        // Verify User record
        $user = User::where('email', 'amit.sharma@example.com')->first();
        $this->assertNotNull($user);
        $this->assertEquals('Amit Sharma', $user->name);
        $this->assertEquals('+91 9876543210', $user->phone);

        // Verify KycProfile record
        $kyc = KycProfile::where('user_id', $user->id)->first();
        $this->assertNotNull($kyc);
        $this->assertEquals('ABCDE1234F', $kyc->pan_number);
        $this->assertEquals('123456789012', $kyc->aadhaar_number);
        $this->assertEquals('9012', $kyc->aadhaar_last_four);
        $this->assertEquals('Amit Sharma', $kyc->full_name);
        $this->assertEquals('amit.sharma@example.com', $kyc->email);
        $this->assertEquals('+91 9876543210', $kyc->phone);
        $this->assertEquals('Male', $kyc->gender);
        $this->assertEquals('Single', $kyc->marital_status);
        $this->assertEquals('Ram Sharma', $kyc->father_name);
        $this->assertEquals('Sita Sharma', $kyc->mother_name);
        $this->assertEquals('Flat 402, Sunshine Heights', $kyc->address);
        $this->assertEquals('Linking Road, Bandra West', $kyc->address_line2);
        $this->assertEquals('Mumbai', $kyc->city);
        $this->assertEquals('Maharashtra', $kyc->state);
        $this->assertEquals('400050', $kyc->pincode);
        $this->assertEquals('India', $kyc->country);
        $this->assertEquals('Salaried', $kyc->occupation);
        $this->assertEquals('₹5 Lakhs - ₹10 Lakhs', $kyc->income_range);
        $this->assertEquals('1 - 3 Years', $kyc->experience);
        $this->assertFalse($kyc->is_pep);
        $this->assertNotNull($kyc->pan_document);
        $this->assertNotNull($kyc->pan_back_image);
        $this->assertNotNull($kyc->aadhaar_front_image);
        $this->assertNotNull($kyc->aadhaar_back_image);
        $this->assertTrue($kyc->declaration_accepted);
        $this->assertNotNull($kyc->declaration_accepted_at);
        $this->assertNotNull($kyc->ip_address);

        // Now verify Admin Panel endpoint: GET /api/admin/users/{user}
        $adminRes = $this->actingAs($this->admin, 'admin')->getJson("/api/admin/users/{$user->id}");
        $adminRes->assertStatus(200);

        $adminRes->assertJsonPath('data.name', 'Amit Sharma');
        $adminRes->assertJsonPath('data.phone', '+91 9876543210');
        $adminRes->assertJsonPath('data.kyc.full_name', 'Amit Sharma');
        $adminRes->assertJsonPath('data.kyc.email', 'amit.sharma@example.com');
        $adminRes->assertJsonPath('data.kyc.phone', '+91 9876543210');
        $adminRes->assertJsonPath('data.kyc.pan_number', 'ABCDE1234F');
        $adminRes->assertJsonPath('data.kyc.aadhaar_number', '123456789012');
        $adminRes->assertJsonPath('data.kyc.aadhaar_last_four', '9012');
        $adminRes->assertJsonPath('data.kyc.gender', 'Male');
        $adminRes->assertJsonPath('data.kyc.marital_status', 'Single');
        $adminRes->assertJsonPath('data.kyc.father_name', 'Ram Sharma');
        $adminRes->assertJsonPath('data.kyc.mother_name', 'Sita Sharma');
        $adminRes->assertJsonPath('data.kyc.address', 'Flat 402, Sunshine Heights');
        $adminRes->assertJsonPath('data.kyc.address_line2', 'Linking Road, Bandra West');
        $adminRes->assertJsonPath('data.kyc.city', 'Mumbai');
        $adminRes->assertJsonPath('data.kyc.state', 'Maharashtra');
        $adminRes->assertJsonPath('data.kyc.pincode', '400050');
        $adminRes->assertJsonPath('data.kyc.country', 'India');
        $adminRes->assertJsonPath('data.kyc.occupation', 'Salaried');
        $adminRes->assertJsonPath('data.kyc.income_range', '₹5 Lakhs - ₹10 Lakhs');
        $adminRes->assertJsonPath('data.kyc.experience', '1 - 3 Years');
        $adminRes->assertJsonPath('data.kyc.is_pep', false);
        $adminRes->assertJsonPath('data.kyc.declaration_accepted', true);
        $this->assertNotNull($adminRes->json('data.kyc.pan_document_url'));
        $this->assertNotNull($adminRes->json('data.kyc.pan_back_url'));
        $this->assertNotNull($adminRes->json('data.kyc.aadhaar_front_url'));
        $this->assertNotNull($adminRes->json('data.kyc.aadhaar_back_url'));

        // Document endpoint check
        $docRes = $this->actingAs($this->admin, 'admin')->get($adminRes->json('data.kyc.pan_document_url'));
        $docRes->assertStatus(200);

        $panBackRes = $this->actingAs($this->admin, 'admin')->get($adminRes->json('data.kyc.pan_back_url'));
        $panBackRes->assertStatus(200);
    }
}
