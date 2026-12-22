<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            $table->string('gender', 20)->nullable()->after('date_of_birth');
            $table->string('marital_status', 30)->nullable()->after('gender');
            $table->string('mother_name')->nullable()->after('father_name');
            $table->string('aadhaar_number', 20)->nullable()->after('aadhaar_last_four');
            $table->text('address_line2')->nullable()->after('address');
            $table->string('country', 50)->default('India')->after('pincode');
            $table->string('occupation', 100)->nullable()->after('country');
            $table->string('income_range', 100)->nullable()->after('occupation');
            $table->string('experience', 100)->nullable()->after('income_range');
            $table->boolean('is_pep')->default(false)->after('experience');
            $table->string('pan_document')->nullable()->after('is_pep');
            $table->string('aadhaar_front_image')->nullable()->after('pan_document');
            $table->string('aadhaar_back_image')->nullable()->after('aadhaar_front_image');
            $table->text('admin_remarks')->nullable()->after('rejection_reason');
        });
    }

    public function down(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            $table->dropColumn([
                'gender',
                'marital_status',
                'mother_name',
                'aadhaar_number',
                'address_line2',
                'country',
                'occupation',
                'income_range',
                'experience',
                'is_pep',
                'pan_document',
                'aadhaar_front_image',
                'aadhaar_back_image',
                'admin_remarks',
            ]);
        });
    }
};
