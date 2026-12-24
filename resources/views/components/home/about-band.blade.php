@props(['content' => []])
@php
    $benefits = [
        ['♢', 'Expert Research Analysts', 'SEBI registered market professionals.'],
        ['▦', 'Real-Time Market Updates', 'Stay ahead with lightning-fast notifications.'],
        ['♧', 'Dedicated Desk Support', 'Personalised guidance whenever you need it.'],
        ['♟', 'Trusted by Thousands', 'A rapidly growing community of disciplined traders.'],
    ];
@endphp

<section class="about-band">
    <div class="wrap about-grid">
        <div>
            <x-eyebrow>{{ $content['about_band_eyebrow'] ?? 'ABOUT WORTH MARKET RESEARCH' }}</x-eyebrow>
            <h2>{!! nl2br(e($content['about_band_title'] ?? "Driven by Research.\nBuilt on Trust.")) !!}</h2>
            <p>
                {{ $content['about_band_description'] ?? 'Worth Market Research was founded with an unyielding commitment — to make institutional-grade research accessible, actionable, and transparent for disciplined market participants.' }}
            </p>
            <a href="{{ route('about') }}" class="gold-btn">
                Know More About Us
            </a>
        </div>
        <div class="office-image">
            <span>
                {!! nl2br(e($content['about_band_banner_text'] ?? "Better\nResearch.\nBigger\nOpportunities.")) !!}
            </span>
        </div>
        <div class="benefits">
            @foreach ($benefits as $x)
                <div>
                    <i>{{ $x[0] }}</i>
                    <p>
                        <b>{{ $x[1] }}</b>
                        <small>{{ $x[2] }}</small>
                    </p>
                </div>
            @endforeach
        </div>
    </div>
</section>
