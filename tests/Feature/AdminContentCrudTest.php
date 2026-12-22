<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Content;
use App\Models\ContentType;
use Database\Seeders\SiteDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminContentCrudTest extends TestCase
{
    use RefreshDatabase;

    protected Admin $admin;
    protected ContentType $homeType;
    protected ContentType $aboutType;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SiteDataSeeder::class);

        $this->admin = Admin::firstOrCreate(
            ['email' => 'admin@trading.local'],
            [
                'name' => 'Admin User',
                'role' => 'super_admin',
                'password' => bcrypt('Admin@12345'),
            ]
        );

        $this->homeType = ContentType::create([
            'name' => 'Home',
            'slug' => 'home',
            'description' => 'Homepage content',
            'sort_order' => 1,
            'status' => 'active',
        ]);

        $this->aboutType = ContentType::create([
            'name' => 'About',
            'slug' => 'about',
            'description' => 'About Us content',
            'sort_order' => 2,
            'status' => 'active',
        ]);
    }

    public function test_content_parent_child_relationship_and_same_key_in_different_content_types(): void
    {
        // 1. Create Hero Section under Home
        $resHomeHero = $this->actingAs($this->admin, 'admin')->postJson('/api/admin/contents', [
            'content_type_id' => $this->homeType->id,
            'section' => 'Hero Section',
            'key' => 'hero_section',
            'label' => 'Home Hero Headline',
            'type' => 'text',
            'value' => 'Welcome to Home',
            'sort_order' => 1,
            'status' => 'active',
        ]);
        $resHomeHero->assertStatus(201);

        // 2. Create CTA Section under Home
        $resHomeCta = $this->actingAs($this->admin, 'admin')->postJson('/api/admin/contents', [
            'content_type_id' => $this->homeType->id,
            'section' => 'CTA Section',
            'key' => 'cta_section',
            'label' => 'Home CTA Button',
            'type' => 'button_text',
            'value' => 'Get Started',
            'sort_order' => 2,
            'status' => 'active',
        ]);
        $resHomeCta->assertStatus(201);

        // 3. Create Hero Section under About with the SAME key 'hero_section'
        // This MUST succeed because it belongs to a different Content Type!
        $resAboutHero = $this->actingAs($this->admin, 'admin')->postJson('/api/admin/contents', [
            'content_type_id' => $this->aboutType->id,
            'section' => 'Hero Section',
            'key' => 'hero_section',
            'label' => 'About Hero Headline',
            'type' => 'text',
            'value' => 'About Our Firm',
            'sort_order' => 1,
            'status' => 'active',
        ]);
        $resAboutHero->assertStatus(201);

        // 4. Duplicate key under SAME Content Type MUST fail with 422
        $resDuplicate = $this->actingAs($this->admin, 'admin')->postJson('/api/admin/contents', [
            'content_type_id' => $this->homeType->id,
            'section' => 'Hero Section',
            'key' => 'hero_section',
            'label' => 'Duplicate Home Hero',
            'type' => 'text',
            'value' => 'Duplicate',
            'sort_order' => 99,
            'status' => 'active',
        ]);
        $resDuplicate->assertStatus(422);

        // 5. Verify Parent-Child filtering:
        // Filtering by content_type_id = Home MUST return only Home contents
        $listHome = $this->actingAs($this->admin, 'admin')->getJson("/api/admin/contents?content_type_id={$this->homeType->id}");
        $listHome->assertStatus(200);
        $homeItems = $listHome->json('data.contents');
        $this->assertCount(2, $homeItems);
        $homeKeys = array_column($homeItems, 'key');
        $this->assertContains('hero_section', $homeKeys);
        $this->assertContains('cta_section', $homeKeys);
        $this->assertEquals('Welcome to Home', $homeItems[0]['value']);

        // Filtering by content_type_id = About MUST return only About contents
        $listAbout = $this->actingAs($this->admin, 'admin')->getJson("/api/admin/contents?content_type_id={$this->aboutType->id}");
        $listAbout->assertStatus(200);
        $aboutItems = $listAbout->json('data.contents');
        $this->assertCount(1, $aboutItems);
        $this->assertEquals('About Hero Headline', $aboutItems[0]['label']);
        $this->assertEquals('About Our Firm', $aboutItems[0]['value']);
        $this->assertEquals($this->aboutType->id, $aboutItems[0]['content_type_id']);
    }

    public function test_content_crud_lifecycle_and_protection(): void
    {
        // Create custom content
        $createRes = $this->actingAs($this->admin, 'admin')->postJson('/api/admin/contents', [
            'content_type_id' => $this->homeType->id,
            'section' => 'Custom Section',
            'key' => 'custom_promo',
            'label' => 'Festive Offer Banner',
            'type' => 'textarea',
            'value' => 'Get 20% discount on yearly plans',
            'sort_order' => 10,
            'status' => 'active',
        ]);
        $createRes->assertStatus(201);
        $id = $createRes->json('data.id');

        // Show
        $showRes = $this->actingAs($this->admin, 'admin')->getJson("/api/admin/contents/{$id}");
        $showRes->assertStatus(200);
        $this->assertEquals('Festive Offer Banner', $showRes->json('data.label'));
        $this->assertEquals('Home', $showRes->json('data.content_type_name'));

        // Update
        $updateRes = $this->actingAs($this->admin, 'admin')->putJson("/api/admin/contents/{$id}", [
            'label' => 'Updated Festive Offer Banner',
            'section' => 'Promotions',
            'type' => 'rich_text',
            'value' => '<strong>Updated 25% discount!</strong>',
            'sort_order' => 5,
            'status' => 'inactive',
        ]);
        $updateRes->assertStatus(200);
        $this->assertDatabaseHas('contents', [
            'id' => $id,
            'label' => 'Updated Festive Offer Banner',
            'section' => 'Promotions',
            'status' => 'inactive',
        ]);

        // Delete custom content
        $deleteRes = $this->actingAs($this->admin, 'admin')->deleteJson("/api/admin/contents/{$id}");
        $deleteRes->assertStatus(200);
        $this->assertDatabaseMissing('contents', ['id' => $id]);
    }

    public function test_website_api_content_endpoint_separation_and_status_filtering(): void
    {
        // Active content under Home
        Content::create([
            'content_type_id' => $this->homeType->id,
            'section' => 'Hero',
            'key' => 'home_hero',
            'label' => 'Home Hero',
            'type' => 'text',
            'value' => 'Home Hero Live',
            'sort_order' => 1,
            'status' => 'active',
        ]);

        // Inactive content under Home
        Content::create([
            'content_type_id' => $this->homeType->id,
            'section' => 'Hero',
            'key' => 'home_draft',
            'label' => 'Home Draft',
            'type' => 'text',
            'value' => 'Hidden Draft',
            'sort_order' => 2,
            'status' => 'inactive',
        ]);

        // Active content under About
        Content::create([
            'content_type_id' => $this->aboutType->id,
            'section' => 'Mission',
            'key' => 'about_mission',
            'label' => 'About Mission',
            'type' => 'text',
            'value' => 'About Mission Statement',
            'sort_order' => 1,
            'status' => 'active',
        ]);

        // Request /api/website/content/home
        $homeRes = $this->getJson('/api/website/content/home');
        $homeRes->assertStatus(200);
        $this->assertEquals('home', $homeRes->json('page'));
        $this->assertEquals('Home Hero Live', $homeRes->json('sections.home_hero'));
        // Inactive must NOT be returned!
        $this->assertArrayNotHasKey('home_draft', $homeRes->json('sections'));
        // About content must NOT be in Home response!
        $this->assertArrayNotHasKey('about_mission', $homeRes->json('sections'));

        // Request /api/website/content/about
        $aboutRes = $this->getJson('/api/website/content/about');
        $aboutRes->assertStatus(200);
        $this->assertEquals('about', $aboutRes->json('page'));
        $this->assertEquals('About Mission Statement', $aboutRes->json('sections.about_mission'));
        // Home content must NOT be in About response!
        $this->assertArrayNotHasKey('home_hero', $aboutRes->json('sections'));
    }

    public function test_image_upload_and_stream_endpoint(): void
    {
        Storage::fake('public');

        $imageFile = UploadedFile::fake()->create('banner.png', 500, 'image/png');

        $res = $this->actingAs($this->admin, 'admin')->post('/api/admin/contents', [
            'content_type_id' => $this->homeType->id,
            'section' => 'Visuals',
            'key' => 'hero_background',
            'label' => 'Hero Background Image',
            'type' => 'image',
            'sort_order' => 1,
            'status' => 'active',
            'image' => $imageFile,
        ], ['Accept' => 'application/json']);

        $res->assertStatus(201);
        $contentId = $res->json('data.id');

        $content = Content::findOrFail($contentId);
        $this->assertNotNull($content->image_path);
        Storage::disk('public')->assertExists($content->image_path);

        // Test image streaming route
        $streamRes = $this->actingAs($this->admin, 'admin')->get("/api/admin/contents/{$content->id}/image");
        $streamRes->assertStatus(200);
    }
}
