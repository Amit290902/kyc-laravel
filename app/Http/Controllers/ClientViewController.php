<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class ClientViewController extends Controller
{
    /**
     * Render the Client Portal Single-Page Application.
     */
    public function index(Request $request, ?string $subpath = null)
    {
        // 1. Check for built Client static HTML in public/admin-app/client.html or public/client-app/index.html
        $clientFile = public_path('admin-app/client.html');
        if (File::exists($clientFile)) {
            $html = File::get($clientFile);
            $base = rtrim(request()->getBaseUrl(), '/');
            if ($base !== '') {
                $html = str_replace(
                    ['"/_next/', "'/_next/", '"/branding-asset/', "'/branding-asset/"],
                    ['"' . $base . '/_next/', "'" . $base . "/_next/", '"' . $base . '/branding-asset/', "'" . $base . "/branding-asset/"],
                    $html
                );
            }
            return response($html, 200, [
                'Content-Type' => 'text/html; charset=UTF-8',
                'X-Frame-Options' => 'SAMEORIGIN',
            ]);
        }

        $exportedIndex = public_path('client-app/index.html');
        if (File::exists($exportedIndex)) {
            $html = File::get($exportedIndex);
            $base = rtrim(request()->getBaseUrl(), '/');
            if ($base !== '') {
                $html = str_replace(
                    ['"/_next/', "'/_next/", '"/branding-asset/', "'/branding-asset/"],
                    ['"' . $base . '/_next/', "'" . $base . "/_next/", '"' . $base . '/branding-asset/', "'" . $base . "/branding-asset/"],
                    $html
                );
            }
            return response($html, 200, [
                'Content-Type' => 'text/html; charset=UTF-8',
                'X-Frame-Options' => 'SAMEORIGIN',
            ]);
        }

        // 2. Check for general admin-app SPA index.html
        $adminAppIndex = public_path('admin-app/index.html');
        if (File::exists($adminAppIndex)) {
            $html = File::get($adminAppIndex);
            $base = rtrim(request()->getBaseUrl(), '/');
            if ($base !== '') {
                $html = str_replace(
                    ['"/_next/', "'/_next/", '"/branding-asset/', "'/branding-asset/"],
                    ['"' . $base . '/_next/', "'" . $base . "/_next/", '"' . $base . '/branding-asset/', "'" . $base . "/branding-asset/"],
                    $html
                );
            }
            return response($html, 200, [
                'Content-Type' => 'text/html; charset=UTF-8',
                'X-Frame-Options' => 'SAMEORIGIN',
            ]);
        }

        // 3. Fallback to Blade-based client view
        return view('pages.client-portal');
    }
}
