<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ExternalApiTokenAuth
{
    /**
     * Authenticate external REST API v1 requests using the permanent EXTERNAL_API_TOKEN from .env,
     * falling back to AdminTokenAuth for logged-in admin panel sessions/tokens.
     */
    public function handle(Request $request, Closure $next)
    {
        $envToken = trim((string) config('services.external_api.token', ''));

        if ($envToken !== '') {
            $candidates = $this->extractCandidateTokens($request);
            foreach ($candidates as $token) {
                if (hash_equals($envToken, $token)) {
                    $admin = Admin::where('role', 'super_admin')->orderBy('id')->first()
                        ?? Admin::orderBy('id')->first();

                    if ($admin) {
                        Auth::guard('admin')->setUser($admin);
                        Auth::shouldUse('admin');
                        $request->setUserResolver(function ($guard = null) use ($admin) {
                            if ($guard === null || $guard === 'admin') {
                                return $admin;
                            }

                            return Auth::guard($guard)->user();
                        });

                        return $next($request);
                    }
                }
            }
        }

        return app(AdminTokenAuth::class)->handle($request, $next);
    }

    /**
     * @return array<int, string>
     */
    private function extractCandidateTokens(Request $request): array
    {
        $rawCandidates = [
            $request->bearerToken(),
            $request->header('X-Api-Key'),
            $request->header('api-key'),
            $request->header('X-Admin-Token'),
            $request->query('token'),
            $request->query('api_key'),
            $request->query('secure_key'),
            $request->query('admin_token'),
            $request->input('bearer_token'),
            $request->input('token'),
            $request->input('api_key'),
            $request->input('secure_key'),
        ];

        $authHeader = $request->header('Authorization')
            ?? $request->server('HTTP_AUTHORIZATION')
            ?? $request->server('REDIRECT_HTTP_AUTHORIZATION')
            ?? '';

        if (is_string($authHeader) && preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
            $rawCandidates[] = $matches[1];
        }

        $tokens = [];
        foreach ($rawCandidates as $cand) {
            if (is_string($cand)) {
                $cand = trim($cand);
                if ($cand !== '' && ! in_array($cand, ['undefined', 'null'], true)) {
                    $tokens[] = $cand;
                }
            }
        }

        return array_values(array_unique($tokens));
    }
}
