<?php

namespace App\Services;

use App\Models\DeviceNotificationToken;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class FirebaseNotificationService
{
    protected ?string $projectId;

    public function __construct()
    {
        $this->projectId = config('services.firebase.project_id');
    }

    /**
     * Send push notification to a list of device tokens using Firebase Cloud Messaging.
     * Sends through the supported FCM HTTP v1 API.
     *
     * @param array<string> $tokens
     * @param array<string, mixed> $payload
     */
    public function sendToTokens(array $tokens, string $title, string $body, array $payload = []): array
    {
        $tokens = array_values(array_filter(array_unique($tokens)));
        if (empty($tokens)) {
            return [
                'success' => false,
                'message' => 'No device tokens provided.',
                'sent_count' => 0,
            ];
        }

        $credentialsPath = config('services.firebase.credentials_path');

        if (empty($this->projectId) || empty($credentialsPath)) {
            Log::error('FCM is not configured. FIREBASE_PROJECT_ID and FIREBASE_CREDENTIALS_PATH are required.');

            return [
                'success' => false,
                'message' => 'Firebase HTTP v1 credentials are not configured.',
                'sent_count' => 0,
                'failure_count' => count($tokens),
            ];
        }

        $credentialsFile = str_starts_with($credentialsPath, DIRECTORY_SEPARATOR)
            ? $credentialsPath
            : base_path($credentialsPath);

        if (! file_exists($credentialsFile)) {
            Log::error("FCM service-account file does not exist at configured path: {$credentialsFile}");

            return [
                'success' => false,
                'message' => 'Firebase service-account file was not found.',
                'sent_count' => 0,
                'failure_count' => count($tokens),
            ];
        }

        return $this->sendViaHttpV1($credentialsFile, $tokens, $title, $body, $payload);
    }

    /**
     * Dispatch via Legacy FCM Endpoint (using server key)
     */
    protected function sendViaLegacyKey(string $serverKey, array $tokens, string $title, string $body, array $payload): array
    {
        try {
            $response = Http::withHeaders([
                'Authorization' => 'key=' . $serverKey,
                'Content-Type' => 'application/json',
            ])->timeout(10)->post('https://fcm.googleapis.com/fcm/send', [
                'registration_ids' => $tokens,
                'notification' => [
                    'title' => $title,
                    'body' => $body,
                    'sound' => 'default',
                    'click_action' => 'FLUTTER_NOTIFICATION_CLICK',
                ],
                'data' => array_merge([
                    'click_action' => 'FLUTTER_NOTIFICATION_CLICK',
                    'title' => $title,
                    'body' => $body,
                    'project_id' => $this->projectId,
                ], $payload),
                'priority' => 'high',
            ]);

            if ($response->successful()) {
                $result = $response->json();
                $successCount = $result['success'] ?? 0;
                $failureCount = $result['failure'] ?? 0;

                if (!empty($result['results'])) {
                    foreach ($result['results'] as $index => $res) {
                        if (isset($res['error']) && in_array($res['error'], ['NotRegistered', 'InvalidRegistration'], true)) {
                            $badToken = $tokens[$index] ?? null;
                            if ($badToken) {
                                DeviceNotificationToken::where('token_hash', hash('sha256', $badToken))->delete();
                            }
                        }
                    }
                }

                Log::info("FCM sent via legacy key [{$this->projectId}]: Success={$successCount}, Failure={$failureCount}");

                return [
                    'success' => true,
                    'project_id' => $this->projectId,
                    'sent_count' => $successCount,
                    'failure_count' => $failureCount,
                    'response' => $result,
                ];
            }

            Log::error('FCM legacy error response: ' . $response->body());

            return [
                'success' => false,
                'message' => 'FCM API error status ' . $response->status(),
                'response' => $response->json() ?? $response->body(),
            ];
        } catch (\Throwable $e) {
            Log::error('FCM legacy exception: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Dispatch via FCM HTTP v1 API using OAuth2 Bearer Token
     */
    protected function sendViaHttpV1(string $credentialsFile, array $tokens, string $title, string $body, array $payload): array
    {
        try {
            $accessToken = $this->getOAuth2AccessToken($credentialsFile);
            if (!$accessToken) {
                return [
                    'success' => false,
                    'message' => 'Could not obtain OAuth2 token from service account credentials.',
                ];
            }

            $successCount = 0;
            $failureCount = 0;
            $endpoint = "https://fcm.googleapis.com/v1/projects/{$this->projectId}/messages:send";

            $imageUrl = ! empty($payload['image']) ? (string) $payload['image'] : (! empty($payload['attachment']) ? (string) $payload['attachment'] : null);

            $apnsConfig = [
                'payload' => [
                    'aps' => ['sound' => 'default', 'mutable-content' => 1],
                ],
            ];
            if (! empty($imageUrl)) {
                $apnsConfig['fcm_options'] = ['image' => $imageUrl];
            }

            foreach ($tokens as $token) {
                $response = Http::withToken($accessToken)
                    ->timeout(8)
                    ->post($endpoint, [
                        'message' => array_filter([
                            'token' => $token,
                            'notification' => array_filter([
                                'title' => $title,
                                'body' => $body,
                                'image' => $imageUrl,
                            ]),
                            'data' => array_map('strval', array_merge([
                                'click_action' => 'FLUTTER_NOTIFICATION_CLICK',
                                'title' => $title,
                                'body' => $body,
                                'project_id' => $this->projectId,
                            ], $payload)),
                            'android' => [
                                'priority' => 'high',
                                'notification' => array_filter([
                                    'channel_id' => 'worthmarket_notifications',
                                    'sound' => 'default',
                                    'image' => $imageUrl,
                                ]),
                            ],
                            'apns' => $apnsConfig,
                            'webpush' => [
                                'fcm_options' => [
                                    'link' => str_starts_with((string) ($payload['link'] ?? ''), 'http')
                                        ? (string) $payload['link']
                                        : rtrim((string) config('app.url'), '/').'/'.ltrim((string) ($payload['link'] ?? '/client/messages'), '/'),
                                ],
                            ],
                        ]),
                    ]);

                if ($response->successful()) {
                    $successCount++;
                } else {
                    $failureCount++;
                    Log::warning("FCM HTTP v1 delivery failure for token [".substr($token, 0, 15)."...]: " . $response->body());
                    $resJson = $response->json();
                    if (isset($resJson['error']['details'])) {
                        foreach ($resJson['error']['details'] as $detail) {
                            if (($detail['errorCode'] ?? '') === 'UNREGISTERED') {
                                DeviceNotificationToken::where('token_hash', hash('sha256', $token))->delete();
                            }
                        }
                    }
                }
            }

            Log::info("FCM sent via HTTP v1 [{$this->projectId}]: Success={$successCount}, Failure={$failureCount}");

            return [
                'success' => true,
                'project_id' => $this->projectId,
                'sent_count' => $successCount,
                'failure_count' => $failureCount,
            ];
        } catch (\Throwable $e) {
            Log::error('FCM HTTP v1 exception: ' . $e->getMessage());

            return [
                'success' => false,
                'message' => $e->getMessage(),
            ];
        }
    }

    /**
     * Generate OAuth2 Access Token from Firebase Service Account JSON (without extra heavy dependencies)
     */
    protected function getOAuth2AccessToken(string $credentialsFile): ?string
    {
        $cacheKey = 'firebase_oauth_token_' . md5($credentialsFile);
        if ($cached = Cache::get($cacheKey)) {
            return $cached;
        }

        $creds = json_decode(file_get_contents($credentialsFile), true);
        if (empty($creds['client_email']) || empty($creds['private_key'])) {
            return null;
        }

        $now = time();
        $jwtHeader = rtrim(strtr(base64_encode(json_encode(['alg' => 'RS256', 'typ' => 'JWT'])), '+/', '-_'), '=');
        $jwtClaim = rtrim(strtr(base64_encode(json_encode([
            'iss' => $creds['client_email'],
            'scope' => 'https://www.googleapis.com/auth/firebase.messaging',
            'aud' => 'https://oauth2.googleapis.com/token',
            'iat' => $now,
            'exp' => $now + 3600,
        ])), '+/', '-_'), '=');

        $signatureInput = $jwtHeader . '.' . $jwtClaim;
        $binarySignature = '';
        if (!openssl_sign($signatureInput, $binarySignature, $creds['private_key'], OPENSSL_ALGO_SHA256)) {
            return null;
        }

        $jwt = $signatureInput . '.' . rtrim(strtr(base64_encode($binarySignature), '+/', '-_'), '=');

        $response = Http::asForm()->post('https://oauth2.googleapis.com/token', [
            'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
            'assertion' => $jwt,
        ]);

        if ($response->successful()) {
            $tokenData = $response->json();
            $accessToken = $tokenData['access_token'] ?? null;
            if ($accessToken) {
                Cache::put($cacheKey, $accessToken, now()->addMinutes(50));
                return $accessToken;
            }
        }

        return null;
    }

    /**
     * Send push notification to all active devices of specified users.
     *
     * @param array<int> $userIds
     * @param array<string, mixed> $payload
     */
    public function sendToUsers(array $userIds, string $title, string $body, array $payload = []): array
    {
        $tokens = DeviceNotificationToken::query()
            ->whereIn('user_id', $userIds)
            ->whereHas('user', fn ($q) => $q->where('status', 'active'))
            ->pluck('token')
            ->toArray();

        if (empty($tokens)) {
            return [
                'success' => true,
                'sent_count' => 0,
                'project_id' => $this->projectId,
                'message' => 'No active device tokens found for selected users.',
            ];
        }

        return $this->sendToTokens($tokens, $title, $body, $payload);
    }

    /**
     * Send push notification to all active devices registered across entire app.
     *
     * @param array<string, mixed> $payload
     */
    public function sendToAll(string $title, string $body, array $payload = []): array
    {
        $tokens = DeviceNotificationToken::query()
            ->whereHas('user', fn ($q) => $q->where('status', 'active'))
            ->pluck('token')
            ->toArray();

        if (empty($tokens)) {
            return [
                'success' => true,
                'sent_count' => 0,
                'project_id' => $this->projectId,
                'message' => 'No active device tokens found.',
            ];
        }

        return $this->sendToTokens($tokens, $title, $body, $payload);
    }
}