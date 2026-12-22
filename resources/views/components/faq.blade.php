@php
    try {
        $faqList = \App\Models\Faq::active()
            ->ordered()
            ->get();
    } catch (\Throwable $e) {
        $faqList = collect();
    }
@endphp

@if ($faqList->isNotEmpty())
<section class="section faq">
    <div class="wrap faq-grid">
        <div>
            <x-eyebrow>FREQUENTLY ASKED QUESTIONS</x-eyebrow>
            <h2>Get Answers to Your Queries</h2>
            <p>Everything you need to know about our SEBI-registered research and trading services.</p>
        </div>
        <div>
            @foreach ($faqList as $i => $faq)
                <button type="button" class="{{ $i === 0 ? 'active' : '' }}">
                    <span>{{ $faq->question }}</span>
                    <b>{{ $i === 0 ? '−' : '+' }}</b>
                    <p class="faq-answer" style="{{ $i === 0 ? 'display: block;' : 'display: none;' }}">
                        {{ $faq->answer }}
                    </p>
                </button>
            @endforeach
        </div>
    </div>
</section>
@endif
