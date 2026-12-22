<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Invoice;
use App\Models\Service;
use App\Models\ServiceCategory;
use App\Models\ServicePricing;
use App\Models\User;
use App\Models\UserService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ServiceAssignmentHistoryTest extends TestCase
{
    use RefreshDatabase;

    public function test_reassignment_appends_history_invoice_and_rejects_overlapping_dates(): void
    {
        $admin = Admin::create([
            'name' => 'Test Admin',
            'email' => 'assignments@example.test',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);
        $this->actingAs($admin, 'admin');

        $user = User::factory()->create();
        $category = ServiceCategory::create(['name' => 'Research', 'status' => 'active']);
        $service = Service::create([
            'category_id' => $category->id,
            'name' => 'Equity Research',
            'status' => 'active',
            'price' => 5000,
        ]);
        $oldPlan = ServicePricing::create([
            'service_id' => $service->id,
            'service_category_id' => $category->id,
            'name' => 'Old Plan',
            'duration' => '1 month',
            'price' => 5000,
            'gst_applicable' => false,
            'status' => 'active',
        ]);
        $newPlan = ServicePricing::create([
            'service_id' => $service->id,
            'service_category_id' => $category->id,
            'name' => 'New Plan',
            'duration' => '1 month',
            'price' => 3000,
            'gst_applicable' => false,
            'status' => 'active',
        ]);
        $otherService = Service::create([
            'category_id' => $category->id,
            'name' => 'Options Research',
            'status' => 'active',
            'price' => 2000,
        ]);
        $otherPlan = ServicePricing::create([
            'service_id' => $otherService->id,
            'service_category_id' => $category->id,
            'name' => 'Options Plan',
            'duration' => '1 month',
            'price' => 2000,
            'gst_applicable' => false,
            'status' => 'active',
        ]);

        $first = [
            'service_ids' => [$service->id],
            'services' => [[
                'service_id' => $service->id,
                'service_pricing_id' => $oldPlan->id,
                'start_date' => '2027-01-01',
                'end_date' => '2027-01-31',
            ]],
        ];
        $this->postJson("/api/admin/users/{$user->id}/services", $first)->assertOk();

        $second = [
            'service_ids' => [$service->id],
            'services' => [[
                'service_id' => $service->id,
                'service_pricing_id' => $newPlan->id,
                'start_date' => '2027-02-01',
                'end_date' => '2027-02-28',
            ]],
        ];
        $this->postJson("/api/admin/users/{$user->id}/services", $second)->assertOk();

        $this->assertSame(2, UserService::where('user_id', $user->id)->where('service_id', $service->id)->count());
        $this->assertSame(2, Invoice::where('user_id', $user->id)->where('service_id', $service->id)->count());
        $oldAssignmentId = UserService::where('user_id', $user->id)
            ->where('service_pricing_id', $oldPlan->id)
            ->value('id');
        $this->assertDatabaseHas('invoices', [
            'user_id' => $user->id,
            'service_id' => $service->id,
            'service_pricing_id' => $oldPlan->id,
            'user_service_id' => $oldAssignmentId,
            'subtotal' => 5000,
        ]);
        $this->assertDatabaseHas('user_services', [
            'user_id' => $user->id,
            'service_id' => $service->id,
            'service_pricing_id' => $oldPlan->id,
            'start_date' => '2027-01-01',
            'end_date' => '2027-01-31',
        ]);
        $this->assertDatabaseHas('invoices', [
            'user_id' => $user->id,
            'service_id' => $service->id,
            'service_pricing_id' => $newPlan->id,
            'user_service_id' => UserService::where('user_id', $user->id)->where('service_pricing_id', $newPlan->id)->value('id'),
            'subtotal' => 3000,
        ]);

        $overlap = $second;
        $overlap['services'][0]['start_date'] = '2027-01-31';
        $overlap['services'][0]['end_date'] = '2027-02-15';
        $this->postJson("/api/admin/users/{$user->id}/services", $overlap)
            ->assertUnprocessable()
            ->assertJsonValidationErrors('service_ids');
        $this->assertSame(2, UserService::where('user_id', $user->id)->where('service_id', $service->id)->count());

        $multiple = [
            'service_ids' => [$service->id, $otherService->id],
            'services' => [
                [
                    'service_id' => $service->id,
                    'service_pricing_id' => $newPlan->id,
                    'start_date' => '2027-03-01',
                    'end_date' => '2027-03-31',
                ],
                [
                    'service_id' => $otherService->id,
                    'service_pricing_id' => $otherPlan->id,
                    'start_date' => '2027-03-01',
                    'end_date' => '2027-03-31',
                ],
            ],
        ];
        $this->postJson("/api/admin/users/{$user->id}/services", $multiple)->assertOk();
        $this->assertSame(3, UserService::where('user_id', $user->id)->where('service_id', $service->id)->count());
        $this->assertSame(1, UserService::where('user_id', $user->id)->where('service_id', $otherService->id)->count());
        $this->assertSame(4, Invoice::where('user_id', $user->id)->count());

        $this->postJson('/api/admin/user-services', [
            'user_id' => $user->id,
            'service_ids' => [$service->id],
            'start_date' => '2027-04-01',
            'end_date' => '2027-04-30',
            'status' => 'active',
            'custom_prices' => [$service->id => ['price' => 4000, 'gst_applicable' => false]],
        ])->assertCreated();

        $customAssignment = UserService::where('user_id', $user->id)
            ->where('service_id', $service->id)
            ->whereDate('start_date', '2027-04-01')
            ->firstOrFail();
        $this->assertSame('4000.00', $customAssignment->custom_price);
        $this->assertDatabaseHas('invoices', [
            'user_id' => $user->id,
            'service_id' => $service->id,
            'user_service_id' => $customAssignment->id,
            'subtotal' => 4000,
            'tax_amount' => 0,
        ]);
        $this->assertSame(5, Invoice::where('user_id', $user->id)->count());
    }
}
