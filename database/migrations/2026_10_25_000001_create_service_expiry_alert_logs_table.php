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
        if (!Schema::hasTable('service_expiry_alert_logs')) {
            Schema::create('service_expiry_alert_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->foreignId('user_service_id')->constrained('user_services')->cascadeOnDelete();
                $table->integer('offset_day'); // e.g. -3, -2, 0, 2, 3
                $table->date('alert_date'); // date when alert was run
                $table->string('channels')->nullable(); // e.g. 'email,fcm,onsite'
                $table->string('status')->default('sent'); // 'sent', 'failed', 'partial'
                $table->text('error_message')->nullable();
                $table->timestamps();

                // Idempotency: one alert per user_service, offset_day, and alert_date
                $table->unique(['user_service_id', 'offset_day', 'alert_date'], 'unique_svc_offset_date_alert');
                $table->index(['user_id', 'alert_date']);
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('service_expiry_alert_logs');
    }
};
