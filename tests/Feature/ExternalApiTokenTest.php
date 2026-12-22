<?php

namespace Tests\Feature;

use App\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ExternalApiTokenTest extends TestCase
{
    use RefreshDatabase;

    public function test_external_api_v1_authenticates_with_permanent_env_token_without_session(): void
    {
        config(['services.external_api.token' => 'mr_live_test_permanent_token_1234567890']);

        $admin = Admin::create([
            'name' => 'Super Admin',
            'email' => 'super@moneyara.test',
            'password' => Hash::make('secret123'),
            'role' => 'super_admin',
            'status' => 'active',
        ]);

        // Even if remember_token changes on login/logout, env token remains permanent
        $admin->forceFill(['remember_token' => 'session_rotated_token'])->save();

        $this->withHeaders([
            'Authorization' => 'Bearer mr_live_test_permanent_token_1234567890',
            'Accept' => 'application/json',
        ])->get('/api/v1/company-details')
            ->assertOk()
            ->assertJsonPath('data.company_details.secure_key', 'mr_live_test_permanent_token_1234567890');

        $this->withHeaders([
            'Authorization' => 'Bearer mr_live_test_permanent_token_1234567890',
            'Accept' => 'application/json',
        ])->get('/api/v1/recipients')
            ->assertOk();

        $this->withHeaders([
            'Authorization' => 'Bearer mr_live_test_permanent_token_1234567890',
            'Accept' => 'application/json',
        ])->get('/api/v1/services')
            ->assertOk();
    }

    public function test_external_api_v1_rejects_invalid_or_missing_token(): void
    {
        config(['services.external_api.token' => 'mr_live_test_permanent_token_1234567890']);

        Admin::create([
            'name' => 'Super Admin',
            'email' => 'super@moneyara.test',
            'password' => Hash::make('secret123'),
            'role' => 'super_admin',
            'status' => 'active',
        ]);

        $this->withHeaders(['Accept' => 'application/json'])
            ->get('/api/v1/company-details')
            ->assertUnauthorized();

        $this->withHeaders([
            'Authorization' => 'Bearer wrong_token_value',
            'Accept' => 'application/json',
        ])->get('/api/v1/company-details')
            ->assertUnauthorized();
    }
}
