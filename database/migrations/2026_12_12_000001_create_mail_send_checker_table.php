<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('mail_send_checker')) {
            Schema::create('mail_send_checker', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('user_id')->nullable()->index();
                $table->string('reference_type', 100)->nullable();
                $table->unsignedBigInteger('reference_id')->nullable();
                $table->string('mail_type', 100)->index();
                $table->string('recipient_type', 40)->default('client');
                $table->string('recipient_email', 191)->index();
                $table->string('subject')->nullable();
                $table->json('payload')->nullable();
                $table->enum('status', ['pending', 'failed', 'delivered'])->default('pending')->index();
                $table->unsignedInteger('attempts')->default(0);
                $table->text('last_error')->nullable();
                $table->timestamp('sent_at')->nullable();
                $table->timestamps();

                $table->index(['reference_type', 'reference_id'], 'msc_reference_idx');
                $table->unique(['user_id', 'mail_type', 'recipient_email'], 'msc_user_type_email_unique');
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('mail_send_checker');
    }
};
