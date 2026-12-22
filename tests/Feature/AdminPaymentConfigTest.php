<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminPaymentConfigTest extends TestCase
{
    use RefreshDatabase;

    private function createSuperAdminWithToken(): array
    {
        $token = 'test_token_' . bin2hex(random_bytes(16));
        $admin = Admin::create([
            'name' => 'Super Admin',
            'email' => 'superadmin@trading.local',
            'role' => 'super_admin',
            'password' => bcrypt('password123'),
            'remember_token' => $token,
        ]);

        Cache::put('admin_token_' . $token, $admin->id, now()->addDays(90));

        return [$admin, $token];
    }

    public function test_super_admin_can_fetch_payment_settings(): void
    {
        [$admin, $token] = $this->createSuperAdminWithToken();

        $response = $this->getJson('/api/admin/settings', [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.map.payment_bank_name', 'M Small Finance Bank')
            ->assertJsonPath('data.map.payment_account_number', '1234567890')
            ->assertJsonPath('data.map.payment_ifsc', 'SBI000000')
            ->assertJsonPath('data.map.payment_upi_id', 'money@marketservice');
    }

    public function test_super_admin_can_update_bank_and_payment_configuration(): void
    {
        [$admin, $token] = $this->createSuperAdminWithToken();

        $response = $this->postJson('/api/admin/settings', [
            'settings' => [
                'payment_bank_name' => 'HDFC Bank Ltd',
                'payment_account_name' => 'Moneyara Capital Research Pvt Ltd',
                'payment_account_number' => '50200012345678',
                'payment_ifsc' => 'HDFC0001234',
                'payment_swift_code' => 'HDFCINBB',
                'payment_account_type' => 'Current Account',
                'payment_branch' => 'Bandra Kurla Complex, Mumbai',
                'payment_upi_id' => 'moneyara@hdfcbank',
                'payment_upi_name' => 'Moneyara Capital Research',
                'payment_note' => 'Scan QR to activate research advisory services immediately.',
            ],
        ], [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.map.payment_bank_name', 'HDFC Bank Ltd')
            ->assertJsonPath('data.map.payment_account_name', 'Moneyara Capital Research Pvt Ltd')
            ->assertJsonPath('data.map.payment_account_number', '50200012345678')
            ->assertJsonPath('data.map.payment_ifsc', 'HDFC0001234')
            ->assertJsonPath('data.map.payment_upi_id', 'moneyara@hdfcbank');

        $this->assertEquals('HDFC Bank Ltd', Setting::get('payment_bank_name'));
        $this->assertEquals('50200012345678', Setting::get('payment_account_number'));
        $this->assertEquals('HDFC0001234', Setting::get('payment_ifsc'));
        $this->assertEquals('moneyara@hdfcbank', Setting::get('payment_upi_id'));
    }

    public function test_super_admin_can_upload_payment_qr_code(): void
    {
        Storage::fake('public');
        [$admin, $token] = $this->createSuperAdminWithToken();

        $qrFile = UploadedFile::fake()->image('custom_qr.png', 400, 400);

        $response = $this->postJson('/api/admin/settings', [
            'payment_qr' => $qrFile,
            'settings' => [
                'payment_bank_name' => 'Axis Bank',
            ],
        ], [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertOk();

        $qrSetting = Setting::get('payment_qr');
        $this->assertNotNull($qrSetting);
        $this->assertStringContainsString('payment_qr_', $qrSetting);
    }

    public function test_public_payments_page_renders_dynamic_bank_and_upi_details(): void
    {
        Setting::set('payment_bank_name', 'Kotak Mahindra Bank', 'payment');
        Setting::set('payment_account_name', 'Moneyara Wealth Advisory', 'payment');
        Setting::set('payment_account_number', '987654321098', 'payment');
        Setting::set('payment_ifsc', 'KKBK0000123', 'payment');
        Setting::set('payment_swift_code', 'KKBKINBB', 'payment');
        Setting::set('payment_account_type', 'Corporate Current Account', 'payment');
        Setting::set('payment_branch', 'Nariman Point, Mumbai', 'payment');
        Setting::set('payment_upi_id', 'wealth@kotak', 'payment');
        Setting::set('payment_upi_name', 'Moneyara Wealth Advisory', 'payment');
        Setting::set('payment_note', 'Special dynamic payment instruction Money Mantra.', 'payment');

        $response = $this->get('/payments');

        $response->assertOk()
            ->assertSee('Kotak Mahindra Bank')
            ->assertSee('Moneyara Wealth Advisory')
            ->assertSee('987654321098')
            ->assertSee('KKBK0000123')
            ->assertSee('KKBKINBB')
            ->assertSee('Corporate Current Account')
            ->assertSee('Nariman Point, Mumbai')
            ->assertSee('wealth@kotak')
            ->assertSee('Special dynamic payment instruction Money Mantra.');
    }

    public function test_branding_asset_serves_payment_qr(): void
    {
        $response = $this->get('/branding-asset/payment_qr');
        $response->assertOk();
    }

    public function test_payment_qr_rejects_non_image_files_such_as_pdf(): void
    {
        Storage::fake('public');
        [$admin, $token] = $this->createSuperAdminWithToken();

        $pdfFile = UploadedFile::fake()->create('hacked_document.pdf', 500, 'application/pdf');

        $response = $this->postJson('/api/admin/settings', [
            'payment_qr' => $pdfFile,
            'settings' => [
                'payment_bank_name' => 'Should Not Update',
            ],
        ], [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('message', 'Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.')
            ->assertJsonPath('errors.payment_qr.0', 'Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.');

        $this->assertNotEquals('Should Not Update', Setting::get('payment_bank_name'));
    }

    public function test_payment_qr_rejects_non_image_base64_payload(): void
    {
        Storage::fake('public');
        [$admin, $token] = $this->createSuperAdminWithToken();

        $response = $this->postJson('/api/admin/settings', [
            'payment_qr_base64' => 'data:application/pdf;base64,JVBERi0xLjQKJcTl8uXrp...',
        ], [
            'Authorization' => 'Bearer ' . $token,
        ]);

        $response->assertStatus(422)
            ->assertJsonPath('message', 'Invalid file format. Only JPG, JPEG, and PNG images are allowed for the payment QR code.');
    }
}
