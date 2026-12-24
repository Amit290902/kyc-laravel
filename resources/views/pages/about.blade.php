@php
    $values = [
        ['01', 'Regulatory Integrity', 'Compliance before convenience. Full transparency.'],
        ['02', 'Actionable Clarity', 'Research you can understand and execute immediately.'],
        ['03', 'Risk Discipline', 'Capital preservation precedes profit generation.'],
        ['04', 'Client Alignment', 'Your long-term financial growth dictates our mandate.'],
    ];
@endphp

<x-layouts.app
    title="About Us | Worth Market Research"
    description="Learn about Worth Market Research — research with purpose, built on regulatory integrity and disciplined market intelligence."
>
    <x-page-hero
        eyebrow="ABOUT WORTH MARKET RESEARCH"
        title="Research with purpose.\nTrust by design."
        desc="We turn complex market movement into clear, actionable insight — helping investors and traders execute decisions with total confidence under Worth Market Research."
    />

    <x-home.about-band />

    <section class="section values">
        <div class="wrap">
            <x-section-title
                eyebrow="OUR VALUES"
                title="The Principles Behind Every Recommendation"
                subtitle="We adhere to stringent compliance, disciplined risk control, and investor-first ethics."
            />
            <div class="why-grid">
                @foreach ($values as $x)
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

    <x-faq />
</x-layouts.app>
