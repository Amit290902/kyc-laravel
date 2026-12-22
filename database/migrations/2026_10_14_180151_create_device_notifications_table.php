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
        if (! Schema::hasTable('device_notifications')) {
            Schema::create('device_notifications', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->nullable()->constrained('users')->cascadeOnUpdate()->cascadeOnDelete();
                $table->text('device_token'); // FCM device registration token
                $table->string('platform_id')->nullable()->index(); // e.g. 1 = android, 2 = ios, 3 = web or package id/bundle id
                $table->string('platform_name')->nullable()->index(); // android, ios, web
                $table->string('device_id')->nullable()->index(); // unique device identifier / hardware id / browser fingerprint
                $table->boolean('is_active')->default(true)->index();
                $table->timestamp('last_used_at')->nullable();
                $table->timestamps();

                $table->index(['user_id', 'platform_name']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('device_notifications');
    }
};
