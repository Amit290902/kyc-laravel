<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('service_category_types', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->string('status', 30)->default('active')->index();
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::table('service_categories', function (Blueprint $table) {
            $table->foreignId('service_category_type_id')->nullable()->after('id')->constrained('service_category_types')->nullOnDelete();
        });

        Schema::create('service_pricings', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('service_id')->constrained('services')->cascadeOnDelete();
            $table->string('duration'); // e.g. Consultation charge, Half Yearly, Yearly
            $table->decimal('price', 12, 2)->nullable();
            $table->string('price_display')->nullable(); // e.g. Rs. 85,000 + 18% GST
            $table->boolean('gst_applicable')->default(true);
            $table->json('features')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->string('status', 30)->default('active')->index();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_pricings');
        Schema::table('service_categories', function (Blueprint $table) {
            $table->dropForeign(['service_category_type_id']);
            $table->dropColumn('service_category_type_id');
        });
        Schema::dropIfExists('service_category_types');
    }
};
