<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            $columns = [
                'digio_video_request_id' => fn () => $table->string('digio_video_request_id')->nullable()->index()->after('digio_aadhaar_xml_path'),
                'digio_video_status' => fn () => $table->string('digio_video_status')->nullable()->after('digio_video_request_id'),
                'digio_video_url' => fn () => $table->text('digio_video_url')->nullable()->after('digio_video_status'),
                'digio_video_verified_at' => fn () => $table->timestamp('digio_video_verified_at')->nullable()->after('digio_video_url'),
                'digio_video_media_path' => fn () => $table->string('digio_video_media_path')->nullable()->after('digio_video_verified_at'),
                'digio_esign_doc_id' => fn () => $table->string('digio_esign_doc_id')->nullable()->index()->after('digio_video_media_path'),
                'digio_esign_access_token' => fn () => $table->string('digio_esign_access_token')->nullable()->after('digio_esign_doc_id'),
                'digio_esign_status' => fn () => $table->string('digio_esign_status')->nullable()->after('digio_esign_access_token'),
                'digio_esign_url' => fn () => $table->text('digio_esign_url')->nullable()->after('digio_esign_status'),
                'digio_esign_signed_at' => fn () => $table->timestamp('digio_esign_signed_at')->nullable()->after('digio_esign_url'),
                'signed_kyc_pdf_path' => fn () => $table->string('signed_kyc_pdf_path')->nullable()->after('digio_esign_signed_at'),
                'completion_emails_sent_at' => fn () => $table->timestamp('completion_emails_sent_at')->nullable()->after('signed_kyc_pdf_path'),
            ];

            foreach ($columns as $column => $definition) {
                if (! Schema::hasColumn('kyc_profiles', $column)) {
                    $definition();
                }
            }
        });
    }

    public function down(): void
    {
        Schema::table('kyc_profiles', function (Blueprint $table) {
            $columns = [
                'digio_video_request_id',
                'digio_video_status',
                'digio_video_url',
                'digio_video_verified_at',
                'digio_video_media_path',
                'digio_esign_doc_id',
                'digio_esign_access_token',
                'digio_esign_status',
                'digio_esign_url',
                'digio_esign_signed_at',
                'signed_kyc_pdf_path',
                'completion_emails_sent_at',
            ];

            foreach ($columns as $column) {
                if (Schema::hasColumn('kyc_profiles', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
