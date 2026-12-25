<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;

class ClientTokenAuth
{
    /**
     * Resolve and authenticate Client user from Bearer token, custom header, query param, or form input.
     * Guarantees persistent 90-day client session even if browser cookies are blocked or dropped on cPanel.
     */
    public function handle(Request $request, Closure $next)
    {
        $token = $request->bearerToken()
            ?? $request->header('X-Client-Token')
            ?? $request->query('client_token')
            ?? $request->query('token')
            ?? $request->input('bearer_token')
            ?? $request->input('client_token')
            ?? $request->input('token')
            ?? $request->cookie('client_token');

        if (! $token) {
            $authHeader = $request->header('Authorization')
                ?? $request->server('HTTP_AUTHORIZATION')
                ?? $request->server('REDIRECT_HTTP_AUTHORIZATION')
                ?? '';

            if (is_string($authHeader) && preg_match('/Bearer\s+(\S+)/i', $authHeader, $matches)) {
                $token = $matches[1];
            }
        }

        // Filter out accidental invalid literal strings
        if ($token && in_array($token, ['undefined', 'null', ''], true)) {
            $token = null;
        }

        $user = null;

        if ($token) {
            $userId = Cache::get('client_token_'.$token);
            $user = $userId ? User::find($userId) : null;

            if (! $user) {
                $user = User::where('remember_token', $token)->first();
                if ($user) {
                    Cache::put('client_token_'.$token, $user->id, now()->addDays(90));
                }
            }
        }

        // Fallback: If no token or token lookup failed, check active session guard
        if (! $user) {
            $sessionUser = Auth::guard('web')->user();
            if ($sessionUser) {
                $user = $sessionUser;
                if (empty($user->remember_token)) {
                    $newToken = \Illuminate\Support\Str::random(64);
                    $user->forceFill(['remember_token' => $newToken])->save();
                    Cache::put('client_token_'.$newToken, $user->id, now()->addDays(90));
                }
            }
        }

        if ($user) {
            // Block inactive clients from API access (Web & Flutter Mobile App)
            if (in_array($user->status, ['inactive', 'blocked'], true)) {
                $isImpersonating = $request->hasSession() && $request->session()->get('impersonated_by_admin');
                if (! $isImpersonating) {
                    Auth::guard('web')->logout();
                    if ($token) {
                        Cache::forget('client_token_'.$token);
                    }
                    return response()->json([
                        'success' => false,
                        'message' => 'Access Denied: Your account is currently inactive. Please contact the Worth Market Research team for assistance.',
                    ], 403);
                }
            }

            Auth::guard('web')->setUser($user);
            Auth::shouldUse('web');
            $request->setUserResolver(function ($guard = null) use ($user) {
                if ($guard === null || $guard === 'web') {
                    return $user;
                }
                return Auth::guard($guard)->user();
            });
            if ($request->hasSession()) {
                Auth::guard('web')->login($user, true);
            }
        }

        return $next($request);
    }
}

