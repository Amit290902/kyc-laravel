@php
    $category = $category ?? [
        'name' => 'Our Services',
        'title' => 'Our Services',
        'hero_title' => 'Our Services',
        'description' => 'Precision research recommendations designed for active market participants and long-term investors.',
    ];
    $cards = $cards ?? [];
    $pageTitle = ($category['title'] ?? $category['name']) . ' | Worth Market Research';
@endphp

<x-layouts.app
    :title="$pageTitle"
    :description="$category['description'] ?? ''"
>
    @push('styles')
        <style>
            .detail-grid article {
                display: flex;
                flex-direction: column;
                height: 100%;
            }
            .detail-grid article > a {
                margin-top: auto;
                align-self: flex-start;
                align-items: center;
            }
        </style>
    @endpush

    <x-page-hero
        eyebrow="OUR SERVICES"
        :title="$category['hero_title'] ?? $category['name']"
        :desc="$category['description'] ?? null"
    />

    <section class="section">
        <div class="wrap">
            @if (!empty($cards))
                <div class="detail-grid">
                    @foreach ($cards as $i => $c)
                        <article>
                            <span>{{ str_pad((string) ($i + 1), 2, '0', STR_PAD_LEFT) }}</span>
                            <h2>{{ $c['name'] }}</h2>
                            @if (!empty($c['description']))
                                <p>{{ $c['description'] }}</p>
                            @endif
                            @if (!empty($c['features']))
                                <ul>
                                    @foreach ($c['features'] as $feature)
                                        <li>{{ $feature }}</li>
                                    @endforeach
                                </ul>
                            @endif
                            <a href="{{ route('pricing') }}">
                                View Pricing &amp; Duration <x-arrow />
                            </a>
                        </article>
                    @endforeach
                </div>
            @else
                <div class="empty-services-state" style="text-align: center; padding: 48px 24px; border: 1px solid var(--border, #e5e7eb); border-radius: 16px;">
                    <h2 style="margin-bottom: 10px;">Services Coming Soon</h2>
                    <p style="color: var(--muted, #6b7280); margin-bottom: 24px;">
                        No active services are currently listed under {{ $category['name'] }}. Explore our pricing plans or contact our desk for tailored research options.
                    </p>
                    <a href="{{ route('pricing') }}" class="gold-btn">
                        View Pricing Plans <x-arrow />
                    </a>
                </div>
            @endif
        </div>
    </section>

    <x-faq />
</x-layouts.app>
