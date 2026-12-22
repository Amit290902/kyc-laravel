@props(['articles' => null])

@php
    $items = $articles;
    if (!$items || (is_countable($items) && count($items) === 0)) {
        try {
            $dbArticles = \App\Models\BlogPost::whereIn('status', ['active', 'published'])
                ->with('category')
                ->orderByDesc('published_at')
                ->orderByDesc('created_at')
                ->take(6)
                ->get();
            if ($dbArticles->isNotEmpty()) {
                $items = $dbArticles;
            }
        } catch (\Throwable $e) {}
    }

    $defaultArts = [
        [
            'title' => 'Market Outlook – High-Conviction Opportunities in 2026',
            'image' => 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=700&q=85',
            'date' => '19 Sep 2026',
            'author' => 'Research Desk',
        ],
        [
            'title' => 'Nifty at Key Levels – Technical Structure & Breakout Targets',
            'image' => 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=800&q=85',
            'date' => '17 Sep 2026',
            'author' => 'Research Desk',
        ],
        [
            'title' => 'Banking & Auto Sector Trends – Where Institutional Capital Is Flowing',
            'image' => 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=700&q=85',
            'date' => '15 Sep 2026',
            'author' => 'Research Desk',
        ],
    ];
@endphp

<section class="section articles">
    <div class="wrap">
        <x-section-title
            eyebrow="LATEST INSIGHTS"
            title="Market Outlook & Technical Studies"
            subtitle="Regular deep-dives into macroeconomic conditions, sector rotations, and breakout setups."
            action="View All Research"
            actionHref="{{ route('research') }}"
        />
        <div class="article-grid">
            @if ($items && (is_countable($items) ? count($items) > 0 : true))
                @foreach ($items as $post)
                    <a href="{{ route('research') }}" class="article-card">
                        <div class="article-card-img-wrap">
                            <img
                                src="{{ $post->featured_image_url ?: 'https://images.unsplash.com/photo-1642790106117-e829e14a795f?auto=format&fit=crop&w=700&q=85' }}"
                                alt="{{ $post->title }}"
                                loading="lazy"
                            />
                            <span class="article-card-badge">{{ $post->category?->name ?? 'Market Research' }}</span>
                        </div>
                        <div class="article-card-content">
                            <div class="article-card-meta">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                    <line x1="16" y1="2" x2="16" y2="6"></line>
                                    <line x1="8" y1="2" x2="8" y2="6"></line>
                                    <line x1="3" y1="10" x2="21" y2="10"></line>
                                </svg>
                                <span>{{ $post->published_at?->format('d M Y') ?? $post->created_at?->format('d M Y') }}</span>
                            </div>
                            <h3 class="article-card-title">{{ $post->title }}</h3>
                            <div class="article-card-action">
                                <span>Read In-Depth Analysis</span>
                                <x-arrow />
                            </div>
                        </div>
                    </a>
                @endforeach
            @else
                @foreach ($defaultArts as $a)
                    <a href="{{ route('research') }}" class="article-card">
                        <div class="article-card-img-wrap">
                            <img
                                src="{{ $a['image'] }}"
                                alt="{{ $a['title'] }}"
                                loading="lazy"
                            />
                            <span class="article-card-badge">Market Research</span>
                        </div>
                        <div class="article-card-content">
                            <div class="article-card-meta">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                    <line x1="16" y1="2" x2="16" y2="6"></line>
                                    <line x1="8" y1="2" x2="8" y2="6"></line>
                                    <line x1="3" y1="10" x2="21" y2="10"></line>
                                </svg>
                                <span>{{ $a['date'] }}</span>
                            </div>
                            <h3 class="article-card-title">{{ $a['title'] }}</h3>
                            <div class="article-card-action">
                                <span>Read In-Depth Analysis</span>
                                <x-arrow />
                            </div>
                        </div>
                    </a>
                @endforeach
            @endif
        </div>
    </div>
</section>
