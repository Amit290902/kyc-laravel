<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\ServiceCategory;
use App\Models\ServiceCategoryType;
use App\Models\ServicePricing;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminServicePricingTest extends TestCase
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

    private function createCategory(string $name = 'Equity Cash Advisory'): ServiceCategory
    {
        $type = ServiceCategoryType::firstOrCreate(
            ['slug' => 'equity'],
            ['name' => 'Equity', 'is_active' => true, 'sort_order' => 1]
        );

        return ServiceCategory::create([
            'category_type_id' => $type->id,
            'name' => $name,
            'slug' => str($name)->slug()->toString(),
            'description' => 'Test category description',
            'status' => 'active',
            'sort_order' => 1,
        ]);
    }

    public function test_guests_cannot_manage_service_pricing(): void
    {
        $this->getJson('/api/admin/service-pricings')->assertUnauthorized();
        $this->postJson('/api/admin/service-pricings', [])->assertUnauthorized();
    }

    public function test_service_pricing_crud_lifecycle_with_service_category(): void
    {
        $this->actingAs($this->admin(), 'admin');

        $category = $this->createCategory();

        // 1. Create pricing plan linked to service category
        $response = $this->postJson('/api/admin/service-pricings', [
            'service_category_id' => $category->id,
            'name' => 'Quarterly Pro Plan',
            'duration' => '3 Months',
            'price' => 15000.00,
            'price_display' => '₹15,000 / 3 Months',
            'description' => 'Comprehensive equity advisory for 3 months with real-time updates.',
            'features' => [
                'Daily 2-3 High Conviction Calls',
                'Dedicated Relationship Manager',
                'Instant Telegram Alerts',
            ],
            'gst_applicable' => true,
            'sort_order' => 2,
            'status' => 'active',
        ])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Quarterly Pro Plan')
            ->assertJsonPath('data.duration', '3 Months')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.service_category_id', $category->id)
            ->assertJsonPath('data.category.id', $category->id);

        $uuid = $response->json('data.uuid');
        $this->assertNotEmpty($uuid);

        // 2. Read single pricing plan
        $this->getJson("/api/admin/service-pricings/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $uuid)
            ->assertJsonPath('data.name', 'Quarterly Pro Plan')
            ->assertJsonPath('data.category.name', 'Equity Cash Advisory');

        // 3. List pricing plans and filter by category
        $listResponse = $this->getJson('/api/admin/service-pricings?service_category_id=' . $category->id)
            ->assertOk();
        $items = $listResponse->json('data.data') ?? $listResponse->json('data');
        $this->assertNotEmpty($items);
        $this->assertEquals($uuid, $items[0]['uuid']);

        // 4. Update pricing plan
        $this->putJson("/api/admin/service-pricings/{$uuid}", [
            'service_category_id' => $category->id,
            'name' => 'Quarterly Premium Plan',
            'duration' => '3 Months',
            'price' => 17500.00,
            'price_display' => '₹17,500 / 3 Months',
            'description' => 'Updated premium advisory description.',
            'features' => [
                'Daily 2-3 High Conviction Calls',
                'Dedicated Relationship Manager',
                'Instant Telegram Alerts',
                'Weekly Portfolio Review',
            ],
            'gst_applicable' => false,
            'sort_order' => 1,
            'status' => 'inactive',
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Quarterly Premium Plan')
            ->assertJsonPath('data.price', '17500.00')
            ->assertJsonPath('data.status', 'inactive');

        $this->assertDatabaseHas('service_pricings', [
            'uuid' => $uuid,
            'name' => 'Quarterly Premium Plan',
            'status' => 'inactive',
        ]);

        // 5. Toggle active status back to active
        $this->putJson("/api/admin/service-pricings/{$uuid}", [
            'status' => 'active',
        ])
            ->assertOk()
            ->assertJsonPath('data.status', 'active');

        // 6. Delete pricing plan
        $this->deleteJson("/api/admin/service-pricings/{$uuid}")
            ->assertOk();

        $this->assertDatabaseMissing('service_pricings', [
            'uuid' => $uuid,
        ]);
    }

    public function test_service_pricing_validation(): void
    {
        $this->actingAs($this->admin(), 'admin');

        // Missing required fields on creation
        $this->postJson('/api/admin/service-pricings', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['service_category_id', 'duration', 'price']);

        // Invalid service_category_id
        $this->postJson('/api/admin/service-pricings', [
            'service_category_id' => 999999,
            'name' => 'Test Plan',
            'duration' => '1 Month',
            'price' => 5000,
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['service_category_id']);
    }
}
