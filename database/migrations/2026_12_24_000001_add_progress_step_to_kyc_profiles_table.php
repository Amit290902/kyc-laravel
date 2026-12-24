<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('kyc_profiles', 'progress_step')) {
                $table->unsignedTinyInteger('progress_step')->default(1)->after('verification_status');
            }
            if (! Schema::hasColumn('kyc_profiles', 'is_completed')) {
                $table->boolean('is_completed')->default(false)->after('progress_step');
            }
        });
    }

    public function down(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            if (Schema::hasColumn('kyc_profiles', 'is_completed')) {
                $table->dropColumn('is_completed');
            }
            if (Schema::hasColumn('kyc_profiles', 'progress_step')) {
                $table->dropColumn('progress_step');
            }
        });
    }
};
