<?php

namespace Database\Seeders;

use App\Models\Admin;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Ensure Super Administrator exists (strictly one super_admin account)
        Admin::updateOrCreate(
            ['email' => 'worthmarketresearch@gmail.com'],
            [
                'name' => 'Super Administrator',
                'role' => 'super_admin',
                'password' => Hash::make(env('SUPER_ADMIN_INITIAL_PASSWORD', 'worthmarket@#2026')),
            ]
        );

        // Ensure Anuj administrator exists with role admin
        Admin::updateOrCreate(
            ['email' => 'anujnirmalkar01@gmail.com'],
            [
                'name' => 'Worth Market Administrator',
                'role' => 'admin',
                'password' => Hash::make('Admin@12345'),
            ]
        );

        // Safely remove obsolete admin@trading.local account
        Admin::where('email', 'admin@trading.local')->delete();

        // Ensure test client user exists
        User::updateOrCreate(
            ['email' => 'amitbaghel.b02@gmail.com'],
            [
                'name' => 'Amit Baghel',
                'password' => Hash::make('Client@12345'),
                'status' => 'active',
            ]
        );

        if (User::where('email', 'test@example.com')->doesntExist() && User::count() === 1) {
            User::factory()->create([
                'name' => 'Test User',
                'email' => 'test@example.com',
            ]);
        }

        $this->call(SiteDataSeeder::class);
        $this->call(ContentAndPricingSeeder::class);
    }
}
