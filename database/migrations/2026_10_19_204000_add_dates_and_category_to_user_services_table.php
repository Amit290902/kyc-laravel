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
        if (Schema::hasTable('user_services')) {
            Schema::table('user_services', function (Blueprint $table) {
                if (! Schema::hasColumn('user_services', 'service_category_id')) {
                    $table->foreignId('service_category_id')->nullable()->after('service_id')->constrained('service_categories')->nullOnDelete();
                }
                if (! Schema::hasColumn('user_services', 'service_name')) {
                    $table->string('service_name', 255)->nullable()->after('service_category_id');
                }
                if (! Schema::hasColumn('user_services', 'category_name')) {
                    $table->string('category_name', 255)->nullable()->after('service_name');
                }
                if (! Schema::hasColumn('user_services', 'plan_name')) {
                    $table->string('plan_name', 255)->nullable()->after('service_pricing_id');
                }
                if (! Schema::hasColumn('user_services', 'start_date')) {
                    $table->date('start_date')->nullable()->after('plan_name');
                }
                if (! Schema::hasColumn('user_services', 'end_date')) {
                    $table->date('end_date')->nullable()->after('start_date');
                }
            });
        }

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

        if (Schema::hasTable('user_services')) {
            Schema::table('user_services', function (Blueprint $table) {
                if (Schema::hasColumn('user_services', 'service_category_id')) {
                    $table->dropConstrainedForeignId('service_category_id');
                }
                $dropCols = array_values(array_filter(
                    ['service_name', 'category_name', 'plan_name', 'start_date', 'end_date'],
                    fn ($col) => Schema::hasColumn('user_services', $col)
                ));
                if (! empty($dropCols)) {
                    $table->dropColumn($dropCols);
                }
            });
        }
    }
};
