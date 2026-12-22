<?php

use Illuminate\Database\Migrations\Migration;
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
        if (Schema::hasTable('admins')) {
            $newEmail = 'moneyararesearch@gmail.com';
            $oldEmail = 'superadmin@moneyararesearch.in';

            // Check if superadmin@moneyararesearch.in or moneyararesearch@gmail.com exists
            $legacyAdmin = DB::table('admins')->where('email', $oldEmail)->first();
            $existingNew = DB::table('admins')->where('email', $newEmail)->first();

            if ($legacyAdmin && ! $existingNew) {
                DB::table('admins')->where('id', $legacyAdmin->id)->update([
                    'email' => $newEmail,
                    'role' => 'super_admin',
                    'updated_at' => now(),
                ]);
            } elseif ($existingNew) {
                DB::table('admins')->where('id', $existingNew->id)->update([
                    'role' => 'super_admin',
                    'updated_at' => now(),
                ]);
                if ($legacyAdmin && $legacyAdmin->id !== $existingNew->id) {
                    DB::table('admins')->where('id', $legacyAdmin->id)->delete();
                }
            } else {
                $superAdminByRole = DB::table('admins')->where('role', 'super_admin')->first();
                if ($superAdminByRole) {
                    DB::table('admins')->where('id', $superAdminByRole->id)->update([
                        'email' => $newEmail,
                        'updated_at' => now(),
                    ]);
                } else {
                    DB::table('admins')->insert([
                        'name' => 'Super Administrator',
                        'email' => $newEmail,
                        'role' => 'super_admin',
                        'password' => Hash::make(env('SUPER_ADMIN_INITIAL_PASSWORD', 'moneyara@#2026')),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('admins')) {
            DB::table('admins')->where('email', 'moneyararesearch@gmail.com')->update([
                'email' => 'superadmin@moneyararesearch.in',
            ]);
        }
    }
};
