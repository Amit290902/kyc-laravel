<?php

namespace Tests\Feature;

use App\Models\AboutSection;
use App\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminAboutSectionTest extends TestCase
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

    public function test_guests_cannot_manage_about_sections(): void
    {
        $this->getJson('/api/admin/about-sections')->assertUnauthorized();
        $this->postJson('/api/admin/about-sections', [])->assertUnauthorized();
        $this->getJson('/api/admin/about-sections/fake-uuid')->assertUnauthorized();
        $this->putJson('/api/admin/about-sections/fake-uuid', [])->assertUnauthorized();
        $this->deleteJson('/api/admin/about-sections/fake-uuid')->assertUnauthorized();
    }

    public function test_about_section_crud_lifecycle_and_image(): void
    {
        Storage::fake('local');
        $this->actingAs($this->admin(), 'admin');

        // 1. Create AboutSection with image
        $image = UploadedFile::fake()->image('about-hero.jpg', 800, 500);

        $createResponse = $this->post('/api/admin/about-sections', [
            'title' => 'Our Mission and Core Purpose',
            'content' => 'We empower retail traders with institutional-grade trading tools and algorithmic insights.',
            'section_type' => 'mission',
            'sort_order' => 1,
            'status' => 'active',
            'image' => $image,
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Our Mission and Core Purpose')
            ->assertJsonPath('data.slug', 'our-mission-and-core-purpose')
            ->assertJsonPath('data.section_type', 'mission')
            ->assertJsonPath('data.sort_order', 1)
            ->assertJsonPath('data.status', 'active');

        $uuid = $createResponse->json('data.uuid');
        $this->assertNotEmpty($uuid);
        $section = AboutSection::where('uuid', $uuid)->firstOrFail();
        $this->assertNotNull($section->image);
        Storage::disk('local')->assertExists($section->image);

        // Image route test
        $this->get("/api/admin/about-sections/{$uuid}/image")->assertOk();

        // 2. Read (Show)
        $this->getJson("/api/admin/about-sections/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.uuid', $uuid)
            ->assertJsonPath('data.title', 'Our Mission and Core Purpose');

        // 3. Update & Replace Image
        $newImage = UploadedFile::fake()->image('new-hero.png', 900, 600);

        $this->post("/api/admin/about-sections/{$uuid}", [
            '_method' => 'PUT',
            'title' => 'Our Vision and Global Strategy',
            'status' => 'inactive',
            'section_type' => 'vision',
            'sort_order' => 2,
            'image' => $newImage,
        ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('data.title', 'Our Vision and Global Strategy')
            ->assertJsonPath('data.section_type', 'vision')
            ->assertJsonPath('data.status', 'inactive')
            ->assertJsonPath('data.sort_order', 2);

        $section->refresh();
        $this->assertSame('Our Vision and Global Strategy', $section->title);
        $this->assertSame('inactive', $section->status);
        $this->assertSame('vision', $section->section_type);
        Storage::disk('local')->assertExists($section->image);

        // 4. Soft Delete
        $this->deleteJson("/api/admin/about-sections/{$uuid}")
            ->assertOk();

        $this->assertSoftDeleted('about_sections', ['uuid' => $uuid]);
        $this->assertSame(0, AboutSection::count());
        $this->assertSame(1, AboutSection::withTrashed()->count());
    }

    public function test_about_section_validation_rules(): void
    {
        $this->actingAs($this->admin(), 'admin');

        // Title and status required
        $this->postJson('/api/admin/about-sections', [
            'title' => '',
            'status' => 'invalid_status',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'status']);

        // Unique slug validation
        $first = AboutSection::create([
            'title' => 'First Section',
            'slug' => 'unique-section',
            'status' => 'active',
        ]);

        $this->postJson('/api/admin/about-sections', [
            'title' => 'Another Section',
            'slug' => 'unique-section',
            'status' => 'active',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['slug']);

        // Ignore current record during update
        $this->putJson("/api/admin/about-sections/{$first->uuid}", [
            'title' => 'First Section Updated',
            'slug' => 'unique-section',
            'status' => 'active',
        ])->assertOk();
    }

    public function test_about_section_search_filters_and_stats(): void
    {
        $this->actingAs($this->admin(), 'admin');

        AboutSection::create([
            'title' => 'Founders and Story',
            'slug' => 'founders-and-story',
            'content' => 'Founded in 2020 by seasoned traders.',
            'section_type' => 'history',
            'sort_order' => 1,
            'status' => 'active',
        ]);

        AboutSection::create([
            'title' => 'Executive Leadership',
            'slug' => 'executive-leadership',
            'content' => 'Meet our executive leadership team.',
            'section_type' => 'team',
            'sort_order' => 2,
            'status' => 'inactive',
        ]);

        // Search test
        $this->getJson('/api/admin/about-sections?search=Founders')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'founders-and-story');

        // Filter by status
        $this->getJson('/api/admin/about-sections?status=inactive')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.slug', 'executive-leadership');

        // Filter by section_type
        $this->getJson('/api/admin/about-sections?section_type=team')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.section_type', 'team');

        // Stats test
        $response = $this->getJson('/api/admin/about-sections');
        $response->assertOk()
            ->assertJsonPath('stats.total', 2)
            ->assertJsonPath('stats.active', 1)
            ->assertJsonPath('stats.inactive', 1);
    }
}
