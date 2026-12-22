<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        if (file_exists(app_path('Helpers/helpers.php'))) {
            require_once app_path('Helpers/helpers.php');
        }
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Auto-detect cPanel public_html directory for Vite and assets
        if (! file_exists(public_path('build/manifest.json')) && file_exists(base_path('../public_html/build/manifest.json'))) {
            app()->usePublicPath(realpath(base_path('../public_html')));
        }
    }
}
