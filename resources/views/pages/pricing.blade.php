@php
    $categories = $categories ?? [
        ['name' => 'Money Mantra', 'slug' => 'money-mantra'],
        ['name' => 'Express Services', 'slug' => 'express-services'],
    ];

    $pricingData = $pricingData ?? [];
    $activeCategorySlug = !empty($categories) ? ($categories[0]['slug'] ?? null) : null;
@endphp

<x-layouts.app
    title="Pricing & Plans | Worth Market Research"
    description="Transparent pricing packages for active traders and long-term investors. Choose from consultation, half-yearly, and yearly packages."
>
    <x-page-hero
        eyebrow="TRANSPARENT PLANS"
        title="Research packages\nbuilt for your goals."
        desc="Clear, upfront pricing with no hidden charges. Choose from active trading services to long-term wealth portfolios."
    />

    <section class="pricing-section-new">
        <div class="wrap">
            <div class="pricing-header">
                <x-eyebrow>TRANSPARENT PRICING</x-eyebrow>
                <h2>Our Service Pricing Plans</h2>
                <p>
                    Choose from flexible consultation, half-yearly, and yearly packages crafted for active market participants and discerning wealth builders.
                </p>
            </div>

            {{-- Dynamic Tab Toggle --}}
            @if (!empty($categories))
                <div class="pricing-tabs-wrap">
                    <div class="pricing-tabs-pill">
                        @foreach ($categories as $cat)
                            <button
                                type="button"
                                class="pricing-tab-btn {{ $cat['slug'] === $activeCategorySlug ? 'active' : '' }}"
                                data-tab="{{ $cat['slug'] }}"
                            >
                                {{ $cat['name'] }}
                            </button>
                        @endforeach
                    </div>
                </div>
            @endif

            {{-- Stack of Tables with Duration, Price, Buy Now --}}
            <div class="pricing-tables-stack">
                @forelse ($pricingData as $item)
                    <div
                        class="pricing-table-card"
                        data-category="{{ $item['category'] }}"
                        style="{{ $item['category'] === $activeCategorySlug ? 'display: block;' : 'display: none;' }}"
                    >
                        <div class="pricing-table-header">
                            <h3>
                                <span>{{ $item['service'] }}</span>
                            </h3>
                            <a href="{{ route('contact') }}" style="font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 4px;">
                                Enquire Details <x-arrow />
                            </a>
                        </div>

                        <div class="pricing-table-responsive">
                            <table class="phoenix-table">
                                <thead>
                                    <tr>
                                        <th style="width: 35%;">Duration</th>
                                        <th style="width: 40%;">Price</th>
                                        <th style="width: 25%;">Buy Now</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @foreach ($item['rows'] as $r)
                                        <tr>
                                            <td class="duration-cell">{{ $r['duration'] }}</td>
                                            <td class="price-cell">{{ $r['price'] }}</td>
                                            <td>
                                                <a
                                                    href="{{ route('payments', ['service' => $item['service'], 'plan' => $r['duration']]) }}"
                                                    class="buy-now-btn"
                                                >
                                                    Buy Now
                                                </a>
                                            </td>
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>
                        </div>
                    </div>
                @empty
                    <div class="pricing-table-card" style="display: block; text-align: center; padding: 48px 20px;">
                        <p style="color: #9ba8b5; font-size: 16px; margin-bottom: 16px;">
                            No pricing plans currently available.
                        </p>
                        <a href="{{ route('contact') }}" class="buy-now-btn" style="display: inline-block;">
                            Contact Our Advisory Team
                        </a>
                    </div>
                @endforelse
            </div>
        </div>
    </section>

    <x-faq />
</x-layouts.app>
