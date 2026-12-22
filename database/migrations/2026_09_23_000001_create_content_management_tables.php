<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('content_types', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->string('status', 30)->default('active')->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('contents', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('content_type_id')->constrained('content_types')->cascadeOnDelete();
            $table->string('section')->default('General');
            $table->string('key')->index();
            $table->string('label');
            $table->string('type', 40)->default('text'); // text, textarea, rich_text, image, url, button_text
            $table->longText('value')->nullable();
            $table->string('image_path')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_protected')->default(true); // client cannot delete or change key
            $table->string('status', 30)->default('active')->index();
            $table->timestamps();

            $table->unique(['content_type_id', 'key']);
            $table->index(['content_type_id', 'section']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contents');
        Schema::dropIfExists('content_types');
    }
};
