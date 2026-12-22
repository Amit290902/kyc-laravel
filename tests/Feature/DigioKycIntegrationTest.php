<?php

namespace Tests\Feature;

use App\Mail\MitcAgreementSubmittedMail;
use App\Mail\WelcomeClientMail;
use App\Models\KycProfile;
use App\Models\MitcProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DigioKycIntegrationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.digio.enabled' => true,
            'services.digio.environment' => 'sandbox',
            'services.digio.base_url' => 'https://ext.digio.in:444',
            'services.digio.client_id' => 'test_client_id',
            'services.digio.client_secret' => 'test_client_secret',
            'services.digio.template_name' => 'DIGILOCKER_AADHAAR_PAN',
            'services.digio.webhook_secret' => null,
        ]);
    }

    public function test_authenticated_client_can_initiate_digio_kyc_workflow(): void
    {
        $user = User::factory()->create([
            'name' => 'Rahul Sharma',
            'email' => 'rahul.digio@example.com',
            'phone' => '9876543210',
        ]);

        Http::fake([
            'https://ext.digio.in:444/client/kyc/v2/request/with_template' => Http::response([
                'id' => 'KID2612110001',
                'customer_identifier' => 'rahul.digio@example.com',
                'access_token' => ['id' => 'GWT2612110001'],
                'workflow_url' => 'https://ext.digio.in/#/gateway/login/KID2612110001/GWT2612110001/rahul.digio@example.com',
            ], 200),
        ]);

        $response = $this->actingAs($user, 'web')
            ->postJson('/api/client/kyc/digio/initiate');

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.digio.request_id', 'KID2612110001')
            ->assertJsonPath('data.digio.access_token', 'GWT2612110001');

        $this->assertDatabaseHas('kyc_profiles', [
            'user_id' => $user->id,
            'digio_request_id' => 'KID2612110001',
            'digio_status' => 'requested',
            'verification_status' => 'pending',
        ]);
    }

    public function test_digio_webhook_auto_approves_kyc_and_syncs_aadhaar_pan_details(): void
    {
        Storage::fake('local');

        $user = User::factory()->create([
            'name' => 'Ananya Verma',
            'email' => 'ananya.digio@example.com',
            'phone' => '9876501234',
        ]);

        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Ananya Verma',
            'email' => 'ananya.digio@example.com',
            'phone' => '9876501234',
            'digio_request_id' => 'KID2612110002',
            'digio_status' => 'requested',
            'verification_status' => 'pending',
        ]);

        $samplePhoto = base64_encode('fake-jpeg-bytes');

        Http::fake([
            'https://ext.digio.in:444/client/kyc/v2/KID2612110002/response' => Http::response([
                'id' => 'KID2612110002',
                'status' => 'approved',
                'actions' => [
                    [
                        'type' => 'DIGILOCKER',
                        'details' => [
                            'aadhaar' => [
                                'name' => 'Ananya Verma',
                                'dob' => '1996-05-14',
                                'gender' => 'F',
                                'id_number' => 'XXXXXXXX1234',
                                'image' => $samplePhoto,
                                'current_address' => [
                                    'house' => '42',
                                    'street' => 'MG Road',
                                    'locality' => 'Indore',
                                    'dist' => 'Indore',
                                    'state' => 'Madhya Pradesh',
                                    'pc' => '452001',
                                ],
                            ],
                            'pan' => [
                                'id_number' => 'ABCDE1234F',
                            ],
                        ],
                    ],
                ],
            ], 200),
        ]);

        $response = $this->postJson('/api/digio/webhook', [
            'entity' => 'DIGILOCKER_REQUEST',
            'event' => 'KYC_REQUEST_COMPLETED',
            'payload' => [
                'id' => 'KID2612110002',
                'status' => 'success',
            ],
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('status', 'processed')
            ->assertJsonPath('verification_status', 'verified');

        $kyc->refresh();

        $this->assertSame('verified', $kyc->verification_status);
        $this->assertSame('completed', $kyc->digio_status);
        $this->assertNotNull($kyc->verified_at);
        $this->assertNotNull($kyc->digio_verified_at);
        $this->assertSame('ABCDE1234F', $kyc->pan_number);
        $this->assertSame('1234', $kyc->aadhaar_last_four);
        $this->assertSame('Indore', $kyc->city);
        $this->assertSame('452001', $kyc->pincode);
        $this->assertNotNull($kyc->aadhaar_photo_path);
        Storage::disk('local')->assertExists($kyc->aadhaar_photo_path);
    }

    public function test_digio_webhook_enforces_hmac_signature_when_secret_is_configured(): void
    {
        config(['services.digio.webhook_secret' => 'super_secret_key']);

        $payload = json_encode([
            'event' => 'KYC_REQUEST_COMPLETED',
            'payload' => ['id' => 'KID_UNKNOWN'],
        ]);

        $invalid = $this->call(
            'POST',
            '/api/digio/webhook',
            [],
            [],
            [],
            ['CONTENT_TYPE' => 'application/json', 'HTTP_X_DIGIO_CHECKSUM' => 'wrong_sig'],
            $payload
        );
        $invalid->assertStatus(401);

        $validSig = hash_hmac('sha256', $payload, 'super_secret_key');
        $valid = $this->call(
            'POST',
            '/api/digio/webhook',
            [],
            [],
            [],
            ['CONTENT_TYPE' => 'application/json', 'HTTP_X_DIGIO_CHECKSUM' => $validSig],
            $payload
        );
        $valid->assertStatus(200);
    }

    public function test_combined_kyc_and_mitc_submission_creates_both_records_and_initiates_digio(): void
    {
        Storage::fake('local');

        $user = User::factory()->create([
            'name' => 'Vikram Patel',
            'email' => 'vikram.combo@example.com',
            'phone' => '9876543299',
        ]);

        Http::fake([
            'https://ext.digio.in:444/client/kyc/v2/request/with_template' => Http::response([
                'id' => 'KID2612110099',
                'access_token' => ['id' => 'GWT2612110099'],
                'workflow_url' => 'https://ext.digio.in/#/gateway/login/KID2612110099/GWT2612110099/vikram.combo@example.com',
            ], 200),
        ]);

        $response = $this->actingAs($user, 'web')->post('/api/client/submit-kyc', [
            'fullName' => 'Vikram Patel',
            'email' => 'vikram.combo@example.com',
            'mobile' => '9876543299',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'dob' => '1992-08-15',
            'address' => '123 Market Street, Indore',
            'panDoc' => UploadedFile::fake()->image('pan.jpg'),
            'aadhaarFront' => UploadedFile::fake()->image('aadhaar_front.jpg'),
            'declaration4' => '1',
            'mitc_accepted' => '1',
            'signature' => UploadedFile::fake()->image('signature.png'),
        ], ['Accept' => 'application/json']);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.mitc_created', true)
            ->assertJsonPath('data.digio.request_id', 'KID2612110099');

        $this->assertDatabaseHas('kyc_profiles', [
            'user_id' => $user->id,
            'digio_request_id' => 'KID2612110099',
        ]);

        $this->assertDatabaseHas('mitc_profiles', [
            'user_id' => $user->id,
            'pan_number' => 'ABCDE1234F',
            'agreement_preview_accepted' => 1,
            'privacy_policy_accepted' => 1,
        ]);

        $mitc = MitcProfile::where('user_id', $user->id)->first();
        $this->assertNotNull($mitc?->signature_image);
        Storage::disk('local')->assertExists($mitc->signature_image);
    }

    public function test_public_web_kyc_route_creates_both_kyc_and_mitc_records(): void
    {
        Storage::fake('local');
        config(['services.digio.enabled' => false]);

        $response = $this->postJson('/kyc', [
            'fullName' => 'Test Web Person',
            'email' => 'webperson@example.com',
            'mobile' => '9876543211',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'dob' => '1993-04-10',
            'address1' => '100 MG Road, Indore',
            'panDoc' => UploadedFile::fake()->image('pan.jpg'),
            'aadhaarFront' => UploadedFile::fake()->image('aadhaar.jpg'),
            'declaration4' => '1',
            'signature' => UploadedFile::fake()->image('signature.png'),
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('mitc_created', true);

        $this->assertDatabaseHas('kyc_profiles', [
            'email' => 'webperson@example.com',
            'full_name' => 'Test Web Person',
        ]);

        $this->assertDatabaseHas('mitc_profiles', [
            'email' => 'webperson@example.com',
            'full_name' => 'Test Web Person',
            'agreement_preview_accepted' => 1,
        ]);

        $kyc = KycProfile::where('email', 'webperson@example.com')->first();
        $this->assertNotNull($kyc?->signature_image);
        Storage::disk('local')->assertExists($kyc->signature_image);
    }

    public function test_rejected_kyc_resubmit_reuses_saved_signature_and_skips_existing_active_mitc(): void
    {
        Storage::fake('local');
        config(['services.digio.enabled' => false]);

        $user = User::factory()->create([
            'name' => 'Resubmit User',
            'email' => 'resubmit.sig@example.com',
            'phone' => '9876543288',
        ]);

        Storage::disk('local')->put('kyc-docs/saved_sig.png', 'fake-sig-bytes');
        Storage::disk('local')->put('kyc-docs/saved_pan.jpg', 'fake-pan-bytes');
        Storage::disk('local')->put('kyc-docs/saved_aadhaar.jpg', 'fake-aadhaar-bytes');

        $kyc = KycProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Resubmit User',
            'email' => 'resubmit.sig@example.com',
            'phone' => '9876543288',
            'pan_document' => 'kyc-docs/saved_pan.jpg',
            'aadhaar_front_image' => 'kyc-docs/saved_aadhaar.jpg',
            'signature_image' => 'kyc-docs/saved_sig.png',
            'verification_status' => 'rejected',
            'rejection_reason' => 'Blurry PAN',
        ]);

        // Pre-existing active MITC should NOT be overwritten or duplicated
        $existingMitc = MitcProfile::create([
            'user_id' => $user->id,
            'full_name' => 'Resubmit User',
            'mobile' => '9876543288',
            'email' => 'resubmit.sig@example.com',
            'pan_number' => 'ABCDE1234F',
            'address' => 'Original Address',
            'signature_image' => 'mitc-docs/original_sig.png',
            'agreement_preview_accepted' => true,
            'privacy_policy_accepted' => true,
            'verification_status' => 'verified',
        ]);

        $response = $this->actingAs($user, 'web')->post('/api/client/submit-kyc', [
            'fullName' => 'Resubmit User',
            'email' => 'resubmit.sig@example.com',
            'mobile' => '9876543288',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'dob' => '1992-08-15',
            'address' => 'Updated Address',
            'declaration4' => '1',
            'mitc_accepted' => '1',
        ], ['Accept' => 'application/json']);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.profile.has_signature', true);

        $kyc->refresh();
        $this->assertSame('kyc-docs/saved_sig.png', $kyc->signature_image);
        $this->assertSame(1, MitcProfile::where('user_id', $user->id)->count());
        $existingMitc->refresh();
        $this->assertSame('Original Address', $existingMitc->address);
        $this->assertSame('verified', $existingMitc->verification_status);
    }

    public function test_new_user_kyc_with_mitc_sends_welcome_pdf_to_client_and_admin_copy_to_info_email(): void
    {
        Mail::fake();
        Storage::fake('local');
        Storage::fake('public');
        config(['services.digio.enabled' => false]);

        $response = $this->postJson('/kyc', [
            'fullName' => 'Mail Test Client',
            'email' => 'mailclient@example.com',
            'mobile' => '9876543277',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'dob' => '1994-06-15',
            'address1' => '55 Vijay Nagar, Indore',
            'panDoc' => UploadedFile::fake()->image('pan.jpg'),
            'aadhaarFront' => UploadedFile::fake()->image('aadhaar.jpg'),
            'declaration4' => '1',
            'signature' => UploadedFile::fake()->image('signature.png'),
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('success', true)
            ->assertJsonPath('mitc_created', true);

        Mail::assertSent(WelcomeClientMail::class, function (WelcomeClientMail $mail) {
            return $mail->hasTo('mailclient@example.com')
                && ! empty($mail->agreementPdfPath)
                && count($mail->attachments()) === 1;
        });

        Mail::assertSent(MitcAgreementSubmittedMail::class, function (MitcAgreementSubmittedMail $mail) {
            return $mail->hasTo('info@moneyararesearch.in')
                && $mail->forAdmin === true
                && $mail->clientEmail === 'mailclient@example.com'
                && count($mail->attachments()) === 1;
        });
    }
}
