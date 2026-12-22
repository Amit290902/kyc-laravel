<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Project;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminProjectTest extends TestCase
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

    public function test_guests_cannot_manage_projects(): void
    {
        $this->getJson('/api/admin/projects')->assertUnauthorized();
        $this->postJson('/api/admin/projects', [])->assertUnauthorized();
        $this->getJson('/api/admin/projects/fake-uuid')->assertUnauthorized();
        $this->putJson('/api/admin/projects/fake-uuid', [])->assertUnauthorized();
        $this->deleteJson('/api/admin/projects/fake-uuid')->assertUnauthorized();
    }

    public function test_project_crud_lifecycle_and_thumbnail(): void
    {
        Storage::fake('local');
        $this->actingAs($this->admin(), 'admin');

        // 1. Create Project with thumbnail
        $thumbnail = UploadedFile::fake()->image('project-thumb.jpg', 600, 400);

        $createResponse = $this->post('/api/admin/projects', [
            'title' => 'Algorithmic Arbitrage Engine',
            'short_description' => 'Ultra low latency arbitrage bot for crypto and equity markets.',
            'description' => 'A comprehensive automated arbitrage system connecting 10+ financial exchanges.',
            'client_name' => 'Apex Quant Capital',
            'category' => 'Automated Trading',
            'thumbnail' => $thumbnail,
            'project_url' => 'https://apexquant.test/engine',
            'completion_date' => '2026-08-15',
            'status' => 'active',
            'sort_order' => 1,
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Algorithmic Arbitrage Engine')
            ->assertJsonPath('data.slug', 'algorithmic-arbitrage-engine')
            ->assertJsonPath('data.client_name', 'Apex Quant Capital')
            ->assertJsonPath('data.category', 'Automated Trading')
            ->assertJsonPath('data.status', 'active')
            ->assertJsonPath('data.sort_order', 1);

        $uuid = $createResponse->json('data.uuid');
        $this->assertNotEmpty($uuid);
        $project = Project::where('uuid', $uuid)->firstOrFail();
        $this->assertNotNull($project->thumbnail);
        Storage::disk('local')->assertExists($project->thumbnail);

        // Thumbnail route test
        $this->get("/api/admin/projects/{$uuid}/image")->assertOk();

        // 2. Read (Show)
        $this->getJson("/api/admin/projects/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $uuid)
            ->assertJsonPath('data.title', 'Algorithmic Arbitrage Engine');

        // 3. Update & Replace Thumbnail
        $newThumbnail = UploadedFile::fake()->image('new-thumb.png', 800, 600);

        $this->post("/api/admin/projects/{$uuid}", [
            '_method' => 'PUT',
            'title' => 'Algorithmic Arbitrage Engine V2',
            'status' => 'inactive',
            'thumbnail' => $newThumbnail,
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Algorithmic Arbitrage Engine V2')
            ->assertJsonPath('data.status', 'inactive');

        $project->refresh();
        $this->assertSame('Algorithmic Arbitrage Engine V2', $project->title);
        $this->assertSame('inactive', $project->status);
        Storage::disk('local')->assertExists($project->thumbnail);

        // 4. Soft Delete
        $this->deleteJson("/api/admin/projects/{$uuid}")
            ->assertOk();

        $this->assertSoftDeleted('projects', ['uuid' => $uuid]);
        $this->assertSame(0, Project::count());
        $this->assertSame(1, Project::withTrashed()->count());
    }

    public function test_project_validation_rules(): void
    {
        $this->actingAs($this->admin(), 'admin');

        // Missing required title and status
        $this->postJson('/api/admin/projects', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'status']);

        // Invalid status enum
        $this->postJson('/api/admin/projects', [
            'title' => 'Test Project',
            'status' => 'invalid_status',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        // Invalid thumbnail file type
        $invalidFile = UploadedFile::fake()->create('document.pdf', 500, 'application/pdf');
        $this->post('/api/admin/projects', [
            'title' => 'Test Project',
            'status' => 'active',
            'thumbnail' => $invalidFile,
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['thumbnail']);
    }

    public function test_project_search_filters_and_stats(): void
    {
        $this->actingAs($this->admin(), 'admin');

        Project::create([
            'title' => 'Alpha Market Scanner',
            'slug' => 'alpha-market-scanner',
            'client_name' => 'Quant Trade LLC',
            'category' => 'Analytics',
            'status' => 'active',
            'sort_order' => 1,
        ]);

        Project::create([
            'title' => 'Beta Risk Dashboard',
            'slug' => 'beta-risk-dashboard',
            'client_name' => 'Hedge Risk Corp',
            'category' => 'Risk Management',
            'status' => 'inactive',
            'sort_order' => 2,
        ]);

        // Search by title
        $response = $this->getJson('/api/admin/projects?search=Alpha')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Alpha Market Scanner');

        $this->assertSame(2, $response->json('stats.total'));
        $this->assertSame(1, $response->json('stats.active'));
        $this->assertSame(1, $response->json('stats.inactive'));

        // Filter by category
        $this->getJson('/api/admin/projects?category=Risk+Management')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Beta Risk Dashboard');
    }
}
