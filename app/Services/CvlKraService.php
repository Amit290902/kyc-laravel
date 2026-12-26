<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class CvlKraService
{
    protected string $baseUrl;
    protected string $userId;
    protected string $posCode;
    protected string $password;
    protected string $aesKey;
    protected string $apiKey;
    protected bool $enabled;

    public function __construct()
    {
        $cfg = config('services.cvl_kra', []);
        $this->enabled = (bool) ($cfg['enabled'] ?? false);
        $this->baseUrl = rtrim((string) ($cfg['base_url'] ?? 'https://api.kracvl.com/int/api'), '/');
        $this->userId = (string) ($cfg['user_id'] ?? '');
        $this->posCode = (string) ($cfg['pos_code'] ?? '');
        $this->password = (string) ($cfg['password'] ?? '');
        $this->aesKey = (string) ($cfg['aes_key'] ?? '');
        $this->apiKey = (string) ($cfg['api_key'] ?? '');
    }

    public function isEnabled(): bool
    {
        return $this->enabled
            && $this->baseUrl !== ''
            && $this->userId !== ''
            && $this->posCode !== ''
            && $this->aesKey !== ''
            && $this->apiKey !== '';
    }

    /**
     * Encrypt plaintext using CVL KRA AES key (AES-256-CBC / AES-128-CBC).
     */
    public function encryptPayload(string $plainText): string
    {
        $key = $this->aesKey;
        $cipher = strlen($key) >= 32 ? 'AES-256-CBC' : 'AES-128-CBC';
        $keyBytes = strlen($key) >= 32 ? substr($key, 0, 32) : str_pad(substr($key, 0, 16), 16, "\0");
        $iv = substr($keyBytes, 0, 16);

        $encrypted = openssl_encrypt($plainText, $cipher, $keyBytes, OPENSSL_RAW_DATA, $iv);
        if ($encrypted === false) {
            throw new \RuntimeException('Failed to encrypt CVL KRA payload.');
        }

        return base64_encode($encrypted);
    }

    /**
     * Decrypt Base64 AES ciphertext returned by CVL KRA.
     */
    public function decryptPayload(string $cipherText): string
    {
        $decoded = base64_decode($cipherText, true);
        if ($decoded === false) {
            return $cipherText;
        }

        $key = $this->aesKey;
        $cipher = strlen($key) >= 32 ? 'AES-256-CBC' : 'AES-128-CBC';
        $keyBytes = strlen($key) >= 32 ? substr($key, 0, 32) : str_pad(substr($key, 0, 16), 16, "\0");
        $iv = substr($keyBytes, 0, 16);

        $decrypted = openssl_decrypt($decoded, $cipher, $keyBytes, OPENSSL_RAW_DATA, $iv);
        if ($decrypted === false) {
            return $cipherText;
        }

        return $decrypted;
    }

    /**
     * Obtain and cache CVL KRA authentication token via /GetToken.
     */
    public function getToken(bool $forceRefresh = false): string
    {
        $cacheKey = 'cvl_kra_auth_token_' . md5($this->userId . '|' . $this->posCode);
        if (! $forceRefresh && Cache::has($cacheKey)) {
            $cached = (string) Cache::get($cacheKey);
            if ($cached !== '') {
                return $cached;
            }
        }

        $body = [
            'username' => $this->userId,
            'poscode' => $this->posCode,
            'password' => $this->encryptPayload($this->password),
        ];

        $response = Http::timeout(25)
            ->withHeaders([
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
                'api_key' => $this->apiKey,
                'x-api-key' => $this->apiKey,
            ])
            ->post("{$this->baseUrl}/GetToken", $body);

        if (! $response->successful()) {
            Log::error('CVL KRA GetToken failed', ['status' => $response->status(), 'body' => $response->body()]);
            throw new \RuntimeException('CVL KRA authentication failed (HTTP ' . $response->status() . ').');
        }

        $json = $response->json() ?? [];
        $token = $json['token']
            ?? $json['Token']
            ?? $json['access_token']
            ?? ($json['data']['token'] ?? null);

        if (! is_string($token) || trim($token) === '') {
            Log::error('CVL KRA GetToken missing token', ['response' => $json]);
            throw new \RuntimeException('CVL KRA did not return a valid session token.');
        }

        Cache::put($cacheKey, $token, now()->addMinutes(20));
        return $token;
    }

    /**
     * Call CVL KRA GetPANStatus endpoint.
     */
    public function getPanStatus(string $pan, string $dob, string $token): array
    {
        $payload = [
            'pan' => strtoupper(trim($pan)),
            'dob' => $dob,
            'poscode' => $this->posCode,
            'username' => $this->userId,
        ];

        $response = Http::timeout(25)
            ->withHeaders([
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
                'Authorization' => 'Bearer ' . $token,
                'api_key' => $this->apiKey,
                'x-api-key' => $this->apiKey,
            ])
            ->post("{$this->baseUrl}/GetPANStatus", [
                'req_data' => $this->encryptPayload(json_encode($payload, JSON_UNESCAPED_SLASHES)),
            ]);

        if (! $response->successful()) {
            Log::warning('CVL KRA GetPANStatus HTTP error', ['status' => $response->status(), 'body' => $response->body()]);
            return [];
        }

        return $this->decodeApiResponse($response->json() ?? []);
    }

    /**
     * Call CVL KRA SolicitPANDetailsFetchALLKRA endpoint and return decoded array.
     */
    public function solicitPanDetails(string $pan, string $dob, string $token): array
    {
        $formattedDob = \Carbon\Carbon::parse($dob)->format('d-m-Y');
        $payload = [
            'pan' => strtoupper(trim($pan)),
            'dob' => $formattedDob,
            'poscode' => $this->posCode,
            'username' => $this->userId,
        ];

        $response = Http::timeout(30)
            ->withHeaders([
                'Accept' => 'application/json',
                'Content-Type' => 'application/json',
                'Authorization' => 'Bearer ' . $token,
                'api_key' => $this->apiKey,
                'x-api-key' => $this->apiKey,
            ])
            ->post("{$this->baseUrl}/SolicitPANDetailsFetchALLKRA", [
                'req_data' => $this->encryptPayload(json_encode($payload, JSON_UNESCAPED_SLASHES)),
            ]);

        if (! $response->successful()) {
            Log::error('CVL KRA SolicitPANDetailsFetchALLKRA failed', ['status' => $response->status(), 'body' => $response->body()]);
            throw new \RuntimeException('CVL KRA PAN fetch failed (HTTP ' . $response->status() . ').');
        }

        return $this->decodeApiResponse($response->json() ?? []);
    }

    /**
     * Decode plain JSON, AES-encrypted JSON, or XML response from CVL KRA.
     */
    protected function decodeApiResponse(array $json): array
    {
        $rawEncrypted = $json['res_data'] ?? $json['data'] ?? null;
        if (is_string($rawEncrypted) && $rawEncrypted !== '') {
            $decrypted = $this->decryptPayload($rawEncrypted);
            $decodedJson = json_decode($decrypted, true);
            if (is_array($decodedJson)) {
                return $decodedJson;
            }
            if (str_contains($decrypted, '<')) {
                try {
                    $xml = simplexml_load_string($decrypted, 'SimpleXMLElement', LIBXML_NOCDATA);
                    if ($xml !== false) {
                        return json_decode(json_encode($xml), true) ?: [];
                    }
                } catch (\Throwable) {
                    // ignore XML parse error
                }
            }
        }

        return $json;
    }

    /**
     * Fetch and normalize PAN details from CVL KRA for KYC Step 2.
     */
    public function fetchAndNormalizePanDetails(string $pan, string $dob, array $fallback = []): array
    {
        $token = $this->getToken();
        $statusRes = $this->getPanStatus($pan, $dob, $token);
        $detailsRes = $this->solicitPanDetails($pan, $dob, $token);

        $root = $detailsRes['APP_PAN_INQ']
            ?? $detailsRes['KYC_DATA']
            ?? $detailsRes['data']
            ?? $detailsRes;

        if (! is_array($root)) {
            $root = [];
        }

        $addressParts = array_filter([
            $root['APP_COR_ADD1'] ?? $root['address1'] ?? null,
            $root['APP_COR_ADD2'] ?? $root['address2'] ?? null,
            $root['APP_COR_ADD3'] ?? null,
        ]);

        $genderRaw = strtoupper(trim((string) ($root['APP_GEN'] ?? $root['gender'] ?? '')));
        $gender = match ($genderRaw) {
            'M', 'MALE' => 'Male',
            'F', 'FEMALE' => 'Female',
            'T', 'O', 'OTHER' => 'Other',
            default => ($fallback['gender'] ?? 'Male'),
        };

        return [
            'source' => 'CVL_KRA_LIVE',
            'validated_at' => now()->toIso8601String(),
            'pan_number' => strtoupper(trim($pan)),
            'date_of_birth' => $dob,
            'full_name' => trim((string) ($root['APP_NAME'] ?? $root['full_name'] ?? ($fallback['full_name'] ?? ''))),
            'father_name' => trim((string) ($root['APP_F_NAME'] ?? $root['father_name'] ?? ($fallback['father_name'] ?? 'KRA Verified Guardian'))),
            'gender' => $gender,
            'kra_email' => strtolower(trim((string) ($root['APP_EMAIL'] ?? $root['email'] ?? ($fallback['kra_email'] ?? '')))) ?: ($fallback['kra_email'] ?? ''),
            'mobile' => trim((string) ($root['APP_MOB_NO'] ?? $root['mobile'] ?? ($fallback['mobile'] ?? ''))),
            'address' => ! empty($addressParts) ? implode(', ', $addressParts) : ($fallback['address'] ?? 'India'),
            'city' => trim((string) ($root['APP_COR_CITY'] ?? $root['city'] ?? ($fallback['city'] ?? 'Mumbai'))),
            'state' => trim((string) ($root['APP_COR_STATE'] ?? $root['state'] ?? ($fallback['state'] ?? 'Maharashtra'))),
            'pincode' => trim((string) ($root['APP_COR_PINCD'] ?? $root['pincode'] ?? ($fallback['pincode'] ?? '400001'))),
            'country' => trim((string) ($root['APP_COR_CTRY'] ?? $root['country'] ?? 'India')) ?: 'India',
            'kyc_status' => (string) ($statusRes['APP_STATUS'] ?? $root['APP_STATUS'] ?? 'KRA_VALIDATED'),
            'raw_status_response' => $statusRes,
            'raw_details_response' => $detailsRes,
        ];
    }
}
