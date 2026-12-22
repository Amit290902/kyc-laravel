<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\KycProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminKycProfileTest extends TestCase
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

    private function sampleUser(): User
    {
        return User::create([
            'name' => 'Rahul Verma',
            'email' => 'rahul@example.test',
            'password' => 'Password123!',
            'phone' => '+91 98765 12345',
            'status' => 'active',
        ]);
    }

    private function kycPayload(int $userId, array $overrides = []): array
    {
        return array_merge([
            'user_id' => $userId,
            'pan_number' => 'ABCDE1234F',
            'aadhaar_number' => '123456789876',
            'aadhaar_last_four' => '9876',
            'date_of_birth' => '1995-05-15',
            'father_name' => 'Suresh Verma',
            'address' => 'Flat 402, Green Avenue, MG Road',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'pincode' => '400001',
            'verification_status' => 'pending',
            'rejection_reason' => null,
        ], $overrides);
    }

    public function test_guests_cannot_access_kyc_profiles(): void
    {
        $this->getJson('/api/admin/kyc-profiles')->assertUnauthorized();
        $this->postJson('/api/admin/kyc-profiles', [])->assertUnauthorized();
    }

    public function test_kyc_profile_crud_lifecycle(): void
    {
        $this->actingAs($this->admin(), 'admin');
        $user = $this->sampleUser();

        // 1. Create KYC Profile
        $response = $this->postJson('/api/admin/kyc-profiles', $this->kycPayload($user->id))
            ->assertCreated()
            ->assertJsonPath('data.pan_number', 'ABCDE1234F')
            ->assertJsonPath('data.aadhaar_number', '123456789876')
            ->assertJsonPath('data.verification_status', 'pending');

        $uuid = $response->json('data.uuid');
        $this->assertNotEmpty($uuid);

        // 2. Read KYC Profile
        $this->getJson("/api/admin/kyc-profiles/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $uuid)
            ->assertJsonPath('data.user.name', 'Rahul Verma');

        // 3. Update to Verified (auto-populates verified_at)
        $this->putJson("/api/admin/kyc-profiles/{$uuid}", $this->kycPayload($user->id, [
            'verification_status' => 'verified',
        ]))
            ->assertOk()
            ->assertJsonPath('data.verification_status', 'verified');

        $profile = KycProfile::where('uuid', $uuid)->firstOrFail();
        $this->assertNotNull($profile->verified_at);

        // 4. Update to Rejected (requires rejection_reason, clears verified_at)
        $this->putJson("/api/admin/kyc-profiles/{$uuid}", $this->kycPayload($user->id, [
            'verification_status' => 'rejected',
            'rejection_reason' => 'Aadhaar copy is blurry and unreadable.',
        ]))
            ->assertOk()
            ->assertJsonPath('data.verification_status', 'rejected')
            ->assertJsonPath('data.rejection_reason', 'Aadhaar copy is blurry and unreadable.');

        $profile->refresh();
        $this->assertNull($profile->verified_at);
        $this->assertSame('Aadhaar copy is blurry and unreadable.', $profile->rejection_reason);

        // 5. Delete KYC Profile
        $this->deleteJson("/api/admin/kyc-profiles/{$uuid}")->assertOk();
        $this->assertDatabaseMissing('kyc_profiles', ['uuid' => $uuid]);
    }

    public function test_kyc_validation_rules(): void
    {
        $this->actingAs($this->admin(), 'admin');
        $user1 = $this->sampleUser();
        $user2 = User::create([
            'name' => 'Priya Patel',
            'email' => 'priya@example.test',
            'password' => 'Password123!',
            'status' => 'active',
        ]);

        // Invalid PAN format & invalid aadhaar digits
        $this->postJson('/api/admin/kyc-profiles', $this->kycPayload($user1->id, [
            'pan_number' => 'INVALID_PAN',
            'aadhaar_last_four' => '12345',
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['pan_number', 'aadhaar_last_four']);

        // Missing rejection reason when status is rejected
        $this->postJson('/api/admin/kyc-profiles', $this->kycPayload($user1->id, [
            'verification_status' => 'rejected',
            'rejection_reason' => null,
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('rejection_reason');

        // Create initial profile for user 1
        $this->postJson('/api/admin/kyc-profiles', $this->kycPayload($user1->id, [
            'pan_number' => 'ABCDE1111A',
        ]))->assertCreated();

        // Attempt duplicate user_id
        $this->postJson('/api/admin/kyc-profiles', $this->kycPayload($user1->id, [
            'pan_number' => 'ABCDE2222B',
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('user_id');

        // Attempt duplicate pan_number on user 2
        $this->postJson('/api/admin/kyc-profiles', $this->kycPayload($user2->id, [
            'pan_number' => 'ABCDE1111A',
        ]))
            ->assertUnprocessable()
            ->assertJsonValidationErrors('pan_number');
    }

    public function test_kyc_eligible_users_and_search_filter(): void
    {
        $this->actingAs($this->admin(), 'admin');
        $user1 = $this->sampleUser();
        $user2 = User::create([
            'name' => 'Ankit Joshi',
            'email' => 'ankit@example.test',
            'password' => 'Password123!',
            'status' => 'active',
        ]);

        // Initially both users are eligible
        $res = $this->getJson('/api/admin/kyc-profiles/eligible-users')->assertOk();
        $this->assertCount(2, $res->json('data'));

        // Assign KYC to user 1
        $createRes = $this->postJson('/api/admin/kyc-profiles', $this->kycPayload($user1->id, [
            'city' => 'Bengaluru',
            'verification_status' => 'verified',
        ]))->assertCreated();
        $uuid1 = $createRes->json('data.uuid');

        // Now only user 2 is eligible
        $res2 = $this->getJson('/api/admin/kyc-profiles/eligible-users')->assertOk();
        $this->assertCount(1, $res2->json('data'));
        $this->assertSame($user2->id, $res2->json('data.0.id'));

        // When passing current_profile uuid for user 1, user 1 is included
        $res3 = $this->getJson("/api/admin/kyc-profiles/eligible-users?current_profile={$uuid1}")->assertOk();
        $this->assertCount(2, $res3->json('data'));

        // Test search by city and status filter
        $this->getJson('/api/admin/kyc-profiles?search=Bengaluru')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/kyc-profiles?search=Rahul')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/kyc-profiles?verification_status=verified')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/admin/kyc-profiles?verification_status=rejected')->assertOk()->assertJsonCount(0, 'data');
    }
}
