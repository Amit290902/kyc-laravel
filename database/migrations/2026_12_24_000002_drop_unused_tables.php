<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Drop all unused website, service, invoice, blog, and CMS tables
     * in strict reverse foreign-key dependency order.
     */
    public function up(): void
    {
        try {
            DB::statement('DROP VIEW IF EXISTS `client_services`');
        } catch (\Throwable $e) {
            // Ignore if view does not exist
        }

        // Drop child tables before parent tables to satisfy FK constraints cleanly
        $unusedTables = [
            'service_expiry_alert_logs',
            'invoices',
            'user_services',
            'service_pricings',
            'services',
            'service_categories',
            'service_category_types',
            'blog_post_tag',
            'blog_posts',
            'blog_categories',
            'blog_tags',
            'gallery_images',
            'galleries',
            'job_applications',
            'job_openings',
            'contents',
            'content_types',
            'about_sections',
            'contact_inquiries',
            'locations',
            'projects',
            'legal_pages',
            'faqs',
        ];

        foreach ($unusedTables as $table) {
            Schema::dropIfExists($table);
        }
    }

    public function down(): void
    {
        // Unused tables are intentionally removed for kyc-laravel.
    }
};
