<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('messages')) {
            Schema::create('messages', function (Blueprint $table) {
                $table->id();
                $table->uuid('batch_uuid')->index();
                $table->foreignId('sender_admin_id')->constrained('admins')->cascadeOnUpdate()->restrictOnDelete();
                $table->foreignId('recipient_user_id')->constrained('users')->cascadeOnUpdate()->cascadeOnDelete();
                $table->string('subject');
                $table->text('message');
                $table->string('category', 30)->default('announcement')->index();
                $table->string('priority', 20)->default('normal')->index();
                $table->string('status', 20)->default('sent')->index();
                $table->timestamp('sent_at')->nullable()->index();
                $table->timestamp('read_at')->nullable()->index();
                $table->timestamps();

                $table->unique(['batch_uuid', 'recipient_user_id']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('messages');
    }
};
