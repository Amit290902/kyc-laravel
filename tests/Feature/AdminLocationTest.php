<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Location;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminLocationTest extends TestCase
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

    public function test_guests_cannot_manage_locations(): void
    {
        $this->getJson('/api/admin/locations')->assertUnauthorized();
        $this->postJson('/api/admin/locations', [])->assertUnauthorized();
        $this->getJson('/api/admin/locations/some-uuid')->assertUnauthorized();
        $this->putJson('/api/admin/locations/some-uuid', [])->assertUnauthorized();
        $this->deleteJson('/api/admin/locations/some-uuid')->assertUnauthorized();
    }

    public function test_location_crud_lifecycle(): void
    {
        $this->actingAs($this->admin(), 'admin');

        // 1. Create Location
        $createResponse = $this->postJson('/api/admin/locations', [
            'name' => 'Mumbai Headquarter',
            'address' => 'Bandra Kurla Complex, Tower B, 14th Floor',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'country' => 'India',
            'pincode' => '400051',
            'latitude' => 19.065712,
            'longitude' => 72.868234,
            'phone' => '+91 98765 43210',
            'email' => 'mumbai@tradingsite.test',
            'map_url' => 'https://maps.google.com/?q=BKC+Mumbai',
            'status' => 'active',
        ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Mumbai Headquarter')
            ->assertJsonPath('data.slug', 'mumbai-headquarter')
            ->assertJsonPath('data.city', 'Mumbai')
            ->assertJsonPath('data.state', 'Maharashtra')
            ->assertJsonPath('data.country', 'India')
            ->assertJsonPath('data.pincode', '400051')
            ->assertJsonPath('data.phone', '+91 98765 43210')
            ->assertJsonPath('data.email', 'mumbai@tradingsite.test')
            ->assertJsonPath('data.status', 'active');

        $uuid = $createResponse->json('data.uuid');
        $this->assertNotEmpty($uuid);
        $this->assertDatabaseHas('locations', ['uuid' => $uuid, 'name' => 'Mumbai Headquarter']);

        // 2. Read (Show)
        $this->getJson("/api/admin/locations/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $uuid)
            ->assertJsonPath('data.name', 'Mumbai Headquarter');

        // 3. Update
        $this->putJson("/api/admin/locations/{$uuid}", [
            'name' => 'Mumbai Corporate Tower',
            'address' => 'BKC G-Block, 15th Floor',
            'city' => 'Mumbai',
            'state' => 'Maharashtra',
            'country' => 'India',
            'pincode' => '400051',
            'status' => 'inactive',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Mumbai Corporate Tower')
            ->assertJsonPath('data.status', 'inactive');

        $this->assertDatabaseHas('locations', [
            'uuid' => $uuid,
            'name' => 'Mumbai Corporate Tower',
            'status' => 'inactive',
        ]);

        // 4. Soft Delete
        $this->deleteJson("/api/admin/locations/{$uuid}")
            ->assertOk();

        // Ensure soft deleted
        $this->assertSoftDeleted('locations', ['uuid' => $uuid]);
        $this->assertSame(0, Location::count());
        $this->assertSame(1, Location::withTrashed()->count());
    }

    public function test_location_validation_rules(): void
    {
        $this->actingAs($this->admin(), 'admin');

        // Missing required fields
        $this->postJson('/api/admin/locations', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name', 'status']);

        // Invalid status
        $this->postJson('/api/admin/locations', [
            'name' => 'Delhi Branch',
            'status' => 'unknown_status',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        // Invalid coordinates
        $this->postJson('/api/admin/locations', [
            'name' => 'Delhi Branch',
            'status' => 'active',
            'latitude' => 120.5,
            'longitude' => -200,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['latitude', 'longitude']);
    }

    public function test_location_search_filters_and_stats(): void
    {
        $this->actingAs($this->admin(), 'admin');

        Location::create([
            'name' => 'Bengaluru Tech Hub',
            'slug' => 'bengaluru-tech-hub',
            'city' => 'Bengaluru',
            'state' => 'Karnataka',
            'country' => 'India',
            'status' => 'active',
        ]);

        Location::create([
            'name' => 'Kolkata Trading Office',
            'slug' => 'kolkata-trading-office',
            'city' => 'Kolkata',
            'state' => 'West Bengal',
            'country' => 'India',
            'status' => 'inactive',
        ]);

        // Search by city
        $response = $this->getJson('/api/admin/locations?search=Bengaluru')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Bengaluru Tech Hub');

        // Stats in response
        $this->assertSame(2, $response->json('stats.total'));
        $this->assertSame(1, $response->json('stats.active'));
        $this->assertSame(1, $response->json('stats.inactive'));

        // Filter by status
        $this->getJson('/api/admin/locations?status=inactive')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Kolkata Trading Office');
    }
}
