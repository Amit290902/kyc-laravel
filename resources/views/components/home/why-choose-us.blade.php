@props(['content' => []])
@php
    $points = [
        ['✦', 'Absolute Clarity', 'Simplified, actionable entry and exit framework.'],
        ['◎', 'Consistency', 'Proven research process refined over a decade.'],
        ['▥', 'High-Alpha Opportunities', 'Direct access to volume and trend breakouts.'],
        ['♧', 'Direct Analyst Desk', 'We stand with you throughout every trading session.'],
    ];
@endphp

<section class="section why">
    <div class="wrap">
        <x-section-title
            :eyebrow="$content['why_eyebrow'] ?? 'WHY CHOOSE US'"
            :title="$content['why_title'] ?? 'More Than Just Research'"
            :subtitle="$content['why_subtitle'] ?? 'We combine regulatory rigor with technical precision to deliver unmatched clarity.'"
        />
        <div class="why-grid">
            @foreach ($points as $x)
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
