<div id="tv-search-dialog" class="tv-search-backdrop" style="display: none;" role="dialog" aria-modal="true">
    <div class="tv-search-modal" onclick="event.stopPropagation();">
        <div class="tv-search-header">
            <svg class="tv-search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="11" cy="11" r="8"></circle>
                <path d="m21 21-4.35-4.35"></path>
            </svg>
            <input
                id="tv-search-input"
                type="text"
                class="tv-search-input"
                placeholder="Search markets, symbols, services, or pages..."
                autocomplete="off"
            />
            <button type="button" class="tv-search-close" onclick="closeSearchModal()" aria-label="Close search">
                <kbd>ESC</kbd>
            </button>
        </div>

        <div id="tv-search-results" class="tv-search-results">
            <!-- Search items loaded dynamically by script -->
        </div>

        <div class="tv-search-footer">
            <span>Navigate with <kbd>↑</kbd> <kbd>↓</kbd></span>
            <span>Select with <kbd>Enter</kbd></span>
            <span>Close with <kbd>ESC</kbd></span>
        </div>
    </div>
</div>

@php
    $searchCategories = app(\App\Services\SiteDataService::class)->getActiveServiceCategories();
    $searchPrimaryUrl = $searchCategories[0]['url'] ?? url('/services');
@endphp

<script>
    const SEARCH_ITEMS = [
        { title: "Nifty 50 Index Setup", category: "Market", href: "{{ route('research') }}", badge: "Live" },
        { title: "Bank Nifty Weekly Options", category: "Market", href: "{{ $searchPrimaryUrl }}", badge: "Active" },
        { title: "BSE Sensex Benchmark", category: "Market", href: "{{ route('research') }}", badge: "Index" },
        @foreach ($searchCategories as $cat)
        { title: @json($cat['name']), category: "Service", href: @json($cat['url']), badge: "Category" },
        @endforeach
        { title: "Transparent Pricing Plans", category: "Page", href: "{{ route('pricing') }}" },
        { title: "Client KYC Verification", category: "Page", href: "{{ route('kyc') }}", badge: "SEBI" },
        { title: "Client Portal Login", category: "Page", href: "{{ route('client.portal') }}" },
        { title: "Payment & Subscription", category: "Page", href: "{{ route('payments') }}" },
        { title: "SEBI Regulatory Disclosures", category: "Compliance", href: "{{ route('regulatory') }}" },
        // { title: "MITC (Most Important Terms)", category: "Compliance", href: "{{ route('mitc') }}" },
        { title: "About Worth Market Research", category: "Page", href: "{{ route('about') }}" },
        { title: "Contact Client Desk", category: "Page", href: "{{ route('contact') }}" },
    ];

    function openSearchModal() {
        const modal = document.getElementById('tv-search-dialog');
        const input = document.getElementById('tv-search-input');
        if (modal) {
            modal.style.display = 'flex';
            renderSearchResults('');
            setTimeout(() => input && input.focus(), 50);
        }
    }

    function closeSearchModal() {
        const modal = document.getElementById('tv-search-dialog');
        if (modal) {
            modal.style.display = 'none';
        }
    }

    function renderSearchResults(query) {
        const container = document.getElementById('tv-search-results');
        if (!container) return;

        const q = (query || '').toLowerCase().trim();
        const results = q ? SEARCH_ITEMS.filter(i => 
            i.title.toLowerCase().includes(q) || 
            i.category.toLowerCase().includes(q) ||
            (i.badge && i.badge.toLowerCase().includes(q))
        ) : SEARCH_ITEMS.slice(0, 8);

        if (results.length === 0) {
            container.innerHTML = `<div class="tv-search-empty">No results found for "${query}"</div>`;
            return;
        }

        container.innerHTML = results.map(item => `
            <a href="${item.href}" class="tv-search-item" style="text-decoration:none;">
                <div class="tv-search-item-left">
                    <span class="tv-search-category-tag">${item.category}</span>
                    <span class="tv-search-item-title">${item.title}</span>
                </div>
                ${item.badge ? `<span class="tv-search-item-badge">${item.badge}</span>` : ''}
            </a>
        `).join('');
    }

    document.addEventListener('DOMContentLoaded', () => {
        const searchInput = document.getElementById('tv-search-input');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));
        }

        const modal = document.getElementById('tv-search-dialog');
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeSearchModal();
            });
        }

        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                const modal = document.getElementById('tv-search-dialog');
                if (modal && modal.style.display === 'flex') {
                    closeSearchModal();
                } else {
                    openSearchModal();
                }
            }
            if (e.key === 'Escape') {
                closeSearchModal();
            }
        });
    });
</script>
