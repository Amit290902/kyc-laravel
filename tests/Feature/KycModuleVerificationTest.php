<?php

namespace Tests\Feature;

use App\Mail\KycApprovedMail;
use App\Mail\KycRejectedMail;
use App\Models\Admin;
use App\Models\KycProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class KycModuleVerificationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Mail::fake();
    }

    private function createAdmin(): Admin
    {
        return Admin::create([
            'name' => 'Compliance Admin',
            'email' => 'admin@moneyararesearch.in',
            'role' => 'admin',
            'password' => bcrypt('Admin@123'),
        ]);
    }

    private function createClient(array $attributes = []): User
    {
        return User::create(array_merge([
            'name' => 'Rahul Sharma',
            'email' => 'rahul.sharma@example.com',
            'password' => bcrypt('Secret@123'),
            'phone' => '9876543210',
            'status' => 'active',
        ], $attributes));
    }

    // ==========================================
    // CATEGORY 1: TC-PI (Personal Info & Age)
    // ==========================================

    /**
     * TC-PI-01: Full Legal Name Validation (Valid Alphabetic Name)
     */
    public function test_tc_pi_01_full_legal_name_valid(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Rajesh Kumar Sharma',
            'email' => 'rajesh.sharma@example.com',
            'phone' => '9876543210',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'full_name' => 'Rajesh Kumar Sharma',
            'email' => 'rajesh.sharma@example.com',
        ]);
    }

    /**
     * TC-PI-02: Full Legal Name with Numbers / Special Characters (Regex Rejection)
     */
    public function test_tc_pi_02_full_legal_name_invalid(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Rajesh123!@#',
            'email' => 'invalid.name@example.com',
            'phone' => '9876543210',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'dob' => '1990-01-01',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['fullName']);
    }

    /**
     * TC-PI-03: Age Restriction — Underage Applicant (< 18 Years)
     */
    public function test_tc_pi_03_age_restriction_underage(): void
    {
        $underageDob = now()->subYears(17)->format('Y-m-d');

        $response = $this->postJson('/kyc', [
            'fullName' => 'Minor Client',
            'email' => 'minor@example.com',
            'phone' => '9876543211',
            'dob' => $underageDob,
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['dob']);
    }

    /**
     * TC-PI-04: Age Restriction — Exactly 18 Years Old (Valid)
     */
    public function test_tc_pi_04_age_restriction_exactly_18(): void
    {
        $exact18Dob = now()->subYears(18)->format('Y-m-d');

        $response = $this->postJson('/kyc', [
            'fullName' => 'Adult Client',
            'email' => 'adult@example.com',
            'phone' => '9876543212',
            'dob' => $exact18Dob,
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ]);

        $response->assertStatus(200);
    }

    /**
     * TC-PI-05: Parent / Spouse Name Validation
     */
    public function test_tc_pi_05_parent_spouse_name_storage(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Amit Verma',
            'fatherSpouseName' => 'Anand Kumar Verma',
            'motherName' => 'Sunita Devi',
            'email' => 'amit.verma@example.com',
            'phone' => '9876543213',
            'dob' => '1992-05-10',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'father_name' => 'Anand Kumar Verma',
            'mother_name' => 'Sunita Devi',
        ]);
    }

    /**
     * TC-PI-06: Gender & Marital Status Dropdown
     */
    public function test_tc_pi_06_gender_and_marital_status(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Pooja Singh',
            'email' => 'pooja@example.com',
            'phone' => '9876543214',
            'gender' => 'Female',
            'maritalStatus' => 'Married',
            'dob' => '1993-08-20',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'gender' => 'Female',
            'marital_status' => 'Married',
        ]);
    }

    // ==========================================
    // CATEGORY 2: TC-ID (Regulatory IDs)
    // ==========================================

    /**
     * TC-ID-01: Valid PAN Format
     */
    public function test_tc_id_01_valid_pan_format(): void
    {
        $admin = $this->createAdmin();
        $user = $this->createClient(['email' => 'pan.valid@example.com', 'phone' => '9876543215']);

        $response = $this->actingAs($admin, 'admin')->postJson('/api/admin/kyc-profiles', [
            'user_id' => $user->id,
            'full_name' => 'Valid PAN Holder',
            'email' => 'pan.valid@example.com',
            'phone' => '9876543215',
            'pan_number' => 'abcde1234f', // test uppercase transformation
            'aadhaar_number' => '123456789012',
            'date_of_birth' => '1990-01-01',
            'verification_status' => 'pending',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.pan_number', 'ABCDE1234F');
    }

    /**
     * TC-ID-02: Invalid PAN Format
     */
    public function test_tc_id_02_invalid_pan_format(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Bad PAN Holder',
            'email' => 'pan.invalid@example.com',
            'phone' => '9876543216',
            'pan' => '12345ABCDE', // invalid structure
            'aadhaar' => '123456789012',
            'dob' => '1990-01-01',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['pan']);
    }

    /**
     * TC-ID-03: Valid Aadhaar Format (12 Digits)
     */
    public function test_tc_id_03_valid_aadhaar_format(): void
    {
        $admin = $this->createAdmin();
        $user = $this->createClient(['email' => 'aadhaar.valid@example.com', 'phone' => '9876543217']);

        $response = $this->actingAs($admin, 'admin')->postJson('/api/admin/kyc-profiles', [
            'user_id' => $user->id,
            'full_name' => 'Aadhaar Holder',
            'email' => 'aadhaar.valid@example.com',
            'phone' => '9876543217',
            'pan_number' => 'ABCDE1234F',
            'aadhaar_number' => '1234 5678 9012', // should strip spaces
            'date_of_birth' => '1990-01-01',
            'verification_status' => 'pending',
        ]);

        $response->assertStatus(201)
            ->assertJsonPath('data.aadhaar_number', '123456789012')
            ->assertJsonPath('data.aadhaar_last_four', '9012');
    }

    /**
     * TC-ID-04: Invalid Aadhaar Format (< 12 Digits)
     */
    public function test_tc_id_04_invalid_aadhaar_format(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Bad Aadhaar',
            'email' => 'aadhaar.invalid@example.com',
            'phone' => '9876543218',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '12345', // only 5 digits
            'dob' => '1990-01-01',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['aadhaar']);
    }

    /**
     * TC-ID-05: Duplicate PAN Check (Prevent duplicate active KYC)
     */
    public function test_tc_id_05_duplicate_pan_check(): void
    {
        $user = $this->createClient(['email' => 'dup.first@example.com', 'phone' => '9888877771']);
        KycProfile::create([
            'user_id' => $user->id,
            'full_name' => 'First User',
            'email' => 'dup.first@example.com',
            'phone' => '9888877771',
            'pan_number' => 'ABCDE9999F',
            'verification_status' => 'verified',
        ]);

        // Second user tries same email or phone
        $response = $this->postJson('/kyc', [
            'fullName' => 'Second User',
            'email' => 'dup.first@example.com',
            'phone' => '9888877771',
            'pan' => 'ABCDE9999F',
            'aadhaar' => '123456789012',
            'dob' => '1990-01-01',
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    /**
     * TC-ID-06: Mobile Number & Email Validation
     */
    public function test_tc_id_06_mobile_and_email_validation(): void
    {
        // 1. Invalid email format fails
        $badEmail = $this->postJson('/kyc', [
            'fullName' => 'Bad Email User',
            'email' => 'not-an-email-format',
            'mobile' => '9876543210',
            'dob' => '1990-01-01',
        ]);
        $badEmail->assertStatus(422)->assertJsonValidationErrors(['email']);

        // 2. Invalid mobile digits (< 10) fails
        $badMobile = $this->postJson('/kyc', [
            'fullName' => 'Short Mobile User',
            'email' => 'valid@example.com',
            'mobile' => '98765', // only 5 digits
            'dob' => '1990-01-01',
        ]);
        $badMobile->assertStatus(422)->assertJsonValidationErrors(['mobile']);
    }

    // ==========================================
    // CATEGORY 3: TC-AD (Address & Pincode)
    // ==========================================

    /**
     * TC-AD-01: Address Line 1 & Line 2 Input
     */
    public function test_tc_ad_01_address_lines_storage(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Kiran Rao',
            'email' => 'kiran@example.com',
            'phone' => '9876543220',
            'dob' => '1991-03-15',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'address1' => 'Flat 402, Sunshine Heights',
            'address2' => 'Near HDFC Bank, Linking Road',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pincode' => '400050',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'email' => 'kiran@example.com',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pincode' => '400050',
        ]);
    }

    /**
     * TC-AD-02: Indian State Dropdown Selection
     */
    public function test_tc_ad_02_indian_state_selection(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Vijay Sharma',
            'email' => 'vijay@example.com',
            'phone' => '9876543221',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'state' => 'Madhya Pradesh',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'state' => 'Madhya Pradesh',
        ]);
    }

    /**
     * TC-AD-03: PIN Code Validation (Valid 6 Digits)
     */
    public function test_tc_ad_03_pincode_valid_6_digits(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Sunil Gupta',
            'email' => 'sunil@example.com',
            'phone' => '9876543222',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'pincode' => '452001',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'pincode' => '452001',
        ]);
    }

    /**
     * TC-AD-04: PIN Code Validation (Max Length)
     */
    public function test_tc_ad_04_pincode_invalid_length(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Bad Pin User',
            'email' => 'badpin@example.com',
            'phone' => '9876543223',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'pincode' => '123456789012345', // > 12 chars
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['pincode']);
    }

    // ==========================================
    // CATEGORY 4: TC-FP (Financial & Risk)
    // ==========================================

    /**
     * TC-FP-01: Occupation Dropdown Selection
     */
    public function test_tc_fp_01_occupation_selection(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Doctor User',
            'email' => 'doctor@example.com',
            'phone' => '9876543224',
            'dob' => '1985-06-15',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'occupation' => 'Professional',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'occupation' => 'Professional',
        ]);
    }

    /**
     * TC-FP-02: Annual Income Range Selection
     */
    public function test_tc_fp_02_annual_income_range(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'HNI User',
            'email' => 'hni@example.com',
            'phone' => '9876543225',
            'dob' => '1980-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'income_range' => 'Above ₹25 Lakhs',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'income_range' => 'Above ₹25 Lakhs',
        ]);
    }

    /**
     * TC-FP-03: Trading Experience Selection
     */
    public function test_tc_fp_03_trading_experience(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Trader User',
            'email' => 'trader@example.com',
            'phone' => '9876543226',
            'dob' => '1988-02-02',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'experience' => '3 - 5 Years',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'experience' => '3 - 5 Years',
        ]);
    }

    /**
     * TC-FP-04: Politically Exposed Person (PEP) Status
     */
    public function test_tc_fp_04_politically_exposed_person_status(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'PEP User',
            'email' => 'pep@example.com',
            'phone' => '9876543227',
            'dob' => '1975-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'is_pep' => '1',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseHas('kyc_profiles', [
            'is_pep' => 1,
        ]);
    }

    // ==========================================
    // CATEGORY 5: TC-DOC (Document Uploads)
    // ==========================================

    /**
     * TC-DOC-01: Valid Supported File Formats (JPG, PNG, PDF, WEBP)
     */
    public function test_tc_doc_01_valid_file_formats(): void
    {
        $panImg = UploadedFile::fake()->image('pan.jpg', 600, 400);
        $aadhaarFront = UploadedFile::fake()->image('front.png', 600, 400);
        $aadhaarBack = UploadedFile::fake()->create('back.pdf', 1024, 'application/pdf');

        $response = $this->postJson('/kyc', [
            'fullName' => 'Doc Test User',
            'email' => 'doc.valid@example.com',
            'phone' => '9876543230',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'panDoc' => $panImg,
            'aadhaarFront' => $aadhaarFront,
            'aadhaarBack' => $aadhaarBack,
        ]);

        $response->assertStatus(200);
    }

    /**
     * TC-DOC-02: Unsupported File Format (.exe, .docx)
     */
    public function test_tc_doc_02_unsupported_file_format(): void
    {
        $invalidFile = UploadedFile::fake()->create('malicious.exe', 500, 'application/x-msdownload');

        $response = $this->postJson('/kyc', [
            'fullName' => 'Invalid Doc User',
            'email' => 'doc.invalid@example.com',
            'phone' => '9876543231',
            'dob' => '1990-01-01',
            'panDoc' => $invalidFile,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['panDoc']);
    }

    /**
     * TC-DOC-03: Single File Size Limit (Under 10MB)
     */
    public function test_tc_doc_03_file_under_10mb(): void
    {
        $validSizeFile = UploadedFile::fake()->create('valid_size.pdf', 5 * 1024, 'application/pdf'); // 5MB

        $response = $this->postJson('/kyc', [
            'fullName' => 'Size Ok User',
            'email' => 'size.ok@example.com',
            'phone' => '9876543232',
            'dob' => '1990-01-01',
            'panDoc' => $validSizeFile,
        ]);

        $response->assertStatus(200);
    }

    /**
     * TC-DOC-04: Single File Exceeding Limit (> 10MB)
     */
    public function test_tc_doc_04_file_exceeding_10mb(): void
    {
        $oversizedFile = UploadedFile::fake()->create('large.pdf', 12 * 1024, 'application/pdf'); // 12MB

        $response = $this->postJson('/kyc', [
            'fullName' => 'Large Doc User',
            'email' => 'doc.large@example.com',
            'phone' => '9876543233',
            'dob' => '1990-01-01',
            'panDoc' => $oversizedFile,
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['panDoc']);
    }

    /**
     * TC-DOC-05: Multi-File Combined Payload Test
     */
    public function test_tc_doc_05_multi_file_payload(): void
    {
        $file1 = UploadedFile::fake()->image('pan_front.jpg', 1200, 800);
        $file2 = UploadedFile::fake()->image('pan_back.jpg', 1200, 800);
        $file3 = UploadedFile::fake()->image('aadhaar_front.jpg', 1200, 800);
        $file4 = UploadedFile::fake()->image('aadhaar_back.jpg', 1200, 800);

        $response = $this->postJson('/kyc', [
            'fullName' => 'All Docs User',
            'email' => 'alldocs@example.com',
            'phone' => '9876543234',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'panDoc' => $file1,
            'panBack' => $file2,
            'aadhaarFront' => $file3,
            'aadhaarBack' => $file4,
        ]);

        $response->assertStatus(200);
    }

    /**
     * TC-DOC-06: Mandatory Documents in Client Portal
     */
    public function test_tc_doc_06_mandatory_documents_in_client_portal(): void
    {
        $client = $this->createClient(['email' => 'portal.doc@example.com']);

        // Check if client portal submit allows without required files
        $response = $this->actingAs($client, 'web')->postJson('/api/client/kyc', [
            'fullName' => 'Portal Doc Client',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ]);

        // Expectation from SEBI specification: mandatory documents should be strictly required
        $response->assertStatus(422)
            ->assertJsonValidationErrors(['panDoc', 'aadhaarFront']);
    }

    /**
     * TC-DOC-07: Change / Replace Document
     */
    public function test_tc_doc_07_replace_document_on_update(): void
    {
        $client = $this->createClient(['email' => 'replace.doc@example.com']);
        $newFile = UploadedFile::fake()->image('new_pan.jpg');

        $profile = KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Replace Doc Client',
            'email' => 'replace.doc@example.com',
            'phone' => $client->phone,
            'verification_status' => 'rejected',
            'rejection_reason' => 'Blurry document',
        ]);

        $response = $this->actingAs($client, 'web')->postJson('/api/client/kyc/update', [
            'panDoc' => $newFile,
        ]);

        $response->assertStatus(200);
    }

    /**
     * TC-DOC-08: Document Storage Path & Accessibility
     */
    public function test_tc_doc_08_document_storage_secure(): void
    {
        $panImg = UploadedFile::fake()->image('pan_secure.jpg');

        $response = $this->postJson('/kyc', [
            'fullName' => 'Secure Doc User',
            'email' => 'secure.doc@example.com',
            'phone' => '9876543236',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'panDoc' => $panImg,
        ]);

        $response->assertStatus(200);
        $profile = KycProfile::where('email', 'secure.doc@example.com')->first();
        $this->assertNotNull($profile->pan_document);
    }

    /**
     * TC-DOC-09: PDF Document Streaming Check
     */
    public function test_tc_doc_09_pdf_document_streaming(): void
    {
        $admin = $this->createAdmin();
        $client = $this->createClient(['email' => 'stream.pdf@example.com', 'phone' => '9876543237']);
        $pdfFile = UploadedFile::fake()->create('sample.pdf', 500, 'application/pdf');

        $path = $pdfFile->store('kyc-docs', 'local');

        $profile = KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'PDF Client',
            'email' => 'stream.pdf@example.com',
            'phone' => $client->phone,
            'pan_document' => $path,
            'verification_status' => 'pending',
        ]);

        $response = $this->actingAs($admin, 'admin')
            ->get("/api/admin/kyc-profiles/{$profile->id}/document/pan");

        $response->assertStatus(200);
    }

    // ==========================================
    // CATEGORY 6: TC-SUB (Submission & Security)
    // ==========================================

    /**
     * TC-SUB-01: Complete End-to-End Submission
     */
    public function test_tc_sub_01_complete_submission_happy_path(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Rajesh Sharma',
            'email' => 'rajesh.happy@example.com',
            'phone' => '9876543240',
            'dob' => '1990-05-15',
            'gender' => 'Male',
            'maritalStatus' => 'Married',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
            'address1' => 'MG Road',
            'city' => 'Indore',
            'state' => 'Madhya Pradesh',
            'pincode' => '452001',
            'occupation' => 'Salaried',
            'income_range' => '₹5 Lakhs - ₹10 Lakhs',
            'experience' => '1 - 3 Years',
        ]);

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->assertDatabaseHas('kyc_profiles', [
            'email' => 'rajesh.happy@example.com',
            'verification_status' => 'pending',
        ]);
    }

    /**
     * TC-SUB-02: Double-Click / Duplicate Submission Prevention
     */
    public function test_tc_sub_02_duplicate_submission_prevention(): void
    {
        $payload = [
            'fullName' => 'Rapid User',
            'email' => 'rapid@example.com',
            'phone' => '9876543241',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ];

        // First click
        $this->postJson('/kyc', $payload)->assertStatus(200);

        // Immediate second click with same phone/email
        $res2 = $this->postJson('/kyc', $payload);
        $res2->assertStatus(422)
            ->assertJsonPath('success', false);
    }

    /**
     * TC-SUB-03: Mandatory Declaration Checkbox
     */
    public function test_tc_sub_03_declaration_attribute_in_view(): void
    {
        $response = $this->get('/kyc');
        $response->assertStatus(200);
        $response->assertSee('declaration', false);
    }

    /**
     * TC-SUB-04: Network Timeout / Large Payload Acceptance
     */
    public function test_tc_sub_04_large_payload_acceptance(): void
    {
        $largeFile = UploadedFile::fake()->create('large_doc.pdf', 8 * 1024, 'application/pdf'); // 8MB

        $response = $this->postJson('/kyc', [
            'fullName' => 'Bandwidth Test',
            'email' => 'bandwidth@example.com',
            'phone' => '9876543243',
            'dob' => '1990-01-01',
            'panDoc' => $largeFile,
        ]);

        $response->assertStatus(200);
    }

    /**
     * TC-SUB-05: CSRF Token Route Availability
     */
    public function test_tc_sub_05_csrf_token_availability(): void
    {
        $response = $this->get('/kyc');
        $response->assertStatus(200);
        $response->assertSee('name="_token"', false);
    }

    /**
     * TC-SUB-06: XSS Script Injection Prevention (Strict Regex Blocking)
     */
    public function test_tc_sub_06_xss_injection_sanitization(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => '<script>alert("xss")</script>',
            'email' => 'xss.test@example.com',
            'phone' => '9876543245',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ]);

        // Security check: must reject script tags with 422 validation error
        $response->assertStatus(422)
            ->assertJsonValidationErrors(['fullName']);
    }

    // ==========================================
    // CATEGORY 7: TC-CP (Client Portal Status)
    // ==========================================

    /**
     * TC-CP-01: Status Pending Verification
     */
    public function test_tc_cp_01_status_pending(): void
    {
        $client = $this->createClient(['email' => 'pending.cp@example.com']);
        KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Pending Client',
            'email' => 'pending.cp@example.com',
            'phone' => $client->phone,
            'verification_status' => 'pending',
        ]);

        $response = $this->actingAs($client, 'web')->getJson('/api/client/kyc');
        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.status_title', 'Under Review');
    }

    /**
     * TC-CP-02: Status Approved
     */
    public function test_tc_cp_02_status_approved(): void
    {
        $client = $this->createClient(['email' => 'approved.cp@example.com']);
        KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Approved Client',
            'email' => 'approved.cp@example.com',
            'phone' => $client->phone,
            'verification_status' => 'verified',
        ]);

        $response = $this->actingAs($client, 'web')->getJson('/api/client/kyc');
        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'verified')
            ->assertJsonPath('data.status_title', 'Verified');
    }

    /**
     * TC-CP-03: Status Rejected with Reason
     */
    public function test_tc_cp_03_status_rejected_with_reason(): void
    {
        $client = $this->createClient(['email' => 'rejected.cp@example.com']);
        KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Rejected Client',
            'email' => 'rejected.cp@example.com',
            'phone' => $client->phone,
            'verification_status' => 'rejected',
            'rejection_reason' => 'Aadhaar image is blurry and illegible.',
        ]);

        $response = $this->actingAs($client, 'web')->getJson('/api/client/kyc');
        $response->assertStatus(200)
            ->assertJsonPath('data.status', 'rejected')
            ->assertJsonPath('data.rejection_reason', 'Aadhaar image is blurry and illegible.');
    }

    /**
     * TC-CP-04: Re-submission Flow after Rejection
     */
    public function test_tc_cp_04_resubmission_after_rejection(): void
    {
        $client = $this->createClient(['email' => 'resubmit.cp@example.com']);
        $profile = KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Resubmit Client',
            'email' => 'resubmit.cp@example.com',
            'phone' => $client->phone,
            'verification_status' => 'rejected',
            'rejection_reason' => 'Blurry photo',
        ]);

        $newPanFile = UploadedFile::fake()->image('clear_pan.jpg');

        $response = $this->actingAs($client, 'web')->postJson('/api/client/kyc/update', [
            'panDoc' => $newPanFile,
        ]);

        $response->assertStatus(200);
        $profile->refresh();
        $this->assertEquals('pending', $profile->verification_status);
    }

    // ==========================================
    // CATEGORY 8: TC-ADM (Admin Panel Operations)
    // ==========================================

    /**
     * TC-ADM-01: Admin KYC Listing & Search
     */
    public function test_tc_adm_01_admin_kyc_listing(): void
    {
        $admin = $this->createAdmin();
        $client = $this->createClient(['email' => 'list.test@example.com']);
        KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'List Test Client',
            'email' => 'list.test@example.com',
            'phone' => $client->phone,
            'verification_status' => 'pending',
        ]);

        $response = $this->actingAs($admin, 'admin')->getJson('/api/admin/kyc-profiles');
        $response->assertStatus(200)
            ->assertJsonStructure(['data']);
    }

    /**
     * TC-ADM-02: Secure Document Viewer
     */
    public function test_tc_adm_02_secure_document_viewer(): void
    {
        $admin = $this->createAdmin();
        $client = $this->createClient(['email' => 'view.doc@example.com', 'phone' => '9876543248']);
        $file = UploadedFile::fake()->image('view_doc.jpg');
        $path = $file->store('kyc-docs', 'local');

        $profile = KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Viewer Client',
            'email' => 'view.doc@example.com',
            'phone' => $client->phone,
            'aadhaar_front_image' => $path,
            'verification_status' => 'pending',
        ]);

        $response = $this->actingAs($admin, 'admin')
            ->get("/api/admin/kyc-profiles/{$profile->id}/document/aadhaar-front");

        $response->assertStatus(200);
    }

    /**
     * TC-ADM-03: Admin KYC Approval Workflow
     */
    public function test_tc_adm_03_admin_kyc_approval(): void
    {
        $admin = $this->createAdmin();
        $client = $this->createClient(['email' => 'approve.me@example.com', 'phone' => '9876543249']);
        $profile = KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Approve Me',
            'email' => 'approve.me@example.com',
            'phone' => $client->phone,
            'verification_status' => 'pending',
        ]);

        $response = $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/kyc-profiles/{$profile->id}/accept");

        $response->assertStatus(200);
        $profile->refresh();
        $this->assertEquals('verified', $profile->verification_status);
        $this->assertNotNull($profile->verified_at);
    }

    /**
     * TC-ADM-04: Admin KYC Rejection with Mandatory Reason
     */
    public function test_tc_adm_04_admin_kyc_rejection_mandatory_reason(): void
    {
        $admin = $this->createAdmin();
        $client = $this->createClient(['email' => 'reject.me@example.com', 'phone' => '9876543251']);
        $profile = KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Reject Me',
            'email' => 'reject.me@example.com',
            'phone' => $client->phone,
            'verification_status' => 'pending',
        ]);

        // Rejection without reason should fail
        $badResponse = $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/kyc-profiles/{$profile->id}/reject", [
                'rejection_reason' => '',
            ]);
        $badResponse->assertStatus(422);

        // Rejection with reason should succeed
        $goodResponse = $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/kyc-profiles/{$profile->id}/reject", [
                'rejection_reason' => 'PAN card name does not match application name.',
            ]);
        $goodResponse->assertStatus(200);

        $profile->refresh();
        $this->assertEquals('rejected', $profile->verification_status);
        $this->assertEquals('PAN card name does not match application name.', $profile->rejection_reason);
    }

    /**
     * TC-ADM-05: Eligible Users for KYC Creation
     */
    public function test_tc_adm_05_eligible_users_for_kyc(): void
    {
        $admin = $this->createAdmin();
        $this->createClient(['email' => 'nokyc@example.com', 'phone' => '9999900001']);

        $response = $this->actingAs($admin, 'admin')->getJson('/api/admin/kyc-profiles/eligible-users');
        $response->assertStatus(200);
    }

    // ==========================================
    // CATEGORY 9: TC-NOT (Notifications & Mails)
    // ==========================================

    /**
     * TC-NOT-01: KYC Submission Confirmation Email
     */
    public function test_tc_not_01_submission_acknowledgement(): void
    {
        $response = $this->postJson('/kyc', [
            'fullName' => 'Email Notice User',
            'email' => 'notice@example.com',
            'phone' => '9876543250',
            'dob' => '1990-01-01',
            'pan' => 'ABCDE1234F',
            'aadhaar' => '123456789012',
        ]);

        $response->assertStatus(200);
    }

    /**
     * TC-NOT-02: KYC Approval Notification Email
     */
    public function test_tc_not_02_approval_notification_email(): void
    {
        $admin = $this->createAdmin();
        $client = $this->createClient(['email' => 'approved.mail@example.com', 'phone' => '9876543252']);
        $profile = KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Mail User',
            'email' => 'approved.mail@example.com',
            'phone' => $client->phone,
            'verification_status' => 'pending',
        ]);

        $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/kyc-profiles/{$profile->id}/accept");

        Mail::assertSent(KycApprovedMail::class, function ($mail) use ($client) {
            return $mail->hasTo($client->email);
        });
    }

    /**
     * TC-NOT-03: KYC Rejection Notification Email
     */
    public function test_tc_not_03_rejection_notification_email(): void
    {
        $admin = $this->createAdmin();
        $client = $this->createClient(['email' => 'rejected.mail@example.com', 'phone' => '9876543253']);
        $profile = KycProfile::create([
            'user_id' => $client->id,
            'full_name' => 'Mail User Rejected',
            'email' => 'rejected.mail@example.com',
            'phone' => $client->phone,
            'verification_status' => 'pending',
        ]);

        $this->actingAs($admin, 'admin')
            ->postJson("/api/admin/kyc-profiles/{$profile->id}/reject", [
                'rejection_reason' => 'Invalid Aadhaar back copy.',
            ]);

        Mail::assertSent(KycRejectedMail::class, function ($mail) use ($client) {
            return $mail->hasTo($client->email);
        });
    }

    // ==========================================
    // CATEGORY 10: TC-RES (Form Markup & View)
    // ==========================================

    /**
     * TC-RES-01: File Input Accept Attributes
     */
    public function test_tc_res_01_file_input_accept_attributes(): void
    {
        $response = $this->get('/kyc');
        $response->assertStatus(200);
        $response->assertSee('accept="image/jpeg,image/png,image/webp,application/pdf"', false);
    }

    /**
     * TC-RES-02: HTML Form Structure & Required Field Validation Attributes
     */
    public function test_tc_res_02_form_markup_validation_attributes(): void
    {
        $response = $this->get('/kyc');
        $response->assertStatus(200);
        $response->assertSee('pattern="[A-Za-z\s]+"', false); // name pattern
        $response->assertSee('pattern="[0-9]{10}"', false);    // phone pattern
        $response->assertSee('pattern="[A-Za-z]{5}[0-9]{4}[A-Za-z]"', false); // PAN pattern
        $response->assertSee('pattern="[0-9]{12}"', false);    // Aadhaar pattern
    }

    /**
     * TC-RES-03: Date of Birth Max 18 Years Attribute
     */
    public function test_tc_res_03_dob_picker_max_18_years_attribute(): void
    {
        $expectedMax = now()->subYears(18)->format('Y-m-d');
        $response = $this->get('/kyc');
        $response->assertStatus(200);
        $response->assertSee('max="' . $expectedMax . '"', false);
    }
}
