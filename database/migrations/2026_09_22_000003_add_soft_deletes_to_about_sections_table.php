<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('about_sections') && ! Schema::hasColumn('about_sections', 'deleted_at')) {
            Schema::table('about_sections', function (Blueprint $table) {
                $table->softDeletes();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('about_sections') && Schema::hasColumn('about_sections', 'deleted_at')) {
            Schema::table('about_sections', function (Blueprint $table) {
                $table->dropSoftDeletes();
            });
        }
    }
};
