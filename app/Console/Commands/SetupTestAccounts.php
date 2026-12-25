<?php

namespace App\Console\Commands;

use App\Models\Admin;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Hash;

class SetupTestAccounts extends Command
{
    protected $signature = 'auth:setup-test-accounts {--admin-pass=Admin@12345} {--client-pass=Client@12345}';

    protected $description = 'Configure testing accounts for Worth Market Research Admin and Client OTP authentication';

    public function handle(): int
    {
        $adminEmail = 'anujnirmalkar01@gmail.com';
        $clientEmail = 'amitbaghel.b02@gmail.com';

        $adminPass = $this->option('admin-pass');
        $clientPass = $this->option('client-pass');

        $admin = Admin::updateOrCreate(
            ['email' => $adminEmail],
            [
                'name' => 'Worth Market Research Administrator',
                'password' => Hash::make($adminPass),
            ]
        );

        $this->info("Admin testing account configured: {$admin->email}");

        $client = User::updateOrCreate(
            ['email' => $clientEmail],
            [
                'name' => 'Amit Baghel',
                'password' => Hash::make($clientPass),
                'status' => 'active',
            ]
        );

        $this->info("Client testing account configured: {$client->email}");

        return self::SUCCESS;
    }
}
