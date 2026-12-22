<?php

namespace Tests\Feature;

use App\Mail\LoginOtpMail;
use App\Mail\ResetPasswordMail;
use App\Mail\WelcomeClientMail;
use App\Models\Admin;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AuthEmailIntegrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_login_sends_email_otp_and_does_not_expose_otp_in_response(): void
    {
        Mail::fake();

        $admin = Admin::create([
            'name' => 'Anuj Nirmalkar',
            'email' => 'anujnirmalkar01@gmail.com',
            'password' => Hash::make('SecretPass123!'),
            'role' => 'admin',
            'is_active' => true,
        ]);

        $response = $this->postJson('/api/admin/login', [
            'email' => 'anujnirmalkar01@gmail.com',
            'password' => 'SecretPass123!',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.requires_otp', true)
            ->assertJsonPath('data.email', 'anujnirmalkar01@gmail.com')
            ->assertJsonMissingPath('data.otp');

        Mail::assertSent(LoginOtpMail::class, function ($mail) use ($admin) {
            return $mail->hasTo('anujnirmalkar01@gmail.com')
                && $mail->lifetimeMinutes === 10
                && strlen($mail->otp) === 4;
        });

        $cachedOtp = Cache::get('admin_otp_' . $admin->id)['otp'] ?? null;
        $this->assertNotEmpty($cachedOtp);
        $this->assertSame(4, strlen($cachedOtp));

        // Verifying with wrong OTP fails
        $this->postJson('/api/admin/verify-otp', [
            'email' => 'anujnirmalkar01@gmail.com',
            'otp' => '9999',
        ])->assertStatus(422);

        // Verifying with correct OTP succeeds and logs in
        $verifyRes = $this->postJson('/api/admin/verify-otp', [
            'email' => 'anujnirmalkar01@gmail.com',
            'otp' => $cachedOtp,
        ]);

        $verifyRes->assertOk();
        $this->assertAuthenticatedAs($admin, 'admin');
    }

    public function test_admin_can_login_with_legacy_bcryptjs_hash_and_it_is_upgraded(): void
    {
        Mail::fake();

        $admin = Admin::create([
            'name' => 'Legacy Admin',
            'email' => 'legacy-admin@example.test',
            'password' => 'LegacyPass123!',
            'role' => 'admin',
        ]);

        $legacyHash = '$2a$'.substr($admin->getRawOriginal('password'), 4);
        DB::table('admins')->where('id', $admin->id)->update(['password' => $legacyHash]);

        $this->postJson('/api/admin/login', [
            'email' => 'legacy-admin@example.test',
            'password' => 'LegacyPass123!',
        ])->assertOk()->assertJsonPath('data.requires_otp', true);

        $this->assertStringStartsWith('$2y$', $admin->fresh()->getRawOriginal('password'));
    }

    public function test_client_login_sends_email_otp_and_does_not_expose_otp_in_response(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'Amit Baghel',
            'email' => 'amitbaghel.b02@gmail.com',
            'password' => Hash::make('ClientPass123!'),
            'status' => 'active',
        ]);

        $response = $this->postJson('/api/client/login', [
            'email' => 'amitbaghel.b02@gmail.com',
            'password' => 'ClientPass123!',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.requires_otp', true)
            ->assertJsonPath('data.email', 'amitbaghel.b02@gmail.com')
            ->assertJsonMissingPath('data.otp');

        Mail::assertSent(LoginOtpMail::class, function ($mail) use ($user) {
            return $mail->hasTo('amitbaghel.b02@gmail.com')
                && $mail->lifetimeMinutes === 10
                && strlen($mail->otp) === 4;
        });

        $cachedOtp = Cache::get('client_otp_' . $user->id)['otp'] ?? null;
        $this->assertNotEmpty($cachedOtp);

        // Verifying with correct OTP succeeds
        $this->postJson('/api/client/verify-otp', [
            'email' => 'amitbaghel.b02@gmail.com',
            'otp' => $cachedOtp,
        ])->assertOk();

        $this->assertAuthenticatedAs($user, 'web');
    }

    public function test_client_registration_via_kyc_sends_welcome_email_with_credentials(): void
    {
        Mail::fake();

        $kycPayload = [
            'fullName' => 'Suresh Raina',
            'email' => 'suresh.raina@example.com',
            'phone' => '9876543210',
            'panNumber' => 'ABCDE1234F',
            'aadhaarNumber' => '123456789012',
            'city' => 'Mumbai',
        ];

        $response = $this->post('/kyc', $kycPayload);
        $response->assertSessionHas('success');

        $user = User::where('email', 'suresh.raina@example.com')->first();
        $this->assertNotNull($user);

        Mail::assertSent(WelcomeClientMail::class, function ($mail) {
            return $mail->hasTo('suresh.raina@example.com')
                && !empty($mail->generatedPassword)
                && str_starts_with($mail->generatedPassword, 'MR@')
                && $mail->loginUrl === url('/client/login');
        });
    }

    public function test_forgot_password_sends_email_and_enforces_5_minute_expiry(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'Reset Trader',
            'email' => 'trader.reset@moneyara.com',
            'password' => Hash::make('OldPassword123!'),
        ]);

        // Request password reset
        $response = $this->post('/forgot-password', [
            'email' => 'trader.reset@moneyara.com',
        ]);

        $response->assertSessionHas('status');

        $tokenRecord = DB::table('password_reset_tokens')
            ->where('email', 'trader.reset@moneyara.com')
            ->first();

        $this->assertNotNull($tokenRecord);

        Mail::assertSent(ResetPasswordMail::class, function ($mail) use ($tokenRecord) {
            return $mail->hasTo('trader.reset@moneyara.com')
                && $mail->resetUrl === url('/reset-password/' . $tokenRecord->token . '?email=' . urlencode('trader.reset@moneyara.com'))
                && $mail->validityMinutes === 5;
        });

        // 1. Check valid token within 5 minutes
        $this->get('/reset-password/' . $tokenRecord->token . '?email=trader.reset@moneyara.com')
            ->assertOk()
            ->assertSee('Set New Password');

        // 2. Test token rejection when expired (> 5 minutes)
        Carbon::setTestNow(now()->addMinutes(6));

        $expiredSubmit = $this->post('/reset-password', [
            'token' => $tokenRecord->token,
            'email' => 'trader.reset@moneyara.com',
            'password' => 'NewSecurePassword123!',
            'password_confirmation' => 'NewSecurePassword123!',
        ]);

        $expiredSubmit->assertSessionHasErrors(['token']);
        $this->assertTrue(Hash::check('OldPassword123!', $user->fresh()->password));

        // Create a new token for valid reset
        Carbon::setTestNow(); // Reset time
        $this->post('/forgot-password', ['email' => 'trader.reset@moneyara.com']);
        $freshToken = DB::table('password_reset_tokens')
            ->where('email', 'trader.reset@moneyara.com')
            ->value('token');

        // 3. Reset password succeeds within 5 minutes
        $successSubmit = $this->post('/reset-password', [
            'token' => $freshToken,
            'email' => 'trader.reset@moneyara.com',
            'password' => 'NewSecurePassword123!',
            'password_confirmation' => 'NewSecurePassword123!',
        ]);

        $successSubmit->assertRedirect('/client/login');
        $this->assertTrue(Hash::check('NewSecurePassword123!', $user->fresh()->password));

        // 4. Token must be immediately deleted and not reusable
        $tokenAfterUse = DB::table('password_reset_tokens')
            ->where('email', 'trader.reset@moneyara.com')
            ->first();
        $this->assertNull($tokenAfterUse);

        // Attempting to reuse the token fails
        $reuseSubmit = $this->post('/reset-password', [
            'token' => $freshToken,
            'email' => 'trader.reset@moneyara.com',
            'password' => 'AnotherPassword123!',
            'password_confirmation' => 'AnotherPassword123!',
        ]);

        $reuseSubmit->assertSessionHasErrors(['token']);

        Carbon::setTestNow(); // Clear test time
    }

    public function test_repeat_kyc_submission_does_not_duplicate_account_or_regenerate_password(): void
    {
        Mail::fake();

        $kycPayload = [
            'fullName' => 'Rahul Sharma',
            'email' => 'rahul.unique@moneyara.com',
            'phone' => '9811223344',
            'panNumber' => 'ABCDE9999F',
            'aadhaarNumber' => '999988887777',
            'city' => 'Delhi',
        ];

        // 1st submission
        $this->post('/kyc', $kycPayload)->assertSessionHas('success');
        $user = User::where('email', 'rahul.unique@moneyara.com')->first();
        $this->assertNotNull($user);
        $initialPasswordHash = $user->password;

        // 2nd submission with same email is prevented with validation error
        $this->post('/kyc', $kycPayload)->assertSessionHasErrors(['email']);
        $userCount = User::where('email', 'rahul.unique@moneyara.com')->count();
        $this->assertEquals(1, $userCount, 'Account must not be duplicated');

        $userAfterRepeat = User::where('email', 'rahul.unique@moneyara.com')->first();
        $this->assertEquals($initialPasswordHash, $userAfterRepeat->password, 'Password must not be regenerated on repeat submission');
    }

    public function test_reset_password_via_api_endpoint_succeeds_and_updates_password(): void
    {
        $user = User::factory()->create([
            'email' => 'api.reset@moneyara.com',
            'password' => Hash::make('OldPassword123!'),
        ]);

        $token = 'test_valid_api_token_' . bin2hex(random_bytes(16));
        DB::table('password_reset_tokens')->insert([
            'email' => 'api.reset@moneyara.com',
            'token' => $token,
            'created_at' => now(),
        ]);

        $response = $this->postJson('/api/reset-password', [
            'token' => $token,
            'email' => 'api.reset@moneyara.com',
            'password' => 'NewApiPassword123!',
            'password_confirmation' => 'NewApiPassword123!',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true);

        $this->assertTrue(Hash::check('NewApiPassword123!', $user->fresh()->password));
        $this->assertNull(DB::table('password_reset_tokens')->where('email', 'api.reset@moneyara.com')->first());
    }
}
