<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('user_services', function (Blueprint $table) {
            $table->foreignId('service_category_id')->nullable()->after('service_id')->constrained('service_categories')->nullOnDelete();
            $table->string('service_name', 255)->nullable()->after('service_category_id');
            $table->string('category_name', 255)->nullable()->after('service_name');
            $table->string('plan_name', 255)->nullable()->after('service_pricing_id');
            $table->date('start_date')->nullable()->after('plan_name');
            $table->date('end_date')->nullable()->after('start_date');
        });

        // Create client_services view for seamless compatibility
        try {
            DB::statement('CREATE OR REPLACE VIEW client_services AS SELECT * FROM user_services');
        } catch (\Throwable $e) {
            // Ignore if DB driver doesn't support views in some environments
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        try {
            DB::statement('DROP VIEW IF EXISTS client_services');
        } catch (\Throwable $e) {}

        Schema::table('user_services', function (Blueprint $table) {
            $table->dropForeign(['service_category_id']);
            $table->dropColumn([
                'service_category_id',
                'service_name',
                'category_name',
                'plan_name',
                'start_date',
                'end_date',
            ]);
        });
    }
};
