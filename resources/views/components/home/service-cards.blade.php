@props(['flagshipServices' => null])

@php
    $flagshipServices = $flagshipServices ?? [
        [
            'tag' => 'EQUITY CASH',
            'title' => 'Delite Cash Market',
            'desc' => 'Selected cash-market ideas for active equity traders with clear risk levels and focused tracking on high-volume opportunities.',
            'features' => ['Intraday & Swing recommendations', 'Strict entry, target & stop-loss', 'High liquidity momentum tracking'],
            'image' => 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=800&q=85',
        ],
        [
            'tag' => 'OPTIONS MOMENTUM',
            'title' => 'Delite Stock Option',
            'desc' => 'Stock option calls formulated on real-time liquidity surges, volume breakouts, and favorable implied volatility metrics.',
            'features' => ['Defined risk-reward option strikes', 'Partial profit booking updates', 'Stop-loss revision upon confirmation'],
            'image' => 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=800&q=85',
        ],
        [
            'tag' => 'DERIVATIVES',
            'title' => 'Delite Stock Future',
            'desc' => 'High-conviction stock futures calls aligned with institutional price action, open interest changes, and trend continuation.',
            'features' => ['Price action breakout tracking', 'Leveraged risk mitigation model', 'Live market trail position alerts'],
            'image' => 'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=800&q=90',
        ],
        [
            'tag' => 'INDICES TRADING',
            'title' => 'Delite Index Option',
            'desc' => 'Strategic Nifty & Bank Nifty index setups designed for intraday directional moves, volatility spikes, and weekly expiry momentum.',
            'features' => ['Nifty & Bank Nifty index calls', 'Option decay control framework', 'Live volatility guidance throughout trading'],
            'image' => 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=85',
        ],
    ];
@endphp

@php
    $primaryServiceUrl = app(\App\Services\SiteDataService::class)->getPrimaryServiceUrl();
@endphp

<section class="section">
    <div class="wrap">
        <x-section-title
            eyebrow="OUR SERVICES"
            title="Comprehensive Research Solutions"
            subtitle="Specialized market intelligence engineered for active equity, derivatives, and index traders."
            action="View All Services"
            :actionHref="$primaryServiceUrl"
        />
        <div class="service-grid">
            @foreach ($flagshipServices as $s)
                <a href="{{ $s['url'] ?? $primaryServiceUrl }}" class="service-card-modern">
                    <div class="card-img-wrap">
                        <img
                            src="{{ $s['image'] }}"
                            alt="{{ $s['title'] }}"
                            width="800"
                            height="500"
                            loading="lazy"
                            style="width: 100%; height: 100%; object-fit: cover;"
                        />
                        <span class="card-tag">{{ $s['tag'] }}</span>
                    </div>
                    <div class="card-body">
                        <h3>{{ $s['title'] }}</h3>
                        <p>{{ $s['desc'] }}</p>
                        <div class="card-features">
                            @foreach ($s['features'] as $f)
                                <span>{{ $f }}</span>
                            @endforeach
                        </div>
                        <div class="card-action">
                            <span>Explore Strategy</span>
                            <span class="card-action-btn">
                                <x-arrow style="margin-left: 0; vertical-align: 0;" />
                            </span>
                        </div>
                    </div>
                </a>
            @endforeach
        </div>
    </div>
</section>
