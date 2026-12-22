<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\LegalPage;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminLegalPageTest extends TestCase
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

    public function test_guests_cannot_manage_legal_pages(): void
    {
        $this->getJson('/api/admin/legal-pages')->assertUnauthorized();
        $this->postJson('/api/admin/legal-pages', [])->assertUnauthorized();
        $this->getJson('/api/admin/legal-pages/fake-uuid')->assertUnauthorized();
        $this->putJson('/api/admin/legal-pages/fake-uuid', [])->assertUnauthorized();
        $this->deleteJson('/api/admin/legal-pages/fake-uuid')->assertUnauthorized();
    }

    public function test_legal_page_crud_lifecycle(): void
    {
        $this->actingAs($this->admin(), 'admin');

        // 1. Create
        $response = $this->postJson('/api/admin/legal-pages', [
            'page_type' => 'regulatory',
            'title' => 'Internal Redressal Policy',
            'content' => 'Comprehensive client grievance escalation steps.',
            'version' => '1.2',
            'effective_date' => '2026-03-01',
            'status' => 'published',
        ])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Internal Redressal Policy')
            ->assertJsonPath('data.slug', 'internal-redressal-policy')
            ->assertJsonPath('data.status', 'published');

        $uuid = $response->json('data.uuid');
        $this->assertNotEmpty($uuid);

        // 2. Read
        $this->getJson("/api/admin/legal-pages/{$uuid}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Internal Redressal Policy')
            ->assertJsonPath('data.version', '1.2');

        // 3. Update
        $this->putJson("/api/admin/legal-pages/{$uuid}", [
            'title' => 'Updated Internal Redressal Policy',
            'version' => '1.3',
        ])
            ->assertOk()
            ->assertJsonPath('data.title', 'Updated Internal Redressal Policy')
            ->assertJsonPath('data.version', '1.3');

        // 4. Delete
        $this->deleteJson("/api/admin/legal-pages/{$uuid}")
            ->assertOk();

        $this->assertDatabaseMissing('legal_pages', ['uuid' => $uuid]);
    }

    public function test_legal_page_validation_rules(): void
    {
        $this->actingAs($this->admin(), 'admin');

        // Missing required fields
        $this->postJson('/api/admin/legal-pages', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'content']);
    }

    public function test_legal_page_search_and_filters(): void
    {
        $this->actingAs($this->admin(), 'admin');

        LegalPage::create([
            'page_type' => 'regulatory',
            'title' => 'SEBI Standard Disclaimer',
            'slug' => 'sebi-disclaimer',
            'content' => 'Standard warning content.',
            'status' => 'published',
        ]);

        LegalPage::create([
            'page_type' => 'legal',
            'title' => 'Privacy Terms',
            'slug' => 'privacy-terms',
            'content' => 'Data privacy rules.',
            'status' => 'draft',
        ]);

        // Search
        $searchResponse = $this->getJson('/api/admin/legal-pages?search=SEBI')
            ->assertOk();
        $this->assertCount(1, $searchResponse->json('data'));
        $this->assertEquals('SEBI Standard Disclaimer', $searchResponse->json('data.0.title'));

        // Status Filter
        $statusResponse = $this->getJson('/api/admin/legal-pages?status=draft')
            ->assertOk();
        $this->assertCount(1, $statusResponse->json('data'));
        $this->assertEquals('Privacy Terms', $statusResponse->json('data.0.title'));
    }

    public function test_inactive_legal_page_is_hidden_from_website_and_returns_404(): void
    {
        // Active page is visible
        $activePage = LegalPage::create([
            'page_type' => 'regulatory',
            'title' => 'Custom Test Policy',
            'slug' => 'custom-test-policy',
            'content' => '<p>Active policy content</p>',
            'status' => 'published',
        ]);

        $this->get('/legal/custom-test-policy')->assertOk();

        // Making the page inactive hides it from the website completely (404)
        $activePage->update(['status' => 'inactive']);

        $this->get('/legal/custom-test-policy')->assertNotFound();

        // Also test standard page like disclaimer when set to inactive
        $disclaimer = LegalPage::create([
            'page_type' => 'regulatory',
            'title' => 'Disclaimer',
            'slug' => 'disclaimer',
            'content' => '<p>Custom disclaimer</p>',
            'status' => 'inactive',
        ]);

        $this->get('/disclaimer')->assertNotFound();

        // And footer links do not contain the inactive page
        $siteData = app(\App\Services\SiteDataService::class);
        $footerLinks = $siteData->getFooterRegulatoryLinks();
        $footerSlugs = collect($footerLinks)->pluck('url')->map(fn ($u) => basename($u))->toArray();

        $this->assertNotContains('disclaimer', $footerSlugs);
        $this->assertNotContains('custom-test-policy', $footerSlugs);
    }
}
