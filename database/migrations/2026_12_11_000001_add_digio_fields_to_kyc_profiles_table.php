<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            if (! Schema::hasColumn('kyc_profiles', 'digio_request_id')) {
                $table->string('digio_request_id')->nullable()->index()->after('verification_status');
            }
            if (! Schema::hasColumn('kyc_profiles', 'digio_customer_identifier')) {
                $table->string('digio_customer_identifier')->nullable()->after('digio_request_id');
            }
            if (! Schema::hasColumn('kyc_profiles', 'digio_access_token')) {
                $table->string('digio_access_token')->nullable()->after('digio_customer_identifier');
            }
            if (! Schema::hasColumn('kyc_profiles', 'digio_workflow_url')) {
                $table->text('digio_workflow_url')->nullable()->after('digio_access_token');
            }
            if (! Schema::hasColumn('kyc_profiles', 'digio_status')) {
                $table->string('digio_status')->nullable()->after('digio_workflow_url');
            }
            if (! Schema::hasColumn('kyc_profiles', 'digio_verified_at')) {
                $table->timestamp('digio_verified_at')->nullable()->after('digio_status');
            }
            if (! Schema::hasColumn('kyc_profiles', 'digio_payload')) {
                $table->json('digio_payload')->nullable()->after('digio_verified_at');
            }
            if (! Schema::hasColumn('kyc_profiles', 'aadhaar_photo_path')) {
                $table->string('aadhaar_photo_path')->nullable()->after('aadhaar_back_image');
            }
            if (! Schema::hasColumn('kyc_profiles', 'digio_aadhaar_xml_path')) {
                $table->string('digio_aadhaar_xml_path')->nullable()->after('aadhaar_photo_path');
            }
        });
    }

    public function down(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            $columns = [
                'digio_request_id',
                'digio_customer_identifier',
                'digio_access_token',
                'digio_workflow_url',
                'digio_status',
                'digio_verified_at',
                'digio_payload',
                'aadhaar_photo_path',
                'digio_aadhaar_xml_path',
            ];

            foreach ($columns as $column) {
                if (Schema::hasColumn('kyc_profiles', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
