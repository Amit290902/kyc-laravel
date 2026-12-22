<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->alias([
            'admin.token' => \App\Http\Middleware\AdminTokenAuth::class,
            'external.api.token' => \App\Http\Middleware\ExternalApiTokenAuth::class,
            'client.token' => \App\Http\Middleware\ClientTokenAuth::class,
            'super_admin' => \App\Http\Middleware\EnsureSuperAdmin::class,
            'regular_admin' => \App\Http\Middleware\EnsureRegularAdmin::class,
        ]);
        $middleware->priority([
            'admin.token',
            'external.api.token',
            'client.token',
            'auth',
            \App\Http\Middleware\AdminTokenAuth::class,
            \App\Http\Middleware\ExternalApiTokenAuth::class,
            \App\Http\Middleware\ClientTokenAuth::class,
            \Illuminate\Auth\Middleware\Authenticate::class,
            \Illuminate\Contracts\Auth\Middleware\AuthenticatesRequests::class,
            \Illuminate\Routing\Middleware\SubstituteBindings::class,
        ]);
        $middleware->trustProxies(at: '*');
        $middleware->web(prepend: [
            \App\Http\Middleware\DeduplicateSessionCookies::class,
        ]);
        $middleware->encryptCookies(except: [
            'admin_token',
            'client_token',
            'admin_impersonating',
            'super_admin_impersonating',
            'original_super_admin_token',
            'original_super_admin_code',
        ]);
        $middleware->validateCsrfTokens(except: [
            'api/*',
            'kyc',
            'kyc/*',
            'mitc',
            'mitc/*',
            'contact',
            'contact/*',
            'reset-password',
            'reset-password/*',
            '*reset-password*',
            'forgot-password',
            'forgot-password/*',
            '*forgot-password*',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->render(function (\Throwable $e, $request) {
            $is419 = $e instanceof \Illuminate\Session\TokenMismatchException
                || ($e instanceof \Symfony\Component\HttpKernel\Exception\HttpException && $e->getStatusCode() === 419);

            if (! $is419) {
                return null;
            }

            if ($request->expectsJson() || $request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Your security session has expired. Please refresh the page or submit again.'
                ], 419);
            }
            if ($request->is('*reset-password*') || $request->is('*forgot-password*')) {
                return redirect()->route('password.request')->withErrors(['email' => 'Your security session has expired. Please request a new password reset link.']);
            }
            return back()->withInput()->withErrors(['session' => 'Your security session has expired. Please try submitting again.']);
        });
        $exceptions->render(function (\Illuminate\Auth\AuthenticationException $e, $request) {
            if ($request->is('api/*') || $request->expectsJson()) {
                return response()->json([
                    'message' => 'Unauthenticated.',
                ], 401, [
                    'WWW-Authenticate' => 'Bearer',
                    'Content-Type' => 'application/json',
                ]);
            }
        });
    })->create();
