<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('users', 'sos')) {
            Schema::table('users', function (Blueprint $table) {
                $table->string('sos', 64)->nullable()->unique()->after('status');
            });
        }

        // Backfill existing users with unique SOS
        $users = DB::table('users')->whereNull('sos')->orWhere('sos', '')->get(['id']);
        foreach ($users as $user) {
            DB::table('users')->where('id', $user->id)->update([
                'sos' => 'SOS_' . strtoupper(Str::random(20)),
            ]);
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('users', 'sos')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('sos');
            });
        }
    }
};
