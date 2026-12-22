<?php

use App\Support\SecureId;

if (!function_exists('secure_id')) {
    /**
     * Obfuscate an integer ID into a safe 10-character string (letters, numbers, safe symbols).
     */
    function secure_id(?int $id): string
    {
        return $id ? SecureId::encode($id) : '';
    }
}

if (!function_exists('secure_id_decode')) {
    /**
     * Decode a 10-character secure ID back to an integer.
     */
    function secure_id_decode(?string $hash): ?int
    {
        return SecureId::decode($hash);
    }
}
