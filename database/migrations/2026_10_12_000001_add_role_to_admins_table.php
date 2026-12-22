<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('admins', 'role')) {
            Schema::table('admins', function (Blueprint $table) {
                $table->string('role', 30)->default('admin')->after('email');
            });
        }

        // Safely remove the obsolete admin@trading.local account
        DB::table('admins')->where('email', 'admin@trading.local')->delete();

        // Preserve existing Anuj admin account and set its role to 'admin'
        DB::table('admins')->where('email', 'anujnirmalkar01@gmail.com')->update([
            'role' => 'admin',
        ]);

        // Ensure all non-superadmin accounts default to role 'admin'
        DB::table('admins')->where('email', '!=', 'superadmin@moneyararesearch.in')->update([
            'role' => 'admin',
        ]);

        // Create or update Super Admin account without generating duplicates
        $superAdminPassword = env('SUPER_ADMIN_INITIAL_PASSWORD', 'moneyara@#2026');
        $superAdminEmail = env('SUPER_ADMIN_EMAIL', 'superadmin@moneyararesearch.in');

        $superAdmin = DB::table('admins')->where('email', $superAdminEmail)->first();
        if ($superAdmin) {
            DB::table('admins')->where('id', $superAdmin->id)->update([
                'name' => 'Super Administrator',
                'role' => 'super_admin',
                'password' => Hash::make($superAdminPassword),
                'updated_at' => now(),
            ]);
        } else {
            DB::table('admins')->insert([
                'name' => 'Super Administrator',
                'email' => $superAdminEmail,
                'role' => 'super_admin',
                'password' => Hash::make($superAdminPassword),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasColumn('admins', 'role')) {
            Schema::table('admins', function (Blueprint $table) {
                $table->dropColumn('role');
            });
        }
    }
};
