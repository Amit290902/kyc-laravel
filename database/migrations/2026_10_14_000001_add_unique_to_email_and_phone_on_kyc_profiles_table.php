<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Sanitize any empty strings to NULL so they don't violate uniqueness in MySQL
        DB::table('kyc_profiles')->where('email', '')->update(['email' => null]);
        DB::table('kyc_profiles')->where('phone', '')->update(['phone' => null]);

        // 2. Add unique indexes to email and phone
        Schema::table('kyc_profiles', function (Blueprint $table) {
            if (!Schema::hasIndex('kyc_profiles', 'kyc_profiles_email_unique')) {
                $table->unique('email', 'kyc_profiles_email_unique');
            }
            if (!Schema::hasIndex('kyc_profiles', 'kyc_profiles_phone_unique')) {
                $table->unique('phone', 'kyc_profiles_phone_unique');
            }
        });
    }

    public function down(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            if (Schema::hasIndex('kyc_profiles', 'kyc_profiles_email_unique')) {
                $table->dropUnique('kyc_profiles_email_unique');
            }
            if (Schema::hasIndex('kyc_profiles', 'kyc_profiles_phone_unique')) {
                $table->dropUnique('kyc_profiles_phone_unique');
            }
        });
    }
};
