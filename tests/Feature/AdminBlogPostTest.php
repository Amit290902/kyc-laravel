<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Models\LegalPage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminBlogPostTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): Admin
    {
        return Admin::create([
            'name' => 'Blog Admin',
            'email' => 'blogadmin@example.test',
            'role' => 'super_admin',
            'password' => 'Password123!',
        ]);
    }

    public function test_guests_cannot_manage_blogs(): void
    {
        $this->getJson('/api/admin/blogs')->assertUnauthorized();
        $this->postJson('/api/admin/blogs', [])->assertUnauthorized();
        $this->getJson('/api/admin/blogs/fake-uuid')->assertUnauthorized();
        $this->putJson('/api/admin/blogs/fake-uuid', [])->assertUnauthorized();
        $this->deleteJson('/api/admin/blogs/fake-uuid')->assertUnauthorized();
    }

    public function test_blog_post_crud_lifecycle_and_image(): void
    {
        Storage::fake('public');
        $this->actingAs($this->admin(), 'admin');

        $category = BlogCategory::create([
            'name' => 'Market Insights',
            'slug' => 'market-insights',
            'status' => 'active',
        ]);

        $file = UploadedFile::fake()->image('test_post.jpg', 600, 400);

        // 1. Create
        $response = $this->post('/api/admin/blogs', [
            'category_id' => $category->id,
            'title' => 'Weekly Options Strategy',
            'excerpt' => 'An in-depth analysis of volatility index behavior.',
            'content' => '<p>Options sellers should structure iron condors around standard deviation bounds.</p>',
            'featured_image' => $file,
            'status' => 'active',
        ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Weekly Options Strategy')
            ->assertJsonPath('data.slug', 'weekly-options-strategy')
            ->assertJsonPath('data.status', 'active');

        $postId = $response->json('data.id');
        $uuid = $response->json('data.uuid');
        $imagePath = $response->json('data.featured_image');
        $this->assertNotEmpty($imagePath);
        Storage::disk('public')->assertExists($imagePath);

        // 2. Read
        $this->getJson("/api/admin/blogs/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Weekly Options Strategy')
            ->assertJsonPath('data.category.slug', 'market-insights');

        // 3. Update
        $this->putJson("/api/admin/blogs/{$uuid}", [
            'title' => 'Weekly Options Strategy Updated',
            'status' => 'inactive',
        ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Weekly Options Strategy Updated')
            ->assertJsonPath('data.status', 'inactive');

        // 4. Delete
        $this->deleteJson("/api/admin/blogs/{$uuid}")
            ->assertOk();

        $this->assertDatabaseMissing('blog_posts', ['id' => $postId]);
        Storage::disk('public')->assertMissing($imagePath);
    }

    public function test_blog_validation_rules(): void
    {
        $this->actingAs($this->admin(), 'admin');

        $this->postJson('/api/admin/blogs', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'content']);
    }

    public function test_website_blogs_and_research_dynamic_api(): void
    {
        $activePost = BlogPost::create([
            'title' => 'Active High-Conviction Research',
            'slug' => 'active-high-conviction-research',
            'excerpt' => 'Active excerpt summary',
            'content' => '<p>Active research content</p>',
            'status' => 'active',
            'published_at' => now(),
        ]);

        $inactivePost = BlogPost::create([
            'title' => 'Draft Secret Setup',
            'slug' => 'draft-secret-setup',
            'excerpt' => 'Hidden excerpt',
            'content' => '<p>Hidden content</p>',
            'status' => 'inactive',
            'published_at' => now(),
        ]);

        // 1. /api/website/blogs returns only active posts
        $blogsRes = $this->getJson('/api/website/blogs')->assertOk();
        $slugs = collect($blogsRes->json('data'))->pluck('slug');
        $this->assertTrue($slugs->contains('active-high-conviction-research'));
        $this->assertFalse($slugs->contains('draft-secret-setup'));

        // 2. /api/website/research alias works
        $researchRes = $this->getJson('/api/website/research')->assertOk();
        $this->assertEquals($blogsRes->json('count'), $researchRes->json('count'));

        // 3. /api/website/blogs/{slug} single post
        $this->getJson('/api/website/blogs/active-high-conviction-research')
            ->assertOk()
            ->assertJsonPath('data.title', 'Active High-Conviction Research');

        $this->getJson('/api/website/blogs/draft-secret-setup')
            ->assertNotFound();

        // 4. Public web research page renders dynamic posts
        $this->get('/research')
            ->assertOk()
            ->assertSee('Active High-Conviction Research')
            ->assertDontSee('Draft Secret Setup');
    }

    public function test_website_dynamic_legal_pages(): void
    {
        $activePage = LegalPage::create([
            'page_type' => 'regulatory',
            'title' => 'Special Investor Charter',
            'slug' => 'special-investor-charter',
            'content' => '<p>Mandatory investor rights and guidelines.</p>',
            'status' => 'published',
            'version' => '2.0',
            'effective_date' => '2026-04-01',
        ]);

        $inactivePage = LegalPage::create([
            'page_type' => 'legal',
            'title' => 'Internal Draft Notes',
            'slug' => 'internal-draft-notes',
            'content' => '<p>Confidential compliance notes.</p>',
            'status' => 'archived',
        ]);

        // 1. /api/website/legal-pages list
        $listRes = $this->getJson('/api/website/legal-pages')->assertOk();
        $slugs = collect($listRes->json('data'))->pluck('slug');
        $this->assertTrue($slugs->contains('special-investor-charter'));
        $this->assertFalse($slugs->contains('internal-draft-notes'));

        // 2. /api/website/legal/{slug}
        $this->getJson('/api/website/legal/special-investor-charter')
            ->assertOk()
            ->assertJsonPath('data.title', 'Special Investor Charter')
            ->assertJsonPath('data.version', '2.0');

        $this->getJson('/api/website/legal/internal-draft-notes')
            ->assertNotFound();

        // 3. Public Blade web route /legal/{slug}
        $this->get('/legal/special-investor-charter')
            ->assertOk()
            ->assertSee('Special Investor Charter')
            ->assertSee('Mandatory investor rights and guidelines.', false);

        $this->get('/legal/internal-draft-notes')
            ->assertNotFound();
    }
}
