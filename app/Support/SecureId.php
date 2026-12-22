<?php

namespace App\Support;

class SecureId
{
    private const ALPHABET_64 = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';
    private const SYMBOLS = ['$', '~', '_', '-'];
    private const DIGITS = '0123456789';
    private const LETTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
    private const ROUND_KEYS = [0xBEEF, 0xCAFE, 0x1337, 0x9876];

    private static function roundFunction(int $val, int $key): int
    {
        return (($val * 31337 + $key) ^ ($val >> 5) ^ ($val << 9)) & 0xFFFF;
    }

    /**
     * Encode an integer ID into a fixed 10-character obfuscated string containing
     * letters, digits, and special symbols (e.g. 'uDxO~cq6sg', 'm7X8$B725i').
     */
    public static function encode(?int $id): string
    {
        if (!$id || $id <= 0) {
            return '';
        }

        // 1. 4-Round Feistel Cipher on 32-bit integer (two 16-bit halves)
        $left = ($id >> 16) & 0xFFFF;
        $right = $id & 0xFFFF;

        for ($i = 0; $i < 4; $i++) {
            $temp = ($left ^ self::roundFunction($right, self::ROUND_KEYS[$i])) & 0xFFFF;
            $left = $right;
            $right = $temp;
        }

        // $scrambled is 32 bits
        $scrambled = ($left << 16) | $right;

        // 2. 8-bit deterministic checksum derived from original ID
        $checksum = (($id * 109 + 37) ^ ($id >> 4)) & 0xFF;

        // 3. Map into 10 characters:
        // Position 0: Letter (A-Z, a-z)
        // Position 4: Special symbol ($, ~, _, -)
        // Position 7: Digit (0-9)
        // Positions 1, 2, 3, 5, 6, 8, 9: 7 base64 chars
        $c1 = $scrambled & 0x3F;
        $c2 = ($scrambled >> 6) & 0x3F;
        $c3 = ($scrambled >> 12) & 0x3F;
        $c5 = ($scrambled >> 18) & 0x3F;
        $c6 = ($scrambled >> 24) & 0x3F;
        $c8 = $checksum & 0x3F;
        $c9 = (($checksum >> 6) | (($scrambled >> 30) << 2)) & 0x3F;

        $letterIdx = ($id * 7 + 13) % 52;
        $symbolIdx = ($id * 3 + $checksum) % 4;
        $digitIdx = ($id * 11 + 5) % 10;

        return self::LETTERS[$letterIdx] .
               self::ALPHABET_64[$c1] .
               self::ALPHABET_64[$c2] .
               self::ALPHABET_64[$c3] .
               self::SYMBOLS[$symbolIdx] .
               self::ALPHABET_64[$c5] .
               self::ALPHABET_64[$c6] .
               self::DIGITS[$digitIdx] .
               self::ALPHABET_64[$c8] .
               self::ALPHABET_64[$c9];
    }

    /**
     * Decode a 10-character secure ID back to its original integer ID.
     * Returns null if string is invalid or checksum does not match.
     * Also gracefully accepts plain numeric strings for backward compatibility.
     */
    public static function decode(?string $hash): ?int
    {
        if (!$hash) {
            return null;
        }

        $hash = trim($hash);
        if (strlen($hash) !== 10) {
            if (ctype_digit($hash)) {
                return (int)$hash;
            }
            return null;
        }

        $pos1 = strpos(self::ALPHABET_64, $hash[1]);
        $pos2 = strpos(self::ALPHABET_64, $hash[2]);
        $pos3 = strpos(self::ALPHABET_64, $hash[3]);
        $pos5 = strpos(self::ALPHABET_64, $hash[5]);
        $pos6 = strpos(self::ALPHABET_64, $hash[6]);
        $pos8 = strpos(self::ALPHABET_64, $hash[8]);
        $pos9 = strpos(self::ALPHABET_64, $hash[9]);

        if ($pos1 === false || $pos2 === false || $pos3 === false ||
            $pos5 === false || $pos6 === false || $pos8 === false || $pos9 === false) {
            return null;
        }

        $highBits = ($pos9 >> 2) & 0x3;
        $scrambled = $pos1 | ($pos2 << 6) | ($pos3 << 12) | ($pos5 << 18) | ($pos6 << 24) | ($highBits << 30);
        $checksum = $pos8 | (($pos9 & 0x3) << 6);

        $left = ($scrambled >> 16) & 0xFFFF;
        $right = $scrambled & 0xFFFF;

        for ($i = 3; $i >= 0; $i--) {
            $temp = ($right ^ self::roundFunction($left, self::ROUND_KEYS[$i])) & 0xFFFF;
            $right = $left;
            $left = $temp;
        }

        $id = ($left << 16) | $right;
        if ($id <= 0) {
            return null;
        }

        $expectedChecksum = (($id * 109 + 37) ^ ($id >> 4)) & 0xFF;
        if ($checksum !== $expectedChecksum) {
            return null;
        }

        return $id;
    }
}
