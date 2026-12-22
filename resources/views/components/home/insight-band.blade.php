@props(['content' => []])
<section class="insight-band">
    <div class="wrap insight-inner">
        <div>
            <x-eyebrow>{{ $content['insights_eyebrow'] ?? 'RESEARCH & INSIGHTS' }}</x-eyebrow>
            <h2>{!! nl2br(e($content['insights_title'] ?? "Knowledge for\na Better Tomorrow")) !!}</h2>
            <p>{{ $content['insights_description'] ?? 'Explore our latest daily market commentary, breakout scans, and deep-dive technical reports.' }}</p>
            <a href="{{ route('research') }}" class="gold-btn">
                View All Research <x-arrow />
            </a>
        </div>
        <blockquote>
            {!! nl2br(e($content['insights_quote'] ?? "“Markets reward discipline.\nResearch creates certainty.”")) !!}
        </blockquote>
    </div>
</section>
