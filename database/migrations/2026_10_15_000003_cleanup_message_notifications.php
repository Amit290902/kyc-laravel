<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Purge any broadcast or message records accidentally stored in client_notifications
        // Bell icon notifications are strictly reserved for KYC, MITC and system compliance alerts.
        DB::table('client_notifications')
            ->whereIn('type', ['message', 'broadcast', 'broadcast_message'])
            ->delete();
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // No-op
    }
};
