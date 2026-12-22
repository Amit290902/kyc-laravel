<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            if (!Schema::hasColumn('kyc_profiles', 'full_name')) {
                $table->string('full_name')->nullable()->after('user_id');
            }
            if (!Schema::hasColumn('kyc_profiles', 'email')) {
                $table->string('email')->nullable()->after('full_name');
            }
            if (!Schema::hasColumn('kyc_profiles', 'phone')) {
                $table->string('phone', 30)->nullable()->after('email');
            }
            if (!Schema::hasColumn('kyc_profiles', 'pan_back_image')) {
                $table->string('pan_back_image')->nullable()->after('pan_document');
            }
            if (!Schema::hasColumn('kyc_profiles', 'declaration_accepted')) {
                $table->boolean('declaration_accepted')->default(true)->after('aadhaar_back_image');
            }
            if (!Schema::hasColumn('kyc_profiles', 'declaration_accepted_at')) {
                $table->timestamp('declaration_accepted_at')->nullable()->after('declaration_accepted');
            }
            if (!Schema::hasColumn('kyc_profiles', 'ip_address')) {
                $table->string('ip_address', 45)->nullable()->after('declaration_accepted_at');
            }
            if (!Schema::hasColumn('kyc_profiles', 'user_agent')) {
                $table->text('user_agent')->nullable()->after('ip_address');
            }
        });
    }

    public function down(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            $cols = [
                'full_name',
                'email',
                'phone',
                'pan_back_image',
                'declaration_accepted',
                'declaration_accepted_at',
                'ip_address',
                'user_agent',
            ];
            foreach ($cols as $col) {
                if (Schema::hasColumn('kyc_profiles', $col)) {
                    $table->dropColumn($col);
                }
            }
        });
    }
};
