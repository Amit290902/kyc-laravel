<?php

namespace Tests\Feature;

use App\Models\KycProfile;
use App\Models\MitcProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ClientMitcTest extends TestCase
{
    use RefreshDatabase;

    public function test_mobile_lookup_api_detects_existing_user_and_kyc_details(): void
    {
        $user = User::factory()->create([
            'name' => 'Vikram Aditya',
            'email' => 'vikram.aditya@example.com',
            'phone' => '9876543210',
            'status' => 'active',
        ]);

        KycProfile::create([
            'user_id' => $user->id,
            'pan_number' => 'ABCDE1234F',
            'aadhaar_last_four' => '9012',
            'date_of_birth' => '1996-08-15',
            'father_name' => 'Rajendra Aditya',
            'address' => 'Flat 402, Skyline Residency, Bandra West, Mumbai',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pincode' => '400050',
            'verification_status' => 'verified',
        ]);

        // GET request with 10-digit mobile
        $response = $this->getJson('/api/mitc/lookup-mobile?mobile=9876543210');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('found', true)
            ->assertJsonPath('user.name', 'Vikram Aditya')
            ->assertJsonPath('user.full_name', 'Vikram Aditya')
            ->assertJsonPath('user.father_name', 'Rajendra Aditya')
            ->assertJsonPath('user.dob', '1996-08-15')
            ->assertJsonPath('user.email', 'vikram.aditya@example.com')
            ->assertJsonPath('user.mobile', '9876543210')
            ->assertJsonPath('user.pan', 'ABCDE1234F')
            ->assertJsonPath('user.address', 'Flat 402, Skyline Residency, Bandra West, Mumbai');

        // Also test POST endpoint under api/client prefix
        $postResponse = $this->postJson('/api/client/mitc/lookup-mobile', [
            'mobile' => '+91 98765 43210',
        ]);

        $postResponse->assertOk()
            ->assertJsonPath('found', true)
            ->assertJsonPath('user.name', 'Vikram Aditya');
    }

    public function test_mobile_lookup_returns_found_false_for_unknown_number(): void
    {
        $response = $this->getJson('/api/mitc/lookup-mobile?mobile=9999999999');

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('found', false);
    }

    public function test_mobile_lookup_validates_short_number(): void
    {
        $response = $this->getJson('/api/mitc/lookup-mobile?mobile=123');

        $response->assertStatus(422)
            ->assertJsonPath('success', false)
            ->assertJsonPath('found', false);
    }

    public function test_client_can_fetch_mitc_profile_and_template(): void
    {
        $user = User::factory()->create([
            'name' => 'Sneha Patil',
            'email' => 'sneha@example.com',
            'phone' => '9123456789',
        ]);

        $this->actingAs($user, 'web');

        $response = $this->getJson('/api/client/mitc');

        $response->assertOk()
            ->assertJsonPath('data.has_mitc', false)
            ->assertJsonPath('data.user.name', 'Sneha Patil')
            ->assertJsonStructure([
                'data' => [
                    'profile',
                    'has_mitc',
                    'template',
                    'user',
                ],
            ]);
    }

    public function test_client_can_submit_mitc_agreement_with_signature(): void
    {
        Storage::fake('local');

        $user = User::factory()->create([
            'name' => 'Rahul Verma',
            'email' => 'rahul.verma@example.com',
            'phone' => '9888877776',
        ]);

        $this->actingAs($user, 'web');

        $signatureFile = UploadedFile::fake()->image('signature.png', 300, 100);

        $response = $this->postJson('/api/client/mitc', [
            'mobile' => '9888877776',
            'fatherName' => 'Ashok Verma',
            'dob' => '1998-05-20',
            'fullName' => 'Rahul Verma',
            'email' => 'rahul.verma@example.com',
            'pan' => 'RHLPV1234F',
            'address' => 'Plot 15, Sector 4, Gandhinagar, Gujarat',
            'signature' => $signatureFile,
            'agreement_preview' => '1',
            'privacy_policy' => '1',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.profile.full_name', 'Rahul Verma')
            ->assertJsonPath('data.profile.verification_status', 'pending');

        $this->assertDatabaseHas('mitc_profiles', [
            'user_id' => $user->id,
            'full_name' => 'Rahul Verma',
            'mobile' => '9888877776',
            'pan_number' => 'RHLPV1234F',
            'verification_status' => 'pending',
        ]);

        // Client can now stream their signature document
        $docResponse = $this->get('/api/client/mitc/document/signature');
        $docResponse->assertOk();
    }

    public function test_website_mitc_page_renders_with_swapped_inputs_and_lookup_widget(): void
    {
        $response = $this->get('/mitc');

        $response->assertOk()
            ->assertSee('inputMobile')
            ->assertSee('btnPrefillMitc')
            ->assertSee('mobileUserBadge')
            ->assertSee('inputName')
            ->assertSee('inputFather');

        // Check that Mobile Number input appears before Full Name input in HTML content
        $content = $response->getContent();
        $posMobile = strpos($content, 'id="inputMobile"');
        $posName = strpos($content, 'id="inputName"');

        $this->assertNotFalse($posMobile);
        $this->assertNotFalse($posName);
        $this->assertLessThan($posName, $posMobile, 'Mobile Number field should appear before Full Name field.');
    }

    public function test_admin_can_accept_mitc_profile_which_sends_approved_email_and_notification(): void
    {
        \Illuminate\Support\Facades\Mail::fake();

        $admin = \App\Models\Admin::create([
            'name' => 'Admin User',
            'email' => 'admin.test@example.com',
            'role' => 'super_admin',
            'password' => bcrypt('password123'),
        ]);
        $user = User::factory()->create([
            'name' => 'Aarav Sharma',
            'email' => 'aarav.sharma@example.com',
            'phone' => '9811223344',
            'status' => 'pending',
        ]);

        $mitc = MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Aarav Sharma',
            'email' => 'aarav.sharma@example.com',
            'mobile' => '9811223344',
            'pan_number' => 'AARAV1234F',
            'address' => '12 MG Road, Bangalore',
            'verification_status' => 'pending',
        ]);

        $this->actingAs($admin, 'admin');

        $response = $this->postJson("/api/admin/mitc-profiles/{$mitc->id}/accept", [
            'admin_remarks' => 'SEBI compliance validated successfully.',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.verification_status', 'verified');

        $this->assertDatabaseHas('mitc_profiles', [
            'id' => $mitc->id,
            'verification_status' => 'verified',
            'admin_remarks' => 'SEBI compliance validated successfully.',
        ]);

        \Illuminate\Support\Facades\Mail::assertSent(\App\Mail\MitcApprovedMail::class, function ($mail) use ($user, $mitc) {
            return $mail->hasTo($user->email) &&
                   $mail->clientName === 'Aarav Sharma' &&
                   $mail->panNumber === 'AARAV1234F';
        });

        $this->assertDatabaseHas('client_notifications', [
            'user_id' => $user->id,
            'type' => 'mitc_approved',
        ]);
    }

    public function test_admin_can_reject_mitc_profile_which_sends_rejected_email_with_exact_admin_reason_and_notification(): void
    {
        \Illuminate\Support\Facades\Mail::fake();

        $admin = \App\Models\Admin::create([
            'name' => 'Admin User 2',
            'email' => 'admin2.test@example.com',
            'role' => 'super_admin',
            'password' => bcrypt('password123'),
        ]);
        $user = User::factory()->create([
            'name' => 'Kavita Patel',
            'email' => 'kavita.patel@example.com',
            'phone' => '9822334455',
        ]);

        $mitc = MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Kavita Patel',
            'email' => 'kavita.patel@example.com',
            'mobile' => '9822334455',
            'pan_number' => 'KVTP1234G',
            'address' => '45 CG Road, Ahmedabad',
            'verification_status' => 'pending',
        ]);

        $this->actingAs($admin, 'admin');

        $exactReason = 'Specimen signature is blurry and does not match the PAN verification record.';

        $response = $this->postJson("/api/admin/mitc-profiles/{$mitc->id}/reject", [
            'rejection_reason' => $exactReason,
            'admin_remarks' => 'Client needs to re-upload high resolution signature.',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.verification_status', 'rejected');

        $this->assertDatabaseHas('mitc_profiles', [
            'id' => $mitc->id,
            'verification_status' => 'rejected',
            'rejection_reason' => $exactReason,
        ]);

        \Illuminate\Support\Facades\Mail::assertSent(\App\Mail\MitcRejectedMail::class, function ($mail) use ($user, $exactReason) {
            return $mail->hasTo($user->email) &&
                   $mail->rejectionReason === $exactReason &&
                   $mail->clientName === 'Kavita Patel';
        });

        $this->assertDatabaseHas('client_notifications', [
            'user_id' => $user->id,
            'type' => 'mitc_rejected',
        ]);
    }

    public function test_admin_can_accept_and_reject_mitc_profile_without_user_and_sends_email(): void
    {
        \Illuminate\Support\Facades\Mail::fake();

        $admin = \App\Models\Admin::create([
            'name' => 'Admin User 3',
            'email' => 'admin3.test@example.com',
            'role' => 'super_admin',
            'password' => bcrypt('password123'),
        ]);

        $mitc = MitcProfile::create([
            'user_id' => null, // No registered user account initially
            'full_name' => 'Direct Applicant',
            'email' => 'direct.applicant@example.com',
            'mobile' => '9876500000',
            'pan_number' => 'DIRP1234Z',
            'address' => '99 MG Road, Mumbai',
            'verification_status' => 'pending',
        ]);

        $this->actingAs($admin, 'admin');

        // Test Accept
        $response = $this->postJson("/api/admin/mitc-profiles/{$mitc->id}/accept", [
            'admin_remarks' => 'Approved direct applicant',
        ]);
        $response->assertOk();

        \Illuminate\Support\Facades\Mail::assertSent(\App\Mail\MitcApprovedMail::class, function ($mail) {
            return $mail->hasTo('direct.applicant@example.com') &&
                   $mail->clientName === 'Direct Applicant' &&
                   $mail->panNumber === 'DIRP1234Z';
        });

        // Test Reject via PUT update endpoint
        $rejectionReason = 'Address proof and PAN name mismatch on direct application';
        $putResponse = $this->putJson("/api/admin/mitc-profiles/{$mitc->id}", [
            'full_name' => 'Direct Applicant',
            'email' => 'direct.applicant@example.com',
            'mobile' => '9876500000',
            'verification_status' => 'rejected',
            'rejection_reason' => $rejectionReason,
        ]);
        $putResponse->assertOk();

        \Illuminate\Support\Facades\Mail::assertSent(\App\Mail\MitcRejectedMail::class, function ($mail) use ($rejectionReason) {
            return $mail->hasTo('direct.applicant@example.com') &&
                   $mail->rejectionReason === $rejectionReason &&
                   $mail->clientName === 'Direct Applicant';
        });
    }

    public function test_website_mitc_submission_links_existing_user_and_shows_under_review_in_client_portal(): void
    {
        Storage::fake('local');

        $user = User::factory()->create([
            'name' => 'Deepak Gupta',
            'email' => 'deepak.gupta@example.com',
            'phone' => '9833445566',
        ]);

        $signatureFile = UploadedFile::fake()->image('signature.jpg', 300, 100);

        // Submit via website public form
        $response = $this->postJson('/api/website/mitc', [
            'mobile' => '9833445566',
            'fatherName' => 'Mahesh Gupta',
            'dob' => '1995-10-12',
            'fullName' => 'Deepak Gupta',
            'email' => 'deepak.gupta@example.com',
            'pan' => 'DPKG1234K',
            'address' => '78 Civil Lines, Jaipur',
            'signature' => $signatureFile,
            'agreement_preview' => '1',
            'privacy_policy' => '1',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('status', 'pending');

        // Check user_id was linked in mitc_profiles table
        $this->assertDatabaseHas('mitc_profiles', [
            'user_id' => $user->id,
            'email' => 'deepak.gupta@example.com',
            'verification_status' => 'pending',
        ]);

        // Client logs into Client Portal and views MITC tab
        $this->actingAs($user, 'web');

        $portalResponse = $this->getJson('/api/client/mitc');

        $portalResponse->assertOk()
            ->assertJsonPath('data.has_mitc', true)
            ->assertJsonPath('data.is_pending', true)
            ->assertJsonPath('data.is_verified', false)
            ->assertJsonPath('data.profile.user_id', $user->id);
    }

    public function test_admin_can_generate_and_stream_mitc_agreement_pdf(): void
    {
        $admin = \App\Models\Admin::create([
            'name' => 'Compliance Officer',
            'email' => 'officer@example.com',
            'role' => 'super_admin',
            'password' => bcrypt('password123'),
        ]);

        $user = User::factory()->create([
            'name' => 'Siddharth Rao',
            'email' => 'siddharth@example.com',
            'phone' => '9844556677',
        ]);

        $mitc = MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Siddharth Rao',
            'father_name' => 'Gopal Rao',
            'date_of_birth' => '1992-04-18',
            'mobile' => '9844556677',
            'email' => 'siddharth@example.com',
            'pan_number' => 'SIDR1234M',
            'address' => 'Flat 5B, Palm Heights, Indiranagar, Bengaluru',
            'verification_status' => 'verified',
        ]);

        $this->actingAs($admin, 'admin');

        // Test authenticated admin stream
        $response = $this->get("/api/admin/mitc-profiles/{$mitc->id}/agreement-pdf");

        $response->assertOk();
        $this->assertStringContainsString('application/pdf', $response->headers->get('Content-Type'));
        $this->assertStringContainsString('inline', $response->headers->get('Content-Disposition'));
        $this->assertStringContainsString('MITC_Agreement_Siddharth_Rao', $response->headers->get('Content-Disposition'));

        // Test signed token access (without admin session)
        auth('admin')->logout();

        $expires = now()->addMinutes(60)->timestamp;
        $token = hash_hmac('sha256', $mitc->id . '|agreement-pdf|' . $expires, config('app.key'));

        $tokenResponse = $this->get("/api/admin/mitc-profiles/{$mitc->id}/agreement-pdf?token={$token}&expires={$expires}");

        $tokenResponse->assertOk();
        $this->assertStringContainsString('application/pdf', $tokenResponse->headers->get('Content-Type'));

        // Test admin download parameter
        $this->actingAs($admin, 'admin');
        $adminDownload = $this->get("/api/admin/mitc-profiles/{$mitc->id}/agreement-pdf?download=1");
        $adminDownload->assertOk();
        $this->assertStringContainsString('attachment', $adminDownload->headers->get('Content-Disposition'));

        // Test client streaming and download
        $this->actingAs($user, 'web');
        $clientStream = $this->get('/api/client/mitc/document/agreement-pdf');
        $clientStream->assertOk();
        $this->assertStringContainsString('application/pdf', $clientStream->headers->get('Content-Type'));

        $clientDownload = $this->get('/api/client/mitc/document/agreement-pdf?download=1');
        $clientDownload->assertOk();
        $this->assertStringContainsString('attachment', $clientDownload->headers->get('Content-Disposition'));

        $clientPreview = $this->get('/api/client/mitc/document/agreement-pdf?preview=1');
        $clientPreview->assertOk();
        $this->assertStringContainsString('text/html', $clientPreview->headers->get('Content-Type'));
        $this->assertStringContainsStringIgnoringCase('Most Important Terms', $clientPreview->getContent());
        $this->assertStringNotContainsString('pdf-floating-action-bar', $clientPreview->getContent());

        // Test admin preview
        $this->actingAs($admin, 'admin');
        $adminPreview = $this->get("/api/admin/mitc-profiles/{$mitc->id}/agreement-pdf?preview=1");
        $adminPreview->assertOk();
        $this->assertStringContainsString('text/html', $adminPreview->headers->get('Content-Type'));
        $this->assertStringContainsStringIgnoringCase('Most Important Terms', $adminPreview->getContent());
        $this->assertStringNotContainsString('pdf-floating-action-bar', $adminPreview->getContent());
    }

    public function test_mitc_agreement_is_saved_in_storage_folder_and_returns_direct_url_and_download(): void
    {
        Storage::fake('public');
        Storage::fake('local');

        $user = User::factory()->create([
            'name' => 'Sanjay Verma',
            'email' => 'sanjay.verma@example.com',
            'phone' => '9822334455',
        ]);

        $mitc = MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Sanjay Verma',
            'email' => 'sanjay.verma@example.com',
            'mobile' => '9822334455',
            'father_name' => 'Ramesh Verma',
            'pan_number' => 'SANV1234F',
            'date_of_birth' => '1992-05-15',
            'address' => '45 MG Road, Mumbai',
            'agreement_preview_accepted' => true,
            'privacy_policy_accepted' => true,
            'verification_status' => 'verified',
        ]);

        $this->actingAs($user, 'web');

        // 1. Calling download-agreement with JSON returns public storage download_url & file_name
        $jsonResp = $this->postJson('/api/client/mitc/download-agreement');
        $jsonResp->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonStructure([
                'data' => [
                    'download_url',
                    'file_url',
                    'file_name',
                    'file_path',
                    'size_bytes',
                ]
            ]);

        $filePath = $jsonResp->json('data.file_path');
        $downloadUrl = $jsonResp->json('data.download_url');
        $fileUrl = $jsonResp->json('data.file_url');

        $this->assertStringContainsString('agreements/', $filePath);
        $this->assertTrue(str_contains($downloadUrl, '.pdf') || str_contains($downloadUrl, 'agreement-pdf'));

        // 2. File is actually physically saved in storage folder
        Storage::disk('public')->assertExists($filePath);

        // 3. Direct GET download-agreement endpoint streams/downloads file
        $downloadResp = $this->get('/api/client/mitc/download-agreement');
        $downloadResp->assertOk();
        $this->assertStringContainsString('application/pdf', $downloadResp->headers->get('Content-Type'));
        $this->assertStringContainsString('attachment', $downloadResp->headers->get('Content-Disposition'));

        // 4. Client MITC profile endpoint returns download_url & file_url
        $profileResp = $this->getJson('/api/client/mitc');
        $profileResp->assertOk()
            ->assertJsonPath('data.has_mitc', true)
            ->assertJsonPath('data.file_url', $fileUrl);
    }
}
