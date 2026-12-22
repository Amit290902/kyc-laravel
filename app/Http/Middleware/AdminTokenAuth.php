<?php

namespace App\Http\Middleware;

use App\Models\Admin;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;

class AdminTokenAuth
{
    /**
     * Resolve and authenticate Admin from Bearer token, custom headers, query params, form data, or session.
     * Guarantees bulletproof authentication across all channels and hosting environments (cPanel, LiteSpeed, Apache, Nginx).
     */
    public function handle(Request $request, Closure $next)
    {
        // 1. Gather all potential token candidates from every possible channel
        $rawCandidates = [
            $request->query('admin_token'),
            $request->query('token'),
            $request->query('api_key'),
            $request->query('secure_key'),
            $request->bearerToken(),
            $request->header('X-Admin-Token'),
            $request->header('X-Api-Key'),
            $request->header('api-key'),
            $request->input('bearer_token'),
            $request->input('admin_token'),
            $request->input('api_key'),
            $request->input('secure_key'),
            $request->input('token'),
            $request->cookie('admin_token'),
        ];

        // Also check raw Authorization header if Apache/LiteSpeed stripped it from standard getallheaders()
        $authHeader = $request->header('Authorization')
            ?? $request->server('HTTP_AUTHORIZATION')
            ?? $request->server('REDIRECT_HTTP_AUTHORIZATION')
            ?? '';

        if (is_string($authHeader) && preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
            $rawCandidates[] = $matches[1];
        }

        // Filter and deduplicate valid string tokens
        $candidateTokens = [];
        foreach ($rawCandidates as $cand) {
            if (is_string($cand)) {
                $cand = trim($cand);
                if ($cand !== '' && ! in_array($cand, ['undefined', 'null'], true)) {
                    $candidateTokens[] = $cand;
                }
            }
        }
        $candidateTokens = array_values(array_unique($candidateTokens));

        $admin = null;
        $matchedToken = null;

        // 2. Priority Check: Active Laravel Session
        if ($request->hasSession()) {
            $sessionAdminId = $request->session()->get('admin_id');
            if ($sessionAdminId) {
                $admin = Admin::find($sessionAdminId);
            }
            if (! $admin) {
                $sessionAdmin = Auth::guard('admin')->user();
                if ($sessionAdmin instanceof Admin) {
                    $admin = $sessionAdmin;
                }
            }
        }

        // 3. Priority Check: Match candidate tokens against Session, Cache, or Database
        if (! $admin && ! empty($candidateTokens)) {
            foreach ($candidateTokens as $token) {
                // A. Check against Session token
                if ($request->hasSession()) {
                    $sessionToken = $request->session()->get('admin_token');
                    if ($sessionToken && hash_equals($sessionToken, $token)) {
                        $sessionAdminId = $request->session()->get('admin_id');
                        if ($sessionAdminId) {
                            $admin = Admin::find($sessionAdminId);
                            if ($admin) {
                                $matchedToken = $token;
                                break;
                            }
                        }
                    }
                }

                // B. Check against Cache
                $adminId = Cache::get('admin_token_'.$token);
                if ($adminId) {
                    $admin = Admin::find($adminId);
                    if ($admin) {
                        $matchedToken = $token;
                        break;
                    }
                }

                // C. Check against Database remember_token
                $dbAdmin = Admin::where('remember_token', $token)->first();
                if ($dbAdmin) {
                    $admin = $dbAdmin;
                    $matchedToken = $token;
                    Cache::put('admin_token_'.$token, $admin->id, now()->addDays(90));
                    break;
                }
            }
        }

        // 4. Fallback: If admin was found via session but no candidate matched yet, use session/DB token
        if ($admin && ! $matchedToken) {
            $matchedToken = ! empty($candidateTokens) ? $candidateTokens[0] : ($admin->remember_token ?? null);
        }

        // 5. Establish authenticated admin in guards and active session
        if ($admin) {
            Auth::guard('admin')->setUser($admin);
            Auth::shouldUse('admin');
            $request->setUserResolver(function ($guard = null) use ($admin) {
                if ($guard === null || $guard === 'admin') {
                    return $admin;
                }
                return Auth::guard($guard)->user();
            });

            if ($request->hasSession()) {
                Auth::guard('admin')->login($admin, true);
                $request->session()->put('admin_id', $admin->id);
                if ($matchedToken) {
                    $request->session()->put('admin_token', $matchedToken);
                }
            }
        }

        return $next($request);
    }
}
