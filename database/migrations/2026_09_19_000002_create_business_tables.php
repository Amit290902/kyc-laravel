<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private function identity(Blueprint $table): void
    {
        $table->id();
        $table->uuid('uuid')->unique();
    }

    private function status(Blueprint $table, string $default = 'active'): void
    {
        $table->string('status', 30)->default($default)->index();
    }

    public function up(): void
    {
        Schema::create('kyc_profiles', function (Blueprint $t) {
            $this->identity($t);
            $t->foreignId('user_id')->unique()->constrained()->restrictOnDelete();
            $t->string('pan_number', 10)->nullable()->unique();
            $t->char('aadhaar_last_four', 4)->nullable();
            $t->date('date_of_birth')->nullable();
            $t->string('father_name')->nullable();
            $t->text('address')->nullable();
            $t->string('city')->nullable();
            $t->string('state')->nullable();
            $t->string('pincode', 12)->nullable();
            $t->string('verification_status', 30)->default('pending')->index();
            $t->timestamp('verified_at')->nullable();
            $t->text('rejection_reason')->nullable();
            $t->timestamps();
        });
        Schema::create('about_sections', function (Blueprint $t) {
            $this->identity($t);
            $t->string('title');
            $t->string('slug')->unique();
            $t->longText('content')->nullable();
            $t->string('image')->nullable();
            $t->string('section_type')->default('general');
            $t->unsignedInteger('sort_order')->default(0);
            $this->status($t);
            $t->timestamps();
        });
        Schema::create('contact_inquiries', function (Blueprint $t) {
            $this->identity($t);
            $t->string('name');
            $t->string('email');
            $t->string('phone', 25)->nullable();
            $t->string('subject');
            $t->text('message');
            $this->status($t, 'new');
            $t->text('admin_notes')->nullable();
            $t->timestamps();
        });
        Schema::create('service_categories', function (Blueprint $t) {
            $this->identity($t);
            $t->string('name');
            $t->string('slug')->unique();
            $t->text('description')->nullable();
            $t->string('image')->nullable();
            $this->status($t);
            $t->unsignedInteger('sort_order')->default(0);
            $t->timestamps();
        });
        Schema::create('services', function (Blueprint $t) {
            $this->identity($t);
            $t->foreignId('category_id')->nullable()->constrained('service_categories')->nullOnDelete();
            $t->string('name');
            $t->string('slug')->unique();
            $t->text('short_description')->nullable();
            $t->longText('description')->nullable();
            $t->string('image')->nullable();
            $t->string('icon')->nullable();
            $t->json('features')->nullable();
            $t->decimal('price', 12, 2)->nullable();
            $t->string('duration')->nullable();
            $this->status($t);
            $t->unsignedInteger('sort_order')->default(0);
            $t->timestamps();
        });
        Schema::create('locations', function (Blueprint $t) {
            $this->identity($t);
            $t->string('name');
            $t->string('slug')->unique();
            $t->text('address')->nullable();
            $t->string('city')->nullable();
            $t->string('state')->nullable();
            $t->string('country')->default('India');
            $t->string('pincode', 12)->nullable();
            $t->decimal('latitude', 10, 7)->nullable();
            $t->decimal('longitude', 10, 7)->nullable();
            $t->string('phone', 25)->nullable();
            $t->string('email')->nullable();
            $t->text('map_url')->nullable();
            $this->status($t);
            $t->timestamps();
            $t->softDeletes();
        });
        Schema::create('projects', function (Blueprint $t) {
            $this->identity($t);
            $t->string('title');
            $t->string('slug')->unique();
            $t->text('short_description')->nullable();
            $t->longText('description')->nullable();
            $t->string('client_name')->nullable();
            $t->string('category')->nullable();
            $t->string('thumbnail')->nullable();
            $t->text('project_url')->nullable();
            $t->date('completion_date')->nullable();
            $this->status($t);
            $t->unsignedInteger('sort_order')->default(0);
            $t->timestamps();
            $t->softDeletes();
        });
        Schema::create('legal_pages', function (Blueprint $t) {
            $this->identity($t);
            $t->string('page_type');
            $t->string('title');
            $t->string('slug')->unique();
            $t->longText('content');
            $t->string('version')->default('1.0');
            $t->date('effective_date')->nullable();
            $this->status($t, 'draft');
            $t->timestamps();
        });
        Schema::create('job_openings', function (Blueprint $t) {
            $this->identity($t);
            $t->string('title');
            $t->string('slug')->unique();
            $t->string('department')->nullable();
            $t->string('location')->nullable();
            $t->string('employment_type');
            $t->unsignedTinyInteger('experience_min')->default(0);
            $t->unsignedTinyInteger('experience_max')->nullable();
            $t->decimal('salary_min', 14, 2)->nullable();
            $t->decimal('salary_max', 14, 2)->nullable();
            $t->longText('description');
            $t->longText('responsibilities')->nullable();
            $t->longText('requirements')->nullable();
            $t->text('benefits')->nullable();
            $t->date('application_deadline')->nullable();
            $this->status($t, 'draft');
            $t->timestamps();
        });
        Schema::create('job_applications', function (Blueprint $t) {
            $this->identity($t);
            $t->foreignId('job_opening_id')->constrained()->restrictOnDelete();
            $t->string('name');
            $t->string('email');
            $t->string('phone', 25)->nullable();
            $t->string('resume_path');
            $t->text('cover_letter')->nullable();
            $t->decimal('experience', 5, 2)->nullable();
            $this->status($t, 'pending');
            $t->timestamps();
        });
        Schema::create('blog_categories', function (Blueprint $t) {
            $this->identity($t);
            $t->string('name');
            $t->string('slug')->unique();
            $t->text('description')->nullable();
            $this->status($t);
            $t->timestamps();
        });
        Schema::create('blog_posts', function (Blueprint $t) {
            $this->identity($t);
            $t->foreignId('category_id')->nullable()->constrained('blog_categories')->nullOnDelete();
            $t->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $t->string('title');
            $t->string('slug')->unique();
            $t->text('excerpt')->nullable();
            $t->longText('content');
            $t->string('featured_image')->nullable();
            $this->status($t, 'draft');
            $t->timestamp('published_at')->nullable()->index();
            $t->string('meta_title')->nullable();
            $t->text('meta_description')->nullable();
            $t->timestamps();
        });
        Schema::create('blog_tags', function (Blueprint $t) {
            $this->identity($t);
            $t->string('name');
            $t->string('slug')->unique();
            $t->timestamps();
        });
        Schema::create('blog_post_tag', function (Blueprint $t) {
            $t->foreignId('blog_post_id')->constrained()->cascadeOnDelete();
            $t->foreignId('tag_id')->constrained('blog_tags')->cascadeOnDelete();
            $t->timestamp('created_at')->useCurrent();
            $t->primary(['blog_post_id', 'tag_id']);
        });
        Schema::create('galleries', function (Blueprint $t) {
            $this->identity($t);
            $t->string('title');
            $t->string('slug')->unique();
            $t->text('description')->nullable();
            $t->string('cover_image')->nullable();
            $this->status($t);
            $t->unsignedInteger('sort_order')->default(0);
            $t->timestamps();
        });
        Schema::create('gallery_images', function (Blueprint $t) {
            $this->identity($t);
            $t->foreignId('gallery_id')->constrained()->cascadeOnDelete();
            $t->string('image');
            $t->string('title')->nullable();
            $t->text('caption')->nullable();
            $t->string('alt_text')->nullable();
            $t->unsignedInteger('sort_order')->default(0);
            $this->status($t);
            $t->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['gallery_images', 'galleries', 'blog_post_tag', 'blog_tags', 'blog_posts', 'blog_categories', 'job_applications', 'job_openings', 'legal_pages', 'projects', 'locations', 'services', 'service_categories', 'contact_inquiries', 'about_sections', 'kyc_profiles'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
