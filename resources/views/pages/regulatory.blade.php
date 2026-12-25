@php
    $rawSections = $regulatorySections ?? app(\App\Services\SiteDataService::class)->getRegulatorySections();
    
    // Normalize requested slug
    $currentPath = request()->path();
    $currentSlug = trim($currentPath, '/');
    if (str_starts_with($currentSlug, 'legal/')) {
        $currentSlug = substr($currentSlug, 6);
    }
    if (!empty($activeSlug)) {
        $currentSlug = $activeSlug;
    } elseif ($currentSlug === 'regulatory' || empty($currentSlug)) {
        $currentSlug = request()->query('section', 'disclaimer');
    }
    if ($currentSlug === 'return-policy') {
        $currentSlug = 'refund-policy';
    }
    if ($currentSlug === 'terms' || $currentSlug === 'terms-conditions' || $currentSlug === 'terms-of-service') {
        $currentSlug = 'terms-and-conditions';
    }
    
    if (empty($activeSection) || ($activeSection['id'] ?? '') !== $currentSlug) {
        $activeSection = collect($rawSections)->firstWhere('id', $currentSlug) ?? $activeSection ?? ($rawSections[0] ?? null);
    }
    $pageTitle = ($activeSection['title'] ?? 'Legal Policy') . ' | Worth Market Research';
@endphp

<x-layouts.app
    :title="$pageTitle"
    :description="'Official ' . ($activeSection['title'] ?? 'Policy') . ' and regulatory disclosures governing Worth Market Research clients.'"
>
    <x-page-hero
        eyebrow="STATUTORY &amp; REGULATORY COMPLIANCE"
        :title="$activeSection['title'] ?? 'Legal & Regulatory Information'"
        desc="Official compliance policies, statutory disclosures, and regulatory frameworks authorized under applicable regulations."
    />

    <style>
        .single-policy-container {
            margin-top: 10px;
        }
        .single-policy-card {
            padding: clamp(28px, 4vw, 48px);
            border-radius: 16px;
            background: #131722;
            border: 1px solid #2a2e39;
            box-shadow: 0 16px 40px rgba(0, 0, 0, 0.35);
        }
        .single-policy-card h2 {
            color: #ffffff;
            font-size: clamp(24px, 3vw, 32px);
            font-weight: 700;
            margin: 8px 0 24px 0;
            letter-spacing: -0.02em;
        }
        .single-policy-badge {
            display: inline-block;
            padding: 5px 12px;
            font-size: 11.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.05em;
            color: var(--gold, #c8a050);
            background: rgba(200, 160, 80, 0.12);
            border-radius: 6px;
            border: 1px solid rgba(200, 160, 80, 0.25);
        }
        .policy-content-body {
            font-size: 15.5px;
            line-height: 1.85;
            color: #cbd5e1;
        }
        .policy-content-body p {
            margin-bottom: 18px;
        }
        .policy-content-body p:last-child {
            margin-bottom: 0;
        }
        .policy-content-body ul, .policy-content-body ol {
            margin: 16px 0;
            padding-left: 24px;
        }
        .policy-content-body li {
            margin-bottom: 10px;
        }
        /* Table styling for copied and custom legal tables */
        .policy-content-body figure.table {
            margin: 24px 0;
            overflow-x: auto;
            max-width: 100%;
        }
        .policy-content-body table {
            width: 100% !important;
            border-collapse: collapse !important;
            margin: 20px 0 !important;
            font-size: 14px;
            color: #cbd5e1;
            background: rgba(19, 23, 34, 0.6);
            border: 1px solid #2a2e39 !important;
            border-radius: 8px;
            overflow: hidden;
        }
        .policy-content-body table th,
        .policy-content-body table td {
            padding: 12px 16px !important;
            border: 1px solid #2a2e39 !important;
            text-align: left;
            vertical-align: middle;
            line-height: 1.5;
        }
        .policy-content-body table th {
            background: #1e222d !important;
            color: #ffffff !important;
            font-weight: 600;
            font-size: 13.5px;
            letter-spacing: 0.02em;
            text-transform: uppercase;
            border-bottom: 2px solid #363c4e !important;
        }
        .policy-content-body table tr:nth-child(even) td {
            background: rgba(255, 255, 255, 0.02);
        }
        .policy-content-body table tr:hover td {
            background: rgba(200, 160, 80, 0.06);
        }
        .policy-content-body img {
            max-width: 100%;
            height: auto;
            border-radius: 8px;
            margin: 16px 0;
            display: inline-block;
        }
        .policy-content-body figure.image {
            margin: 20px 0;
            display: block;
        }
        .policy-content-body figure.image-style-side {
            float: right;
            margin-left: 24px;
        }
        .policy-content-body figure.image-style-align-left {
            float: left;
            margin-right: 24px;
        }
        .policy-content-body figure.image-style-align-center {
            text-align: center;
            margin-left: auto;
            margin-right: auto;
        }
    </style>

    <section class="section" style="padding: 40px 0 80px 0;">
        <div class="wrap" style="max-width: 980px; margin: 0 auto; padding: 0 20px;">

            <div class="single-policy-container">
                <article class="single-policy-card">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); flex-wrap: wrap; gap: 10px;">
                        <span class="single-policy-badge">
                            Official Statutory Policy
                        </span>
                        <span style="font-size: 12.5px; color: #64748b;">
                            Last Verified: {{ date('F Y') }}
                        </span>
                    </div>

                    <h2>{{ $activeSection['title'] ?? 'Policy Document' }}</h2>

                    <div class="policy-content-body">
                        @if (!empty($activeSection['content']))
                            {!! $activeSection['content'] !!}
                        @elseif (!empty($activeSection['paragraphs']) && is_array($activeSection['paragraphs']))
                            @foreach ($activeSection['paragraphs'] as $p)
                                <p>{{ $p }}</p>
                            @endforeach
                        @endif
                    </div>

                    <div style="margin-top: 40px; padding-top: 24px; border-top: 1px solid rgba(255, 255, 255, 0.08); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px;">
                        <span style="font-size: 13px; color: #64748b;">
                            Questions or concerns regarding this policy? Reach our compliance desk.
                        </span>
                        <a href="{{ route('contact') }}" class="tv-btn tv-btn-outline" style="font-size: 13px; padding: 8px 18px; border-radius: 8px;">
                            Contact Compliance
                        </a>
                    </div>
                </article>
            </div>

        </div>
    </section>

    <x-faq />
</x-layouts.app>
