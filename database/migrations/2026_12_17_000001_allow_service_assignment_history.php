<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_services', function (Blueprint $table) {
            $table->dropUnique('user_services_user_id_service_id_unique');
        });

        Schema::table('invoices', function (Blueprint $table) {
            if (! Schema::hasColumn('invoices', 'user_service_id')) {
                $table->foreignId('user_service_id')
                    ->nullable()
                    ->after('user_id')
                    ->constrained('user_services')
                    ->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        $hasDuplicateAssignments = DB::table('user_services')
            ->select('user_id', 'service_id')
            ->groupBy('user_id', 'service_id')
            ->havingRaw('COUNT(*) > 1')
            ->exists();

        if ($hasDuplicateAssignments) {
            throw new RuntimeException('Cannot restore the unique user/service constraint while assignment history contains repeated services.');
        }

        Schema::table('invoices', function (Blueprint $table) {
            if (Schema::hasColumn('invoices', 'user_service_id')) {
                $table->dropConstrainedForeignId('user_service_id');
            }
        });

        Schema::table('user_services', function (Blueprint $table) {
            $table->unique(['user_id', 'service_id']);
        });
    }
};
