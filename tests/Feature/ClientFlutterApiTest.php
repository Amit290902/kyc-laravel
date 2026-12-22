<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\KycProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ClientFlutterApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    public function test_client_registration_validates_required_fields(): void
    {
        $response = $this->postJson('/api/client/register', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'phone', 'password', 'password_confirmation']);
    }

    public function test_client_registration_validates_password_confirmation_and_min_length(): void
    {
        $response = $this->postJson('/api/client/register', [
            'name' => 'Rahul Sharma',
            'email' => 'rahul@example.com',
            'phone' => '9876543210',
            'password' => '123',
            'password_confirmation' => 'mismatch',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['password']);
    }

    public function test_client_registration_creates_account_and_returns_bearer_token(): void
    {
        $response = $this->postJson('/api/client/register', [
            'name' => 'Rahul Sharma',
            'email' => 'rahul@example.com',
            'phone' => '9876543210',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('message', 'Registration successful! Welcome to your trading account.')
            ->assertJsonPath('data.name', 'Rahul Sharma')
            ->assertJsonPath('data.email', 'rahul@example.com')
            ->assertJsonPath('data.phone', '9876543210')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.token_type', 'Bearer');

        $token = $response->json('data.token');
        $this->assertNotEmpty($token);

        $this->assertDatabaseHas('users', [
            'email' => 'rahul@example.com',
            'name' => 'Rahul Sharma',
            'phone' => '9876543210',
        ]);

        $user = User::where('email', 'rahul@example.com')->first();
        $this->assertTrue(Hash::check('secret123', $user->password));

        // Test authenticated access using the returned Bearer token
        $profileResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/profile');

        $profileResponse->assertOk()
            ->assertJsonPath('data.email', 'rahul@example.com');
    }

    public function test_client_registration_rejects_duplicate_email(): void
    {
        User::factory()->create(['email' => 'duplicate@example.com']);

        $response = $this->postJson('/api/client/register', [
            'name' => 'Another User',
            'email' => 'duplicate@example.com',
            'phone' => '9876543210',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_client_direct_login_with_credentials_returns_token(): void
    {
        $user = User::factory()->create([
            'email' => 'direct_client@moneyara.com',
            'password' => Hash::make('mypassword123'),
            'status' => 'active',
        ]);

        // 1. Direct login via /api/client/direct-login
        $response = $this->postJson('/api/client/direct-login', [
            'email' => 'direct_client@moneyara.com',
            'password' => 'mypassword123',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.email', 'direct_client@moneyara.com')
            ->assertJsonPath('data.token_type', 'Bearer');

        $token = $response->json('data.token');
        $this->assertNotEmpty($token);

        // 2. Direct login via /api/client/login with direct=true
        $response2 = $this->postJson('/api/client/login', [
            'email' => 'direct_client@moneyara.com',
            'password' => 'mypassword123',
            'direct' => true,
        ]);

        $response2->assertOk()
            ->assertJsonPath('data.email', 'direct_client@moneyara.com')
            ->assertJsonPath('data.token_type', 'Bearer');
    }

    public function test_client_direct_login_fails_with_invalid_credentials(): void
    {
        User::factory()->create([
            'email' => 'user_test@moneyara.com',
            'password' => Hash::make('correctpassword'),
        ]);

        $response = $this->postJson('/api/client/direct-login', [
            'email' => 'user_test@moneyara.com',
            'password' => 'wrongpassword',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_client_profile_get_and_update(): void
    {
        $user = User::factory()->create([
            'email' => 'profile_test@moneyara.com',
            'name' => 'Original Name',
            'phone' => '1111111111',
            'password' => Hash::make('oldpassword'),
        ]);

        $token = 'test_token_' . uniqid();
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_' . $token, $user->id, now()->addDays(90));

        // GET /api/client/profile
        $getResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/profile');

        $getResponse->assertOk()
            ->assertJsonPath('data.name', 'Original Name')
            ->assertJsonPath('data.phone', '1111111111');

        // PUT /api/client/profile with text update
        $updateResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->putJson('/api/client/profile', [
                'name' => 'Updated Name',
                'phone' => '9999999999',
            ]);

        $updateResponse->assertOk()
            ->assertJsonPath('data.name', 'Updated Name')
            ->assertJsonPath('data.phone', '9999999999');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Updated Name',
            'phone' => '9999999999',
        ]);

        // POST /api/client/profile with avatar image upload
        $avatar = UploadedFile::fake()->image('avatar.jpg', 200, 200);
        $avatarResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->post('/api/client/profile', [
                'name' => 'Updated Name With Avatar',
                'profile_image' => $avatar,
            ], ['Accept' => 'application/json']);

        $avatarResponse->assertOk()
            ->assertJsonPath('data.name', 'Updated Name With Avatar')
            ->assertJsonPath('data.profile_image', fn ($img) => !empty($img));

        // GET /api/client/profile/image
        $imageResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->get('/api/client/profile/image');

        $imageResponse->assertOk();
    }

    public function test_client_kyc_index_create_update_and_view_document(): void
    {
        $user = User::factory()->create([
            'email' => 'kyc_flow_test@moneyara.com',
            'name' => 'KYC Client',
            'phone' => '8888888888',
        ]);

        $token = 'test_token_' . uniqid();
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_' . $token, $user->id, now()->addDays(90));

        // 1. Index KYC before submission
        $indexResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/kyc');

        $indexResponse->assertOk()
            ->assertJsonPath('data.has_kyc', false)
            ->assertJsonPath('data.status', 'not_submitted');

        // 2. Create KYC via POST /api/client/kyc with documents
        $panDoc = UploadedFile::fake()->image('pan_card.jpg');
        $aadhaarFront = UploadedFile::fake()->image('aadhaar_front.jpg');

        $createResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->post('/api/client/kyc', [
                'fullName' => 'KYC Client Full',
                'pan' => 'ABCDE1234F',
                'aadhaar' => '123456789012',
                'dob' => '1995-05-15',
                'gender' => 'Male',
                'fatherName' => 'Father Name',
                'address' => 'Plot 42, Civil Lines',
                'city' => 'Bhopal',
                'state' => 'Madhya Pradesh',
                'pincode' => '462001',
                'occupation' => 'Salaried',
                'incomeRange' => '5-10 Lakhs',
                'panDoc' => $panDoc,
                'aadhaarFront' => $aadhaarFront,
            ], ['Accept' => 'application/json']);

        $createResponse->assertOk()
            ->assertJsonPath('data.kyc.pan_number', 'ABCDE1234F')
            ->assertJsonPath('data.kyc.verification_status', 'pending');

        $this->assertDatabaseHas('kyc_profiles', [
            'user_id' => $user->id,
            'pan_number' => 'ABCDE1234F',
            'city' => 'Bhopal',
        ]);

        // 3. Index KYC after submission
        $indexResponse2 = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/kyc');

        $indexResponse2->assertOk()
            ->assertJsonPath('data.has_kyc', true)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.documents.pan_document', fn ($doc) => !empty($doc));

        // 4. Update KYC via POST /api/client/kyc/update
        $updateResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/client/kyc/update', [
                'city' => 'Indore',
                'pincode' => '452001',
            ]);

        $updateResponse->assertOk()
            ->assertJsonPath('data.kyc.city', 'Indore')
            ->assertJsonPath('data.kyc.pincode', '452001');

        $this->assertDatabaseHas('kyc_profiles', [
            'user_id' => $user->id,
            'city' => 'Indore',
            'pincode' => '452001',
        ]);

        // 5. Secure document streaming
        $docResponse = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->get('/api/client/kyc/document/pan');

        $docResponse->assertOk();
    }

    public function test_verified_kyc_cannot_be_updated_or_overwritten(): void
    {
        $user = User::factory()->create(['email' => 'verified_client@moneyara.com']);
        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'pan_number' => 'ABCDE1234F',
            'verification_status' => 'verified',
            'verified_at' => now(),
            'declaration_accepted' => true,
        ]);

        $token = 'test_token_' . uniqid();
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_' . $token, $user->id, now()->addDays(90));

        $response = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/client/kyc/update', [
                'city' => 'New City',
            ]);

        $response->assertStatus(403);
    }

    public function test_flutter_kyc_complete_admin_approval_and_under_review_flow(): void
    {
        // 1. Client registers / logs in
        $user = User::factory()->create([
            'email' => 'amit_flutter@example.com',
            'name' => 'Amit Sharma',
            'phone' => '9826012345',
            'status' => 'active',
        ]);
        $token = 'flutter_client_token_' . uniqid();
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_' . $token, $user->id, now()->addDays(90));

        // Step 1: Initial KYC check before submission
        $check1 = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/kyc');
        $check1->assertOk()
            ->assertJsonPath('data.has_kyc', false)
            ->assertJsonPath('data.status', 'not_submitted')
            ->assertJsonPath('data.status_label', 'Not Done')
            ->assertJsonPath('data.is_under_review', false)
            ->assertJsonPath('data.can_submit', true);

        // Step 2: Client submits KYC from Flutter
        $panDoc = UploadedFile::fake()->image('pan.jpg');
        $aadhaarFront = UploadedFile::fake()->image('aadhaar.jpg');

        $submitRes = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->post('/api/client/kyc', [
                'fullName' => 'Amit Sharma',
                'pan' => 'ABCDE1234F',
                'aadhaar' => '987654321098',
                'dob' => '1996-08-20',
                'gender' => 'Male',
                'maritalStatus' => 'Single',
                'address' => '123 Market Road',
                'city' => 'Indore',
                'state' => 'Madhya Pradesh',
                'pincode' => '452001',
                'occupation' => 'Business',
                'incomeRange' => '₹10 Lakhs - ₹25 Lakhs',
                'experience' => '3 - 5 Years',
                'panDoc' => $panDoc,
                'aadhaarFront' => $aadhaarFront,
            ], ['Accept' => 'application/json']);

        $submitRes->assertOk()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.status_key', 'under_review')
            ->assertJsonPath('data.status_label', 'Under Review')
            ->assertJsonPath('data.is_under_review', true)
            ->assertJsonPath('data.can_submit', false)
            ->assertJsonPath('data.progress_percent', 50)
            ->assertJsonPath('data.reference_id', fn ($ref) => str_starts_with($ref, 'MV-KYC-'));

        $kyc = KycProfile::where('user_id', $user->id)->first();
        $this->assertNotNull($kyc);
        $this->assertEquals('pending', $kyc->verification_status);

        // Step 3: Client checks KYC status via GET /api/client/kyc and alias /api/client/kyc/status
        $check2 = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/kyc');
        $check2->assertOk()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.status_key', 'under_review')
            ->assertJsonPath('data.status_label', 'Under Review')
            ->assertJsonPath('data.is_under_review', true)
            ->assertJsonPath('data.can_submit', false);

        $checkAlias = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/kyc/status');
        $checkAlias->assertOk()
            ->assertJsonPath('data.is_under_review', true)
            ->assertJsonPath('data.status_label', 'Under Review');

        // Step 4: Client tries to submit again while under review -> blocked with 403
        $blockedSubmit = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->post('/api/client/kyc', [
                'fullName' => 'Amit Sharma Duplicate',
                'pan' => 'ABCDE1234F',
            ], ['Accept' => 'application/json']);
        $blockedSubmit->assertStatus(403)
            ->assertJsonPath('message', 'Your KYC verification is currently under review. Form details cannot be edited until reviewed.');

        // Step 5: Admin Approves the KYC application
        $admin = Admin::create([
            'name' => 'KYC Super Admin',
            'email' => 'kyc-super-admin@example.com',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);
        $acceptRes = $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/kyc-profiles/{$kyc->uuid}/accept", [
                'admin_remarks' => 'All documents verified and approved under SEBI compliance.',
            ]);
        $acceptRes->assertOk();

        // Step 6: Client checks KYC via Flutter API after Admin Approval
        $checkApproved = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/kyc');
        $checkApproved->assertOk()
            ->assertJsonPath('data.status', 'verified')
            ->assertJsonPath('data.status_key', 'approved')
            ->assertJsonPath('data.status_label', 'Verified')
            ->assertJsonPath('data.is_under_review', false)
            ->assertJsonPath('data.is_approved', true)
            ->assertJsonPath('data.is_verified', true)
            ->assertJsonPath('data.progress_percent', 100);

        // Step 7: Approved KYC is locked from updates under SEBI rules
        $blockedUpdate = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/client/kyc/update', ['city' => 'Mumbai']);
        $blockedUpdate->assertStatus(403);
    }

    public function test_flutter_kyc_admin_rejection_and_resubmission_flow(): void
    {
        $user = User::factory()->create([
            'email' => 'reject_test@example.com',
            'name' => 'Kunal Verma',
            'phone' => '9988776655',
        ]);
        $token = 'flutter_reject_token_' . uniqid();
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_' . $token, $user->id, now()->addDays(90));

        // Submit KYC
        $panDoc = UploadedFile::fake()->image('pan.jpg');
        $this->withHeader('Authorization', 'Bearer ' . $token)
            ->post('/api/client/kyc', [
                'fullName' => 'Kunal Verma',
                'pan' => 'XYZPA9999K',
                'dob' => '1998-01-01',
                'panDoc' => $panDoc,
            ], ['Accept' => 'application/json']);

        $kyc = KycProfile::where('user_id', $user->id)->first();
        $this->assertEquals('pending', $kyc->verification_status);

        // Admin rejects with clear reason
        $admin = Admin::create([
            'name' => 'KYC Super Admin',
            'email' => 'kyc-rejection-admin@example.com',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);
        $rejectRes = $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/kyc-profiles/{$kyc->uuid}/reject", [
                'rejection_reason' => 'PAN card image is blurred. Please upload a clear photo.',
            ]);
        $rejectRes->assertOk();

        // Client checks KYC in Flutter API
        $checkRejected = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/kyc');
        $checkRejected->assertOk()
            ->assertJsonPath('data.status', 'rejected')
            ->assertJsonPath('data.status_key', 'rejected')
            ->assertJsonPath('data.status_label', 'Action Required')
            ->assertJsonPath('data.is_rejected', true)
            ->assertJsonPath('data.is_under_review', false)
            ->assertJsonPath('data.can_resubmit', true)
            ->assertJsonPath('data.rejection_reason', 'PAN card image is blurred. Please upload a clear photo.');

        // Client resubmits updated clear document via Flutter API
        $clearPan = UploadedFile::fake()->image('clear_pan.jpg');
        $resubmitRes = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->post('/api/client/kyc', [
                'fullName' => 'Kunal Verma',
                'pan' => 'XYZPA9999K',
                'panDoc' => $clearPan,
            ], ['Accept' => 'application/json']);

        $resubmitRes->assertOk()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.status_key', 'under_review')
            ->assertJsonPath('data.status_label', 'Under Review')
            ->assertJsonPath('data.is_under_review', true)
            ->assertJsonPath('data.is_rejected', false);

        // Verify status in DB is now pending again
        $kyc->refresh();
        $this->assertEquals('pending', $kyc->verification_status);
        $this->assertNull($kyc->rejection_reason);
    }

    public function test_flutter_client_login_send_otp_and_verify_otp_flow(): void
    {
        $user = User::factory()->create([
            'email' => 'flutter_otp_user@example.com',
            'password' => Hash::make('password123'),
        ]);

        // 1. Passwordless send-otp
        $sendOtpRes = $this->postJson('/api/client/send-otp', [
            'email' => 'flutter_otp_user@example.com',
        ]);
        $sendOtpRes->assertOk()
            ->assertJsonPath('data.requires_otp', true)
            ->assertJsonPath('data.email', 'flutter_otp_user@example.com');

        $user->refresh();
        $this->assertNotNull($user->otp);
        $otp = $user->otp;

        // 2. Verify OTP code
        $verifyRes = $this->postJson('/api/client/verify-otp', [
            'email' => 'flutter_otp_user@example.com',
            'otp' => $otp,
        ]);

        $verifyRes->assertOk()
            ->assertJsonPath('data.email', 'flutter_otp_user@example.com')
            ->assertJsonPath('data.token_type', 'Bearer');

        $token = $verifyRes->json('data.token');
        $this->assertNotEmpty($token);

        // 3. Test resend-otp
        $resendRes = $this->postJson('/api/client/resend-otp', [
            'email' => 'flutter_otp_user@example.com',
        ]);
        $resendRes->assertOk()
            ->assertJsonPath('data.requires_otp', true);

        // 4. Test authenticated profile using the Bearer token
        $meRes = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/me');
        $meRes->assertOk()
            ->assertJsonPath('data.email', 'flutter_otp_user@example.com');
    }

    public function test_flutter_client_notifications_kyc_and_mitc_redirect_payload(): void
    {
        $user = User::factory()->create([
            'email' => 'flutter_notif_client@example.com',
            'name' => 'Vikram Malhotra',
        ]);
        $token = 'flutter_notif_token_' . uniqid();
        $user->forceFill(['remember_token' => $token])->save();
        Cache::put('client_token_' . $token, $user->id, now()->addDays(90));

        $admin = Admin::create([
            'name' => 'Compliance Officer',
            'email' => 'compliance_officer@example.com',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);

        // 1. Create KYC and Admin Approves KYC
        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Vikram Malhotra',
            'pan_number' => 'ABCDE1234F',
            'verification_status' => 'pending',
        ]);
        $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/kyc-profiles/{$kyc->uuid}/accept")
            ->assertOk();

        // 2. Create MITC and Admin Approves MITC
        $mitc = \App\Models\MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Vikram Malhotra',
            'email' => $user->email,
            'mobile' => '9876543210',
            'pan_number' => 'ABCDE1234F',
            'verification_status' => 'pending',
            'declaration_accepted_at' => now(),
        ]);
        $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/mitc-profiles/{$mitc->uuid}/accept")
            ->assertOk();

        // 3. Client fetches notifications via Flutter API
        $notifsRes = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/notifications');

        $notifsRes->assertOk()
            ->assertJsonPath('data.unread_count', 2);

        $notifications = $notifsRes->json('data.notifications');
        $this->assertCount(2, $notifications);

        // MITC notification was created latest
        $mitcNotif = collect($notifications)->firstWhere('type', 'mitc_approved');
        $this->assertNotNull($mitcNotif);
        $this->assertEquals('mitc', $mitcNotif['target']);
        $this->assertEquals('/client/mitc', $mitcNotif['link']);
        $this->assertFalse($mitcNotif['is_read']);

        // KYC notification
        $kycNotif = collect($notifications)->firstWhere('type', 'kyc_approved');
        $this->assertNotNull($kycNotif);
        $this->assertEquals('kyc', $kycNotif['target']);
        $this->assertEquals('/client/kyc', $kycNotif['link']);
        $this->assertFalse($kycNotif['is_read']);

        // 4. Client marks MITC notification as read
        $markOneRes = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson("/api/client/notifications/{$mitcNotif['id']}/read");
        $markOneRes->assertOk()
            ->assertJsonPath('data.unread_count', 1);

        // 5. Client marks all remaining notifications as read
        $markAllRes = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->postJson('/api/client/notifications/mark-all-read');
        $markAllRes->assertOk()
            ->assertJsonPath('data.unread_count', 0);

        // Verify all are read
        $finalNotifs = $this->withHeader('Authorization', 'Bearer ' . $token)
            ->getJson('/api/client/notifications');
        $finalNotifs->assertOk()
            ->assertJsonPath('data.unread_count', 0);
    }
}
