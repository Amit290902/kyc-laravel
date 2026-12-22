<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Service;
use App\Models\ServiceCategory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminServiceTest extends TestCase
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

    public function test_guests_cannot_manage_services_or_categories(): void
    {
        $this->getJson('/api/admin/service-categories')->assertUnauthorized();
        $this->postJson('/api/admin/service-categories', [])->assertUnauthorized();
        $this->getJson('/api/admin/services')->assertUnauthorized();
        $this->postJson('/api/admin/services', [])->assertUnauthorized();
    }

    public function test_service_category_crud_lifecycle(): void
    {
        $this->actingAs($this->admin(), 'admin');

        // 1. Create
        $response = $this->postJson('/api/admin/service-categories', [
            'name' => 'Equity Trading',
            'description' => 'Best equity stock advisory and trading services.',
            'status' => 'active',
            'sort_order' => 1,
        ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Equity Trading')
            ->assertJsonPath('data.slug', 'equity-trading');

        $uuid = $response->json('data.uuid');
        $this->assertNotEmpty($uuid);

        // 2. Read
        $this->getJson("/api/admin/service-categories/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $uuid);

        // 3. Update
        $this->putJson("/api/admin/service-categories/{$uuid}", [
            'name' => 'Equity & Futures Trading',
            'status' => 'inactive',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Equity & Futures Trading')
            ->assertJsonPath('data.status', 'inactive');

        // 4. Delete
        $this->deleteJson("/api/admin/service-categories/{$uuid}")->assertOk();
        $this->assertDatabaseMissing('service_categories', ['uuid' => $uuid]);
    }

    public function test_service_crud_lifecycle_and_relationships(): void
    {
        $this->actingAs($this->admin(), 'admin');

        $category = ServiceCategory::create([
            'name' => 'Commodities',
            'slug' => 'commodities',
            'status' => 'active',
            'sort_order' => 1,
        ]);

        // 1. Create Service
        $response = $this->postJson('/api/admin/services', [
            'category_id' => $category->id,
            'name' => 'MCX Crude Oil Signals',
            'short_description' => 'High accuracy commodity intraday calls',
            'description' => 'Detailed fundamental & technical signals for MCX crude oil contracts.',
            'icon' => 'Flame',
            'features' => ['Daily 2-3 calls', 'Strict Stop Loss', 'WhatsApp & Telegram Alerts'],
            'price' => 7499.50,
            'duration' => 'Monthly',
            'status' => 'active',
            'sort_order' => 2,
        ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'MCX Crude Oil Signals')
            ->assertJsonPath('data.slug', 'mcx-crude-oil-signals')
            ->assertJsonPath('data.price', 7499.5)
            ->assertJsonPath('data.features.0', 'Daily 2-3 calls');

        $uuid = $response->json('data.uuid');
        $this->assertNotEmpty($uuid);

        // 2. Read Service with Category
        $this->getJson("/api/admin/services/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $uuid)
            ->assertJsonPath('data.category.name', 'Commodities');

        // 3. Update Service
        $this->putJson("/api/admin/services/{$uuid}", [
            'category_id' => $category->id,
            'name' => 'MCX Crude & Natural Gas',
            'price' => 9999.00,
            'status' => 'active',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'MCX Crude & Natural Gas')
            ->assertJsonPath('data.price', 9999);

        // 4. Filter & Search
        $this->getJson('/api/admin/services?search=Natural')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson("/api/admin/services?category_id={$category->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->getJson('/api/admin/services?status=inactive')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        // 5. Delete Service
        $this->deleteJson("/api/admin/services/{$uuid}")->assertOk();
        $this->assertDatabaseMissing('services', ['uuid' => $uuid]);
    }

    public function test_service_and_category_image_handling(): void
    {
        Storage::fake('local');
        $this->actingAs($this->admin(), 'admin');

        // Test Category Image Upload
        $categoryRes = $this->post('/api/admin/service-categories', [
            'name' => 'Crypto Signals',
            'status' => 'active',
            'image' => UploadedFile::fake()->image('crypto.jpg'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $catUuid = $categoryRes->json('data.uuid');
        $category = ServiceCategory::where('uuid', $catUuid)->firstOrFail();
        $catImg = $category->image;
        Storage::disk('local')->assertExists($catImg);
        $this->get("/api/admin/service-categories/{$catUuid}/image")->assertOk();

        // Test Service Image Upload
        $serviceRes = $this->post('/api/admin/services', [
            'name' => 'Bitcoin Scalping',
            'status' => 'active',
            'image' => UploadedFile::fake()->image('service.png'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $svcUuid = $serviceRes->json('data.uuid');
        $service = Service::where('uuid', $svcUuid)->firstOrFail();
        $svcImg = $service->image;
        Storage::disk('local')->assertExists($svcImg);
        $this->get("/api/admin/services/{$svcUuid}/image")->assertOk();

        // Test Remove Image
        $this->putJson("/api/admin/services/{$svcUuid}", [
            'name' => 'Bitcoin Scalping',
            'status' => 'active',
            'remove_image' => true,
        ])->assertOk()->assertJsonPath('data.image', null);

        Storage::disk('local')->assertMissing($svcImg);
    }
}
