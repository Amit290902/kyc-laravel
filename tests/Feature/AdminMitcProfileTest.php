<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\AdminNotification;
use App\Models\MitcProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminMitcProfileTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): Admin
    {
        return Admin::create([
            'name' => 'Compliance Admin',
            'email' => 'admin@example.test',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);
    }

    private function sampleUser(): User
    {
        return User::create([
            'name' => 'Vikram Sharma',
            'email' => 'vikram@example.test',
            'password' => 'Password123!',
            'phone' => '+91 98765 43210',
            'status' => 'active',
        ]);
    }

    public function test_guests_cannot_access_mitc_profiles(): void
    {
        $this->getJson('/api/admin/mitc-profiles')->assertUnauthorized();
        $this->postJson('/api/admin/mitc-profiles', [])->assertUnauthorized();
    }

    public function test_mitc_profile_crud_lifecycle_and_file_uploads(): void
    {
        Storage::fake('local');
        $admin = $this->admin();
        $user = $this->sampleUser();

        $agreementFile = UploadedFile::fake()->create('agreement.pdf', 500, 'application/pdf');
        $signatureFile = UploadedFile::fake()->image('signature.png', 200, 100);

        // 1. Create MITC profile with agreement and signature
        $createRes = $this->actingAs($admin, 'admin')->post('/api/admin/mitc-profiles', [
            'user_id' => $user->id,
            'full_name' => 'Vikram Sharma',
            'father_name' => 'Ramesh Sharma',
            'date_of_birth' => '1992-08-20',
            'mobile' => '+91 98765 43210',
            'email' => 'vikram@example.test',
            'pan_number' => 'ABCDE1234F',
            'address' => '102 Skyline Residency, Pune',
            'verification_status' => 'pending',
            'agreement_document' => $agreementFile,
            'signature_image' => $signatureFile,
        ]);

        $createRes->assertCreated();
        $profileId = $createRes->json('data.id');
        $this->assertNotNull($profileId);

        $this->assertDatabaseHas('mitc_profiles', [
            'id' => $profileId,
            'full_name' => 'Vikram Sharma',
            'pan_number' => 'ABCDE1234F',
            'verification_status' => 'pending',
        ]);

        // Verify files stored
        $profile = MitcProfile::find($profileId);
        $this->assertNotNull($profile->agreement_document);
        $this->assertNotNull($profile->signature_image);
        Storage::disk('local')->assertExists($profile->agreement_document);
        Storage::disk('local')->assertExists($profile->signature_image);

        // 2. Index listing and search
        $listRes = $this->actingAs($admin, 'admin')->getJson('/api/admin/mitc-profiles?search=Vikram');
        $listRes->assertOk();
        $this->assertCount(1, $listRes->json('data'));
        $this->assertEquals('Vikram Sharma', $listRes->json('data.0.full_name'));
        $this->assertEquals(1, $listRes->json('stats.total'));
        $this->assertEquals(1, $listRes->json('stats.pending'));

        // 3. Direct 1-Click Accept ("accept seedhe ho jayega")
        $acceptRes = $this->actingAs($admin, 'admin')->postJson("/api/admin/mitc-profiles/{$profileId}/accept", [
            'admin_remarks' => 'Approved on compliance review',
        ]);
        $acceptRes->assertOk();
        $this->assertEquals('verified', $acceptRes->json('data.verification_status'));

        $profile->refresh();
        $this->assertEquals('verified', $profile->verification_status);
        $this->assertNotNull($profile->verified_at);

        // 4. Reject with reason ("reject mai wohi same UI aayegi jo apni kyc mai aati hai reason daalne ki")
        $rejectRes = $this->actingAs($admin, 'admin')->postJson("/api/admin/mitc-profiles/{$profileId}/reject", [
            'rejection_reason' => 'Signature mismatch with PAN document',
            'admin_remarks' => 'Client contacted via phone to re-sign',
        ]);
        $rejectRes->assertOk();
        $this->assertEquals('rejected', $rejectRes->json('data.verification_status'));
        $this->assertEquals('Signature mismatch with PAN document', $rejectRes->json('data.rejection_reason'));

        $profile->refresh();
        $this->assertEquals('rejected', $profile->verification_status);
        $this->assertNull($profile->verified_at);

        // 5. Delete profile
        $deleteRes = $this->actingAs($admin, 'admin')->deleteJson("/api/admin/mitc-profiles/{$profileId}");
        $deleteRes->assertOk();
        $this->assertSoftDeleted('mitc_profiles', ['id' => $profileId]);
    }

    public function test_website_mitc_form_submission_creates_profile_and_notification(): void
    {
        Storage::fake('local');

        $agreementFile = UploadedFile::fake()->create('signed_terms.pdf', 300, 'application/pdf');
        $signatureFile = UploadedFile::fake()->image('signature.png', 150, 80);

        // Step 1 & 2 complete submission: includes agreement_preview and privacy_policy checkboxes
        $res = $this->post('/mitc', [
            'full_name' => 'Ananya Patel',
            'father_name' => 'Kirit Patel',
            'date_of_birth' => '1998-03-12',
            'mobile' => '+91 99887 76655',
            'email' => 'ananya@example.test',
            'pan_number' => 'ABCDE9876Z',
            'address' => 'B-304, Green Heights, Ahmedabad',
            'agreement_preview' => '1',
            'privacy_policy' => '1',
            'agreement_document' => $agreementFile,
            'signature_image' => $signatureFile,
        ]);

        $res->assertSessionHasNoErrors();

        // Verify User record created (matching KYC flow)
        $this->assertDatabaseHas('users', [
            'email' => 'ananya@example.test',
            'name' => 'Ananya Patel',
            'status' => 'pending',
        ]);

        $user = \App\Models\User::where('email', 'ananya@example.test')->first();
        $this->assertNotNull($user);

        // Verify MITC profile created and linked to the client User
        $this->assertDatabaseHas('mitc_profiles', [
            'full_name' => 'Ananya Patel',
            'pan_number' => 'ABCDE9876Z',
            'email' => 'ananya@example.test',
            'user_id' => $user->id,
            'agreement_preview_accepted' => true,
            'privacy_policy_accepted' => true,
            'verification_status' => 'pending',
        ]);

        // Explicitly assert NO kyc created yet in kyc_profiles table
        $this->assertEquals(0, \App\Models\KycProfile::count());

        // Verify notification created for admin specifically for MITC linked to user
        $this->assertDatabaseHas('admin_notifications', [
            'type' => 'mitc_submission',
            'title' => 'New MITC Submitted',
            'user_id' => $user->id,
        ]);

        $notif = AdminNotification::where('type', 'mitc_submission')->latest()->first();
        $this->assertNotNull($notif);
        $this->assertEquals($user->id, $notif->user_id);
        $this->assertStringContainsString('Ananya Patel', $notif->message);
        $this->assertStringContainsString('mitc', $notif->link);

        // Verify notification created for client
        $this->assertDatabaseHas('client_notifications', [
            'user_id' => $user->id,
            'type' => 'mitc_submission',
        ]);
    }

    public function test_website_mitc_form_requires_signature(): void
    {
        Storage::fake('local');

        $res = $this->postJson('/mitc', [
            'full_name' => 'Test Applicant',
            'mobile' => '+91 99887 76655',
            'email' => 'test@example.test',
            'pan_number' => 'ABCDE9876Z',
            'address' => 'Sample Address',
            'agreement_preview' => '1',
            'privacy_policy' => '1',
            // No signature provided
        ]);

        $res->assertStatus(422);
        $res->assertJsonValidationErrors(['signature']);
        $this->assertEquals(
            'Signature is required. Please upload your signature image.',
            $res->json('errors.signature.0')
        );
    }

    public function test_website_mitc_form_signature_rejects_non_image(): void
    {
        Storage::fake('local');

        $pdfSignature = UploadedFile::fake()->create('signature.pdf', 200, 'application/pdf');

        $res = $this->postJson('/mitc', [
            'full_name' => 'Test Applicant',
            'mobile' => '+91 99887 76655',
            'email' => 'test@example.test',
            'pan_number' => 'ABCDE9876Z',
            'address' => 'Sample Address',
            'agreement_preview' => '1',
            'privacy_policy' => '1',
            'signature' => $pdfSignature,
        ]);

        $res->assertStatus(422);
        $res->assertJsonValidationErrors(['signature']);
        $this->assertEquals(
            'Signature must be an image in JPG, JPEG, or PNG format only.',
            $res->json('errors.signature.0')
        );
    }
}
