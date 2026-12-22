<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_services', function (Blueprint $table) {
            if (! Schema::hasColumn('user_services', 'custom_price')) {
                $table->decimal('custom_price', 12, 2)->nullable()->after('plan_name');
            }
            if (! Schema::hasColumn('user_services', 'gst_applicable')) {
                $table->boolean('gst_applicable')->nullable()->after('custom_price');
            }
        });
    }

    public function down(): void
    {
        Schema::table('user_services', function (Blueprint $table) {
            foreach (['custom_price', 'gst_applicable'] as $column) {
                if (Schema::hasColumn('user_services', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
