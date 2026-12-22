<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Support\Facades\Hash;

class Admin extends Authenticatable
{
    protected $fillable = ['name', 'email', 'role', 'permissions', 'password', 'otp', 'otp_expires_at', 'otp_attempts'];

    protected $hidden = ['password', 'remember_token', 'otp'];

    protected function casts(): array
    {
        return [
            'password' => 'hashed',
            'permissions' => 'array',
            'otp_expires_at' => 'datetime',
            'otp_attempts' => 'integer',
        ];
    }

    /**
     * Check if admin account has super_admin role.
     */
    public function isSuperAdmin(): bool
    {
        return $this->role === 'super_admin';
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }

    /**
     * Check granular permission for a module and action.
     */
    public function hasPermission(string $module, string $action = 'show'): bool
    {
        if ($this->isSuperAdmin()) {
            return true;
        }

        $perms = $this->permissions;
        if (! is_array($perms)) {
            return false;
        }

        if (! isset($perms[$module])) {
            return false;
        }

        return ! empty($perms[$module][$action]);
    }

    /**
     * Get or generate a persistent API key for external CRM integrations.
     */
    public function getApiKey(): string
    {
        if (empty($this->remember_token)) {
            $this->remember_token = \Illuminate\Support\Str::random(64);
            $this->save();
        }

        return (string) $this->remember_token;
    }

    /**
     * Verify bcrypt hashes created by PHP ($2y$) or bcryptjs ($2a$).
     * Legacy $2a$ hashes are upgraded after the first successful login.
     */
    public function passwordMatches(string $plainPassword): bool
    {
        $storedHash = (string) $this->getAuthPassword();
        $compatibleHash = str_starts_with($storedHash, '$2a$')
            ? '$2y$'.substr($storedHash, 4)
            : $storedHash;

        try {
            $matches = Hash::check($plainPassword, $compatibleHash);
        } catch (\RuntimeException) {
            return false;
        }

        if ($matches && $compatibleHash !== $storedHash) {
            $this->password = $plainPassword;
            $this->save();
        }

        return $matches;
    }
}
