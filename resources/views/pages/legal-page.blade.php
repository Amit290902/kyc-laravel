<x-layouts.app
    :title="$legalPage->title . ' | Worth Market Research'"
    :description="'Statutory ' . $legalPage->title . ' and compliance policies governing research interactions at Worth Market Research.'"
>
    @push('styles')
    <style>
        .legal-content {
            overflow-x: auto;
        }
        .legal-content table {
            width: 100% !important;
            max-width: 100% !important;
            border-collapse: collapse !important;
            margin: 24px 0 !important;
            font-size: 13.5px !important;
            line-height: 1.5 !important;
            background: #ffffff !important;
        }
        .legal-content table, 
        .legal-content th, 
        .legal-content td {
            border: 1px solid #cbd5e1 !important;
        }
        .legal-content th {
            background-color: #f1f5f9 !important;
            color: #0f172a !important;
            font-weight: 700 !important;
            padding: 10px 14px !important;
            text-align: left !important;
            font-size: 13px !important;
        }
        .legal-content td {
            padding: 9px 12px !important;
            color: #334155 !important;
            vertical-align: middle !important;
        }
        .legal-content tr:nth-child(even) td {
            background-color: #f8fafc !important;
        }
        .legal-content tr:hover td {
            background-color: #f1f5f9 !important;
        }
        .legal-content img {
            max-width: 100%;
            height: auto;
        }
    </style>
    @endpush

    <x-page-hero
        eyebrow="STATUTORY DISCLOSURES & POLICIES"
        :title="$legalPage->title"
        :desc="'Version ' . ($legalPage->version ?? '1.0') . ($legalPage->effective_date ? ' • Effective Date: ' . $legalPage->effective_date->format('d M Y') : '')"
    />

    <section class="section" style="padding: 60px 0 80px 0;">
        <div class="wrap" style="max-width: 900px; margin: 0 auto; padding: 0 20px;">
            <div class="legal-card" style="background: var(--bg-card, #ffffff); border: 1px solid var(--border-color, #e2e8f0); border-radius: 12px; padding: 40px; box-shadow: 0 4px 20px rgba(0,0,0,0.04);">
                <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px;">
                    <div>
                        <span style="display: inline-block; padding: 4px 10px; background: rgba(16, 185, 129, 0.1); color: #059669; font-weight: 600; font-size: 12px; border-radius: 6px; text-transform: uppercase;">
                            {{ $legalPage->page_type ?? 'Statutory' }}
                        </span>
                    </div>
                    <div style="font-size: 13px; color: #64748b;">
                        Last updated: {{ $legalPage->updated_at?->format('d M Y') }}
                    </div>
                </div>

                <div class="legal-content prose" style="line-height: 1.8; font-size: 15px; color: #334155;">
                    {!! $legalPage->content !!}
                </div>
            </div>
        </div>
    </section>
</x-layouts.app>
