@props(['variant' => 'header', 'class' => ''])

@php
    $isFooter = $variant === 'footer';
    $isIconOrLoader = in_array($variant, ['icon', 'loader']);
    
    $defaultLogo = asset('worthmarket-logo-transparent.webp');
    $defaultLoader = asset('loader-logo-mark.png');
    $siteName = \App\Models\Setting::get('site_name', 'Worth Market Research') ?: 'Worth Market Research';

    $rawLogo = \App\Models\Setting::get('site_logo') ?: \App\Models\Setting::get('logo');
    $rawLoader = \App\Models\Setting::get('site_loader');
    $brandVer = \App\Models\Setting::get('branding_version', '1');

    $siteLogo = url('/branding-asset/site_logo') . '?v=' . $brandVer;
    $siteLoader = url('/branding-asset/site_loader') . '?v=' . $brandVer;
@endphp

@if ($isIconOrLoader)
    <div class="brand-3d-mark {{ $class }}" aria-label="{{ $siteName }}">
        <img
            src="{{ $siteLoader }}"
            alt="{{ $siteName }}"
            width="56"
            height="56"
            style="object-fit: contain;"
            onerror="if (!this.dataset.fallback) { this.dataset.fallback = '1'; this.src = '{{ $defaultLoader }}'; }"
        />
    </div>
@else
    <img
        src="{{ $siteLogo }}"
        alt="{{ $siteName }}"
        class="brand-full-logo {{ $class }}"
        onerror="if (!this.dataset.fallback) { this.dataset.fallback = '1'; this.src = '{{ $defaultLogo }}'; }"
    />
@endif
