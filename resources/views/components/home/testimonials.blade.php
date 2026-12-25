@php
    $reviews = [
        [
            '“Worth Market Research has completely transformed my trading consistency. Their option strike selection and stop-loss levels are remarkably precise.”',
            'Rohit S.',
            'Full-Time Index Trader, Mumbai',
        ],
        [
            '“Professional team with high ethical standards. The follow-up alerts and risk-first guidance keep me disciplined during volatile expiries.”',
            'Priya M.',
            'Equity Investor, Bangalore',
        ],
        [
            '“The dedicated analyst support and prompt KYC onboarding made the whole experience seamless. Best research partner I\'ve traded with.”',
            'Amit K.',
            'HNI Derivatives Trader, Delhi',
        ],
    ];
@endphp

<section class="section testimonials">
    <div class="wrap">
        <x-section-title
            eyebrow="CLIENT TESTIMONIALS"
            title="Trusted by Active Traders Across India"
            subtitle="Real experiences from traders and investors who rely on our research discipline daily."
        />
        <div class="testimonial-grid">
            @foreach ($reviews as $x)
                <div>
                    <p>{{ $x[0] }}</p>
                    <div style="display: flex; align-items: center;">
                        <span class="avatar">{{ $x[1][0] }}</span>
                        <div>
                            <b>{{ $x[1] }}</b>
                            <small>{{ $x[2] }}</small>
                        </div>
                    </div>
                </div>
            @endforeach
        </div>
    </div>
</section>
