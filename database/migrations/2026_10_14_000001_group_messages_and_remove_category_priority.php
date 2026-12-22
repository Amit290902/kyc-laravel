<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('messages', 'group_id')) {
            Schema::table('messages', function (Blueprint $table) {
                $table->uuid('group_id')->nullable()->after('id')->index();
            });
        }

        if (Schema::hasColumn('messages', 'batch_uuid')) {
            DB::table('messages')->whereNull('group_id')->update([
                'group_id' => DB::raw('batch_uuid'),
            ]);

            Schema::table('messages', function (Blueprint $table) {
                try {
                    $table->dropUnique(['batch_uuid', 'recipient_user_id']);
                } catch (\Throwable) {}
                try {
                    $table->dropIndex(['batch_uuid']);
                } catch (\Throwable) {}
                try {
                    $table->dropIndex(['category']);
                } catch (\Throwable) {}
                try {
                    $table->dropIndex(['priority']);
                } catch (\Throwable) {}
                try {
                    $table->unique(['group_id', 'recipient_user_id']);
                } catch (\Throwable) {}
                $dropCols = array_filter(['batch_uuid', 'category', 'priority'], fn ($col) => Schema::hasColumn('messages', $col));
                if (! empty($dropCols)) {
                    $table->dropColumn($dropCols);
                }
            });
        }
    }

    public function down(): void
    {
        Schema::table('messages', function (Blueprint $table) {
            $table->uuid('batch_uuid')->nullable()->after('id')->index();
            $table->string('category', 30)->default('announcement')->index();
            $table->string('priority', 20)->default('normal')->index();
        });

        DB::table('messages')->whereNull('batch_uuid')->update([
            'batch_uuid' => DB::raw('group_id'),
        ]);

        Schema::table('messages', function (Blueprint $table) {
            $table->dropUnique(['group_id', 'recipient_user_id']);
            $table->dropIndex(['group_id']);
            $table->unique(['batch_uuid', 'recipient_user_id']);
            $table->dropColumn('group_id');
        });
    }
};
