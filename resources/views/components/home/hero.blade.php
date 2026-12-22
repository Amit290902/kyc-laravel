@props(['content' => []])
<section class="tv-hero-root">
    {{-- 3D Orbiting Earth Video & Cosmic Space Canvas --}}
    <div class="tv-hero-canvas-wrap" aria-hidden="true">
        {{-- Subtle Starfield Overlay --}}
        <div class="tv-stars-layer"></div>

        {{-- Realistic 3D Earth Orbit Video Loop --}}
        <video
            class="tv-earth-video"
            autoplay
            loop
            muted
            playsinline
            preload="auto"
            poster="{{ asset('earth-poster.webp') }}"
        >
            <source src="{{ asset('earth-loop.mp4') }}" type="video/mp4" />
            <source src="https://static.tradingview.com/static/bundles/earth.avc1.f6a145c79bffd1ef7941.mp4" type="video/mp4" />
            <source src="https://static.tradingview.com/static/bundles/earth.a31bd806ce06fca5ae44.webm" type="video/webm" />
        </video>

        {{-- Cosmic Atmosphere Glow & Horizon Lens Flare --}}
        <div class="tv-horizon-sunflare"></div>
        <div class="tv-earth-atmosphere-glow"></div>
        <div class="tv-hero-top-vignette"></div>
        <div class="tv-hero-bottom-fade"></div>
    </div>

    {{-- Main Foreground Content (Dynamic Admin-Managed Data) --}}
    <div class="tv-hero-container">
        <div class="tv-hero-content">
            @if(!empty($content['hero_eyebrow']))
                <div class="tv-hero-eyebrow">
                    {{ $content['hero_eyebrow'] }}
                </div>
            @else
                <div class="tv-hero-eyebrow">
                    RESEARCH &nbsp;|&nbsp; DISCIPLINE &nbsp;|&nbsp; GROWTH
                </div>
            @endif

            <h1 class="tv-hero-title">
                {!! nl2br(e($content['hero_title'] ?? "Making Markets\nWork for You")) !!}
            </h1>

            <p class="tv-hero-subtitle">
                {{ $content['hero_description'] ?? 'SEBI-registered research services with actionable insights, real-time market updates, and expert analyst support to empower your trading and investment decisions.' }}
            </p>

            <div class="tv-hero-cta-group">
                <div class="tv-hero-buttons-row">
                    <a href="{{ route('kyc') }}" class="tv-btn-white-pill">
                        {{ $content['hero_cta_primary'] ?? 'Start KYC' }}
                    </a>
                    <a href="{{ app(\App\Services\SiteDataService::class)->getPrimaryServiceUrl() }}" class="tv-btn-outline-pill">
                        {{ $content['hero_cta_secondary'] ?? 'Explore Services' }}
                    </a>
                </div>

                <div class="tv-hero-trust-row">
                    <div class="tv-trust-item">
                        <span class="tv-trust-icon">⌾</span>
                        <span>SEBI Reg. <strong>{{ $content['hero_sebi_reg'] ?? 'N/A' }}</strong></span>
                    </div>
                    <span class="tv-trust-sep">•</span>
                    <div class="tv-trust-item">
                        <span class="tv-trust-icon">▥</span>
                        <span>BSE Enlistment <strong>{{ $content['hero_bse_enlistment'] ?? 'N/A' }}</strong></span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</section>
