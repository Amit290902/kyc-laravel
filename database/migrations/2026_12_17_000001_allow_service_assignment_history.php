<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('user_services')) {
            // Ensure a standalone index on user_id exists before dropping the composite unique index,
            // because MySQL uses the leftmost column of user_services_user_id_service_id_unique
            // to satisfy the user_services_user_id_foreign constraint.
            if (! Schema::hasIndex('user_services', 'user_services_user_id_index')) {
                Schema::table('user_services', function (Blueprint $table) {
                    $table->index('user_id', 'user_services_user_id_index');
                });
            }

            if (Schema::hasIndex('user_services', 'user_services_user_id_service_id_unique')) {
                Schema::table('user_services', function (Blueprint $table) {
                    $table->dropUnique('user_services_user_id_service_id_unique');
                });
            }
        }

        if (Schema::hasTable('invoices') && ! Schema::hasColumn('invoices', 'user_service_id')) {
            Schema::table('invoices', function (Blueprint $table) {
                $table->foreignId('user_service_id')
                    ->nullable()
                    ->after('user_id')
                    ->constrained('user_services')
                    ->nullOnDelete();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('user_services')) {
            $hasDuplicateAssignments = DB::table('user_services')
                ->select('user_id', 'service_id')
                ->groupBy('user_id', 'service_id')
                ->havingRaw('COUNT(*) > 1')
                ->exists();

            if ($hasDuplicateAssignments) {
                throw new RuntimeException('Cannot restore the unique user/service constraint while assignment history contains repeated services.');
            }
        }

        if (Schema::hasTable('invoices') && Schema::hasColumn('invoices', 'user_service_id')) {
            Schema::table('invoices', function (Blueprint $table) {
                $table->dropConstrainedForeignId('user_service_id');
            });
        }

        if (Schema::hasTable('user_services')) {
            if (! Schema::hasIndex('user_services', 'user_services_user_id_service_id_unique')) {
                Schema::table('user_services', function (Blueprint $table) {
                    $table->unique(['user_id', 'service_id'], 'user_services_user_id_service_id_unique');
                });
            }

            if (Schema::hasIndex('user_services', 'user_services_user_id_index')) {
                Schema::table('user_services', function (Blueprint $table) {
                    $table->dropIndex('user_services_user_id_index');
                });
            }
        }
    }
};
