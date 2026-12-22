<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Contracts\Encryption\Encrypter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class KycCsrfProtectionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
    }

    /**
     * Test 1: GET /kyc loads successfully and includes CSRF meta tag and form token.
     */
    public function test_kyc_page_renders_with_csrf_token(): void
    {
        $response = $this->get('/kyc');

        $response->assertStatus(200);
        $response->assertSee('name="_token"', false);
        $response->assertSee(route('kyc.submit'), false);
    }

    /**
     * Test 2: POST /kyc allows seamless onboarding submission even across session regenerations / transitions.
     */
    public function test_kyc_submission_succeeds_without_csrf_mismatch(): void
    {
        $response = $this->post('/kyc', [
            'fullName' => 'Test User',
            'email' => 'test.onboarding@example.com',
            'mobile' => '9876543210',
            'dob' => '1995-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ], [
            'Accept' => 'application/json',
            'X-Requested-With' => 'XMLHttpRequest',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'applicantName' => 'Test User',
        ]);
    }

    /**
     * Test 3: POST /kyc succeeds with matching session CSRF token.
     */
    public function test_kyc_submission_succeeds_with_valid_csrf_token(): void
    {
        $sessionToken = 'valid-matching-token-1234567890123456789';
        $this->withSession(['_token' => $sessionToken]);

        $response = $this->post('/kyc', [
            '_token' => $sessionToken,
            'fullName' => 'Rohan Sharma',
            'email' => 'rohan.sharma@example.com',
            'mobile' => '9876543210',
            'dob' => '1995-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ], [
            'Accept' => 'application/json',
            'X-Requested-With' => 'XMLHttpRequest',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'applicantName' => 'Rohan Sharma',
        ]);

        $this->assertDatabaseHas('kyc_profiles', [
            'email' => 'rohan.sharma@example.com',
            'pan_number' => 'ABCDE1234F',
        ]);
    }

    /**
     * Test 4: POST /kyc accepts X-CSRF-TOKEN header matching the session.
     */
    public function test_kyc_submission_succeeds_with_csrf_header(): void
    {
        $sessionToken = 'header-token-1234567890123456789012345';
        $this->withSession(['_token' => $sessionToken]);

        $response = $this->post('/kyc', [
            'fullName' => 'Sunil Gupta',
            'email' => 'sunil.gupta@example.com',
            'mobile' => '9876500001',
            'dob' => '1990-06-15',
        ], [
            'Accept' => 'application/json',
            'X-Requested-With' => 'XMLHttpRequest',
            'X-CSRF-TOKEN' => $sessionToken,
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'applicantName' => 'Sunil Gupta',
        ]);
    }

    /**
     * Test 5: DeduplicateSessionCookies resolves duplicate cookies and preserves active session.
     */
    public function test_duplicate_session_cookies_are_deduplicated_to_active_session(): void
    {
        $encrypter = app(Encrypter::class);

        // Create an active session in the database
        $validSessionId = 'activeValidSessionId12345678901234567890';
        $sessionToken = 'active-csrf-token-12345678901234567890';

        DB::table('sessions')->insert([
            'id' => $validSessionId,
            'user_id' => null,
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
            'payload' => base64_encode(serialize([
                '_token' => $sessionToken,
                '_flash' => ['old' => [], 'new' => []],
            ])),
            'last_activity' => time(),
        ]);

        $encryptedValid = $encrypter->encrypt($validSessionId, false);
        $encryptedStale = $encrypter->encrypt('nonExistentStaleSessionId123456789012', false);

        // Simulate browser sending duplicate cookies: stale first, valid second
        $cookieHeader = "laravel_session=" . urlencode($encryptedStale) . "; laravel_session=" . urlencode($encryptedValid);

        $response = $this->withServerVariables([
            'HTTP_COOKIE' => $cookieHeader,
            'HTTP_ACCEPT' => 'application/json',
            'HTTP_X_REQUESTED_WITH' => 'XMLHttpRequest',
        ])->post('/kyc', [
            '_token' => $sessionToken,
            'fullName' => 'Amit Kumar',
            'email' => 'amit.kumar@example.com',
            'mobile' => '9811122233',
            'dob' => '1992-04-10',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'applicantName' => 'Amit Kumar',
        ]);
    }

    /**
     * Test 6: KYC file uploads work through POST /kyc.
     */
    public function test_kyc_file_uploads_work_with_valid_session(): void
    {
        $sessionToken = 'file-upload-token-12345678901234567890';
        $this->withSession(['_token' => $sessionToken]);

        $panFile = UploadedFile::fake()->create('pan.jpg', 500, 'image/jpeg');
        $aadhaarFront = UploadedFile::fake()->create('aadhaar_front.png', 500, 'image/png');

        $response = $this->post('/kyc', [
            '_token' => $sessionToken,
            'fullName' => 'Priya Patel',
            'email' => 'priya.patel@example.com',
            'mobile' => '9877788899',
            'dob' => '1993-08-20',
            'pan' => 'ABCDE9999Z',
            'panDoc' => $panFile,
            'aadhaarFront' => $aadhaarFront,
        ], [
            'Accept' => 'application/json',
            'X-Requested-With' => 'XMLHttpRequest',
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'applicantName' => 'Priya Patel',
        ]);

        $profile = \App\Models\KycProfile::where('email', 'priya.patel@example.com')->first();
        $this->assertNotNull($profile);
        $this->assertNotNull($profile->pan_document);
        $this->assertNotNull($profile->aadhaar_front_image);
    }

    /**
     * Test 7: /api/client/csrf returns a fresh CSRF token.
     */
    public function test_client_csrf_endpoint_returns_token(): void
    {
        $response = $this->getJson('/api/client/csrf');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'success',
            'data' => ['token'],
        ]);
        $this->assertTrue($response->json('success'));
        $this->assertNotEmpty($response->json('data.token'));
    }

    /**
     * Test 8: MITC submission route remains untouched and working.
     */
    public function test_mitc_submission_remains_functional(): void
    {
        $signatureFile = UploadedFile::fake()->create('sig.png', 200, 'image/png');

        $response = $this->postJson('/api/website/mitc', [
            'fullName' => 'MITC Client',
            'email' => 'mitc.client@example.com',
            'mobile' => '9898989898',
            'fatherName' => 'Father Client',
            'dob' => '1990-01-01',
            'pan' => 'XYZPA1234K',
            'address' => 'Sample Street, Delhi',
            'signature' => $signatureFile,
            'agreement_preview' => '1',
            'privacy_policy' => '1',
            'declaration1' => '1',
            'declaration2' => '1',
            'declaration3' => '1',
        ]);

        $response->assertStatus(201);
        $response->assertJson([
            'success' => true,
            'applicantName' => 'MITC Client',
        ]);
    }
}
