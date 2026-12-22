<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Contracts\Encryption\Encrypter;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class DeduplicateSessionCookies
{
    /**
     * Resolve duplicate session and XSRF cookies caused by HTTPS/HTTP protocol transitions,
     * reverse proxy path collisions, or legacy cookie scope mismatches.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $rawCookieHeader = $request->server('HTTP_COOKIE') ?? $request->header('Cookie');

        if ($rawCookieHeader && is_string($rawCookieHeader)) {
            $sessionCookieName = config('session.cookie', 'laravel_session');
            $this->normalizeDuplicateCookie($request, $rawCookieHeader, $sessionCookieName, true);
            $this->normalizeDuplicateCookie($request, $rawCookieHeader, 'XSRF-TOKEN', false);
        }

        return $next($request);
    }

    /**
     * Parse raw cookie header and select the valid/active cookie candidate when duplicates occur.
     */
    protected function normalizeDuplicateCookie(Request $request, string $rawCookieHeader, string $cookieName, bool $isSession): void
    {
        if (! str_contains($rawCookieHeader, $cookieName.'=')) {
            return;
        }

        $pattern = '/(?:^|;\s*)'.preg_quote($cookieName, '/').'=([^;]+)/';
        if (! preg_match_all($pattern, $rawCookieHeader, $matches) || count($matches[1]) <= 1) {
            return;
        }

        $candidates = array_values(array_unique($matches[1]));
        if (count($candidates) <= 1) {
            return;
        }

        $selected = null;

        if ($isSession) {
            $selected = $this->resolveActiveSessionCandidate($candidates);
        }

        // If no active session matched or for non-session cookies, select the last occurrence
        // as per RFC 6265 (browsers list more specific/recent cookies later in the header)
        if (! $selected) {
            $selected = urldecode(end($candidates));
        }

        $request->cookies->set($cookieName, $selected);
        $_COOKIE[$cookieName] = $selected;
    }

    /**
     * Check which session cookie candidate corresponds to an existing, non-expired session.
     */
    protected function resolveActiveSessionCandidate(array $candidates): ?string
    {
        $driver = config('session.driver');
        $encrypter = app(Encrypter::class);

        foreach ($candidates as $candidate) {
            try {
                $rawVal = urldecode($candidate);
                $sessionId = null;

                try {
                    $decrypted = $encrypter->decrypt($rawVal, false);
                    if (is_string($decrypted) && str_contains($decrypted, '|')) {
                        $sessionId = explode('|', $decrypted, 2)[1];
                    } else {
                        $sessionId = $decrypted;
                    }
                } catch (\Throwable) {
                    $sessionId = $rawVal;
                }

                if (! is_string($sessionId) || strlen($sessionId) < 20) {
                    continue;
                }

                if ($driver === 'database') {
                    $sessionTable = config('session.table', 'sessions');
                    if (DB::table($sessionTable)->where('id', $sessionId)->exists()) {
                        return $rawVal;
                    }
                } elseif ($driver === 'file') {
                    $filesPath = config('session.files', storage_path('framework/sessions'));
                    if (file_exists($filesPath.'/'.$sessionId)) {
                        return $rawVal;
                    }
                }
            } catch (\Throwable) {
                continue;
            }
        }

        return null;
    }
}
