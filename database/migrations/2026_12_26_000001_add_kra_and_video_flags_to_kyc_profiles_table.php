<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('kyc_profiles', 'kra_email')) {
                $table->string('kra_email')->nullable()->after('email');
            }
            if (! Schema::hasColumn('kyc_profiles', 'is_kvl_verified')) {
                $table->boolean('is_kvl_verified')->default(false)->after('verification_status');
            }
            if (! Schema::hasColumn('kyc_profiles', 'is_video_verified')) {
                $table->boolean('is_video_verified')->default(false)->after('is_kvl_verified');
            }
            if (! Schema::hasColumn('kyc_profiles', 'video_verification_path')) {
                $table->string('video_verification_path')->nullable()->after('digio_video_media_path');
            }
            if (! Schema::hasColumn('kyc_profiles', 'kra_payload')) {
                $table->json('kra_payload')->nullable()->after('digio_payload');
            }
        });
    }

    public function down(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            $cols = array_filter([
                Schema::hasColumn('kyc_profiles', 'kra_email') ? 'kra_email' : null,
                Schema::hasColumn('kyc_profiles', 'is_kvl_verified') ? 'is_kvl_verified' : null,
                Schema::hasColumn('kyc_profiles', 'is_video_verified') ? 'is_video_verified' : null,
                Schema::hasColumn('kyc_profiles', 'video_verification_path') ? 'video_verification_path' : null,
                Schema::hasColumn('kyc_profiles', 'kra_payload') ? 'kra_payload' : null,
            ]);
            if (! empty($cols)) {
                $table->dropColumn(array_values($cols));
            }
        });
    }
};
