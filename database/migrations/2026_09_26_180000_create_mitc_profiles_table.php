<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('mitc_profiles', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('full_name');
            $table->string('father_name')->nullable();
            $table->date('date_of_birth')->nullable();
            $table->string('mobile', 25)->nullable();
            $table->string('email')->nullable();
            $table->string('pan_number', 20)->nullable();
            $table->text('address')->nullable();
            $table->string('signature_image')->nullable();
            $table->string('agreement_document')->nullable();
            $table->boolean('agreement_preview_accepted')->default(false);
            $table->boolean('privacy_policy_accepted')->default(false);
            $table->timestamp('declaration_accepted_at')->nullable();
            $table->enum('verification_status', ['pending', 'verified', 'rejected'])->default('pending');
            $table->timestamp('verified_at')->nullable();
            $table->text('rejection_reason')->nullable();
            $table->text('admin_remarks')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent', 500)->nullable();
            $table->softDeletes();
            $table->timestamps();

            $table->index('verification_status');
            $table->index('pan_number');
            $table->index('email');
            $table->index('mobile');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('mitc_profiles');
    }
};
