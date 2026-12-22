@php
    $marketItems = app(\App\Services\SiteDataService::class)->getMarketTickerData();
@endphp
<div class="topbar">
    <div class="ticker-wrap">
        <div class="ticker-move" id="market-ticker-move">
            {{-- Set 1: Real-time Live Market Data Only --}}
            @foreach ($marketItems as $item)
                <span class="ticker-item" data-symbol="{{ $item['symbol'] }}">
                    <span class="ticker-dot" style="background: {{ $item['is_up'] ? '#10b981' : '#ef4444' }}; box-shadow: 0 0 8px {{ $item['is_up'] ? '#10b981' : '#ef4444' }};"></span>
                    <strong style="color: #ffffff; letter-spacing: 0.02em;">{{ $item['name'] }}</strong>
                    <span class="ticker-price" style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 600; color: #f3f4f6;">₹{{ $item['price'] }}</span>
                    <span class="ticker-change" style="color: {{ $item['is_up'] ? '#10b981' : '#ef4444' }}; font-weight: 600; font-size: 12px;">
                        {{ $item['is_up'] ? '▲' : '▼' }} {{ $item['percent'] }}
                    </span>
                </span>
            @endforeach

            {{-- Set 2: Duplicated for seamless infinite CSS marquee --}}
            @foreach ($marketItems as $item)
                <span class="ticker-item" data-symbol="{{ $item['symbol'] }}">
                    <span class="ticker-dot" style="background: {{ $item['is_up'] ? '#10b981' : '#ef4444' }}; box-shadow: 0 0 8px {{ $item['is_up'] ? '#10b981' : '#ef4444' }};"></span>
                    <strong style="color: #ffffff; letter-spacing: 0.02em;">{{ $item['name'] }}</strong>
                    <span class="ticker-price" style="font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-weight: 600; color: #f3f4f6;">₹{{ $item['price'] }}</span>
                    <span class="ticker-change" style="color: {{ $item['is_up'] ? '#10b981' : '#ef4444' }}; font-weight: 600; font-size: 12px;">
                        {{ $item['is_up'] ? '▲' : '▼' }} {{ $item['percent'] }}
                    </span>
                </span>
            @endforeach
        </div>
    </div>
</div>

<script>
    document.addEventListener('DOMContentLoaded', function () {
        function refreshMarketData() {
            fetch('/api/market-ticker')
                .then(function (res) { return res.json(); })
                .then(function (res) {
                    if (!res || !res.success || !Array.isArray(res.data)) return;
                    res.data.forEach(function (item) {
                        var elements = document.querySelectorAll('.ticker-item[data-symbol="' + item.symbol + '"]');
                        elements.forEach(function (el) {
                            var priceEl = el.querySelector('.ticker-price');
                            var changeEl = el.querySelector('.ticker-change');
                            var dotEl = el.querySelector('.ticker-dot');
                            if (priceEl) priceEl.textContent = '₹' + item.price;
                            if (changeEl) {
                                changeEl.textContent = (item.is_up ? '▲ ' : '▼ ') + item.percent;
                                changeEl.style.color = item.is_up ? '#10b981' : '#ef4444';
                            }
                            if (dotEl) {
                                dotEl.style.background = item.is_up ? '#10b981' : '#ef4444';
                                dotEl.style.boxShadow = '0 0 8px ' + (item.is_up ? '#10b981' : '#ef4444');
                            }
                        });
                    });
                })
                .catch(function () {});
        }
        setInterval(refreshMarketData, 45000);
    });
</script>
