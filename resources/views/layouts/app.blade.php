<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title>{{ $title ?? 'Worth Market Research | SEBI-Registered Market Intelligence' }}</title>
    @php($siteSettings = app(\App\Services\SiteDataService::class)->getSettings())
    <meta name="description" content="{{ $description ?? ('Actionable market research for disciplined traders and long-term investors by Worth Market Research. SEBI Reg. ' . ($siteSettings['sebi_registration_no'] ?? 'N/A') . ' | BSE Enlistment No. ' . ($siteSettings['bse_enlistment_number'] ?? 'N/A') . '.') }}">

    {{-- Favicon --}}
    @php
        $brandVer = \App\Models\Setting::get('branding_version', '1');
        $siteFavicon = url('/branding-asset/site_favicon') . '?v=' . $brandVer;
    @endphp
    <link rel="icon" type="image/x-icon" href="{{ $siteFavicon }}">
    <link rel="shortcut icon" href="{{ $siteFavicon }}">
    <link rel="apple-touch-icon" href="{{ $siteFavicon }}">

    {{-- Google Fonts --}}
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,600;1,700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">

    {{-- Compiled Vite Assets --}}
    @vite(['resources/css/app.css', 'resources/js/app.js'])

    @stack('styles')
</head>
<body>
    <x-header />

    <main id="main-content">
        {{ $slot }}
    </main>

    <x-footer />

    @stack('scripts')
</body>
</html>
