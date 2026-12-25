<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    @php
        $siteSettings = app(\App\Services\SiteDataService::class)->getSettings();
        $defaultDescription = 'Actionable market research for disciplined traders and long-term investors by Worth Market Research. SEBI Reg. ' . ($siteSettings['sebi_registration_no'] ?? 'N/A') . ' | BSE Enlistment No. ' . ($siteSettings['bse_enlistment_number'] ?? 'N/A') . '.';
    @endphp
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    <title>{{ html_entity_decode((string) ($title ?? 'Worth Market Research | SEBI-Registered Market Intelligence'), ENT_QUOTES | ENT_HTML5, 'UTF-8') }}</title>
    <meta name="description" content="{{ $description ?? $defaultDescription }}">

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

    {{-- Compiled Vite Assets with Fail-Safe Fallback --}}
    @php
        $manifestExists = file_exists(public_path('build/manifest.json')) || file_exists(base_path('../public_html/build/manifest.json'));
    @endphp
    @if ($manifestExists)
        @vite(['resources/css/app.css', 'resources/js/app.js'])
    @else
        @php
            $builtCss = collect(glob(public_path('build/assets/*.css')))->sortDesc()->first();
            $builtJs = collect(glob(public_path('build/assets/*.js')))->sortDesc()->first();
            $cssFile = $builtCss ? '/build/assets/' . basename($builtCss) : '/build/assets/app-DyyH1CsI.css';
            $jsFile = $builtJs ? '/build/assets/' . basename($builtJs) : '/build/assets/app-DVN7jNMR.js';
        @endphp
        <link rel="stylesheet" href="{{ $cssFile }}">
        <script type="module" src="{{ $jsFile }}"></script>
    @endif

    @stack('styles')
</head>
<body>
    @if (! ($hideChrome ?? false))
        <x-header />
    @endif

    <main id="main-content">
        {{ $slot }}
    </main>

    @if (! ($hideChrome ?? false))
        <x-footer />

        <x-disclaimer-modal :content="$siteSettings['site_disclaimer_content'] ?? ''" />
    @endif

    @stack('scripts')
</body>
</html>
