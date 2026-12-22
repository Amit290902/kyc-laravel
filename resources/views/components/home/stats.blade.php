@props(['content' => []])
@php
    $statsList = [
        [
            'type' => 'years',
            'value' => $content['stats_years'] ?? '10+',
            'label' => 'Years of Market Excellence',
        ],
        [
            'type' => 'clients',
            'value' => $content['stats_clients'] ?? '5,000+',
            'label' => 'Active & Satisfied Clients',
        ],
        [
            'type' => 'accuracy',
            'value' => $content['stats_accuracy'] ?? '100%',
            'label' => 'Data & Research Driven',
        ],
        [
            'type' => 'compliance',
            'value' => $content['stats_compliance'] ?? 'SEBI',
            'label' => 'Registered & Verified',
        ],
    ];
@endphp

<div class="stats tv-stats-section">
    <div class="wrap stat-grid tv-stat-grid">
        @foreach ($statsList as $x)
            <div class="tv-stat-card">
                <div class="tv-stat-icon-wrap" aria-hidden="true">
                    @if ($x['type'] === 'years')
                        {{-- Trophy / Experience Award Icon --}}
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                            <path d="M4 22h16"></path>
                            <path d="M10 14.66V17c0 .55-.45 1-1 1H8c-.55 0-1 .45-1 1v1h10v-1c0-.55-.45-1-1-1h-1c-.55 0-1-.45-1-1v-2.34"></path>
                            <path d="M6 4h12v7a6 6 0 0 1-12 0V4z"></path>
                        </svg>
                    @elseif ($x['type'] === 'clients')
                        {{-- Active Clients / Community Users Icon --}}
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path>
                            <circle cx="9" cy="7" r="4"></circle>
                            <path d="M22 21v-2a4 4 0 0 0-3-3.87"></path>
                            <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                        </svg>
                    @elseif ($x['type'] === 'accuracy')
                        {{-- Analytics & Market Intelligence Chart Icon --}}
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10"></line>
                            <line x1="12" y1="20" x2="12" y2="4"></line>
                            <line x1="6" y1="20" x2="6" y2="14"></line>
                            <line x1="2" y1="20" x2="22" y2="20"></line>
                        </svg>
                    @else
                        {{-- SEBI Compliance Shield Check Icon --}}
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                            <polyline points="9 12 11 14 15 10"></polyline>
                        </svg>
                    @endif
                </div>

                <div class="tv-stat-text">
                    <b class="tv-stat-value">{{ $x['value'] }}</b>
                    <small class="tv-stat-label">{{ $x['label'] }}</small>
                </div>
            </div>
        @endforeach
    </div>
</div>
