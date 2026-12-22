<?php

namespace App\Console\Commands;

use App\Models\Admin;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;

class CreateAdmin extends Command
{
    protected $signature = 'admin:create {email} {--name=Administrator} {--generate : Generate a random password}';

    protected $description = 'Create an administrator (password is entered privately)';

    public function handle(): int
    {
        $data = ['name' => $this->option('name'), 'email' => strtolower(trim($this->argument('email'))), 'password' => $this->option('generate') ? Str::password(20) : $this->secret('Password (at least 8 characters)')];
        $validator = Validator::make($data, ['name' => 'required|string|max:120', 'email' => 'required|email|unique:admins|max:255', 'password' => 'required|string|min:8|max:72']);
        if ($validator->fails()) {
            foreach ($validator->errors()->all() as $error) {
                $this->error($error);
            }

            return self::FAILURE;
        }
        Admin::create($data);
        $this->info('Administrator created. You can now sign in.');
        if ($this->option('generate')) {
            $this->line('Generated password: '.$data['password']);
        }

        return self::SUCCESS;
    }
}
