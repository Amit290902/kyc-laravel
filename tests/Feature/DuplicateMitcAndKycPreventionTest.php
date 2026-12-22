<?php

namespace Tests\Feature;

use App\Models\KycProfile;
use App\Models\MitcProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DuplicateMitcAndKycPreventionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    public function test_cannot_resubmit_mitc_from_website_if_user_already_has_verified_mitc(): void
    {
        $user = User::factory()->create([
            'email' => 'client.test@example.com',
            'phone' => '9876543210',
        ]);

        MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Client Test',
            'email' => 'client.test@example.com',
            'mobile' => '9876543210',
            'verification_status' => 'verified',
        ]);

        $signatureFile = UploadedFile::fake()->image('signature.png', 200, 100);

        // Try submitting via public website form /api/website/mitc with same email
        $response = $this->postJson('/api/website/mitc', [
            'fullName' => 'Client Test',
            'email' => 'client.test@example.com',
            'mobile' => '9999999999',
            'pan' => 'ABCDE1234F',
            'address' => 'Sample Address',
            'signature' => $signatureFile,
            'agreement_preview' => '1',
            'privacy_policy' => '1',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('errors.already_submitted.0', 'You have already submitted your MITC agreement. Please log in to your client portal for more information.');

        // Verify status in DB was NOT changed to pending
        $mitc = MitcProfile::where('user_id', $user->id)->first();
        $this->assertEquals('verified', $mitc->verification_status);
    }

    public function test_cannot_resubmit_mitc_from_website_if_phone_already_has_pending_mitc(): void
    {
        $user = User::factory()->create([
            'email' => 'existing@example.com',
            'phone' => '9876543210',
        ]);

        MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Existing User',
            'email' => 'existing@example.com',
            'mobile' => '9876543210',
            'verification_status' => 'pending',
        ]);

        $signatureFile = UploadedFile::fake()->image('signature.png', 200, 100);

        // Try submitting via /mitc with a different email but same phone number
        $response = $this->postJson('/mitc', [
            'fullName' => 'New User',
            'email' => 'newuser@example.com',
            'mobile' => '+91 98765 43210',
            'pan' => 'ABCDE1234F',
            'address' => 'Sample Address',
            'signature' => $signatureFile,
            'agreement_preview' => '1',
            'privacy_policy' => '1',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('errors.already_submitted.0', 'You have already submitted your MITC agreement. Please log in to your client portal for more information.');
    }

    public function test_cannot_resubmit_mitc_from_client_portal_if_already_verified_or_pending(): void
    {
        $user = User::factory()->create([
            'email' => 'portal.client@example.com',
            'phone' => '9811122233',
        ]);

        MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Portal Client',
            'email' => 'portal.client@example.com',
            'mobile' => '9811122233',
            'verification_status' => 'verified',
        ]);

        $this->actingAs($user, 'web');

        $signatureFile = UploadedFile::fake()->image('signature.png', 200, 100);

        $response = $this->postJson('/api/client/mitc', [
            'fullName' => 'Portal Client',
            'email' => 'portal.client@example.com',
            'mobile' => '9811122233',
            'pan' => 'ABCDE1234F',
            'address' => 'Sample Address',
            'signature' => $signatureFile,
            'agreement_preview' => '1',
            'privacy_policy' => '1',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('errors.already_submitted.0', 'You have already submitted your MITC agreement. Please log in to your client portal for more information.');
    }

    public function test_cannot_resubmit_kyc_from_website_if_user_already_has_verified_kyc(): void
    {
        $user = User::factory()->create([
            'email' => 'kyc.verified@example.com',
            'phone' => '9777788888',
        ]);

        KycProfile::create([
            'user_id' => $user->id,
            'full_name' => 'KYC Client',
            'email' => 'kyc.verified@example.com',
            'phone' => '9777788888',
            'verification_status' => 'verified',
        ]);

        $panFile = UploadedFile::fake()->image('pan.png', 200, 100);

        // Try submitting via /api/website/kyc
        $response = $this->postJson('/api/website/kyc', [
            'fullName' => 'KYC Client',
            'email' => 'kyc.verified@example.com',
            'phone' => '9777788888',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'panDoc' => $panFile,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('errors.already_submitted.0', 'You have already submitted your KYC application. Please log in to your client portal for more information.');

        // Verify status in DB was NOT modified
        $kyc = KycProfile::where('user_id', $user->id)->first();
        $this->assertEquals('verified', $kyc->verification_status);
    }

    public function test_cannot_resubmit_kyc_from_website_if_phone_already_has_pending_kyc(): void
    {
        $user = User::factory()->create([
            'email' => 'pending.kyc@example.com',
            'phone' => '9666655555',
        ]);

        KycProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Pending Client',
            'email' => 'pending.kyc@example.com',
            'phone' => '9666655555',
            'verification_status' => 'pending',
        ]);

        $panFile = UploadedFile::fake()->image('pan.png', 200, 100);

        // Try submitting via /kyc with different email but matching 10-digit phone
        $response = $this->postJson('/kyc', [
            'fullName' => 'Another Name',
            'email' => 'another@example.com',
            'phone' => '+91 96666 55555',
            'pan' => 'XYZDE1234F',
            'aadhaar' => '987654321098',
            'panDoc' => $panFile,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('errors.already_submitted.0', 'You have already submitted your KYC application. Please log in to your client portal for more information.');
    }

    public function test_cannot_resubmit_kyc_from_client_portal_if_already_verified(): void
    {
        $user = User::factory()->create([
            'email' => 'portal.kyc@example.com',
            'phone' => '9555544444',
        ]);

        KycProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Portal KYC Client',
            'email' => 'portal.kyc@example.com',
            'phone' => '9555544444',
            'verification_status' => 'verified',
        ]);

        $this->actingAs($user, 'web');

        $panFile = UploadedFile::fake()->image('pan.png', 200, 100);

        $response = $this->postJson('/api/client/submit-kyc', [
            'fullName' => 'Portal KYC Client',
            'email' => 'portal.kyc@example.com',
            'phone' => '9555544444',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'panDoc' => $panFile,
        ]);

        $response->assertStatus(403)
            ->assertJsonPath('success', false)
            ->assertJsonPath('errors.already_submitted.0', 'Your KYC verification is currently under review. Form details cannot be edited until reviewed.');
    }
}
