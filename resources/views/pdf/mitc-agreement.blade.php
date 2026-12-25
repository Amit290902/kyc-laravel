@php
    if (empty($logoBase64)) {
        $logoBase64 = app(\App\Services\MitcAgreementPdfService::class)->resolveLogoBase64();
    }
    if (empty($sigBase64) && !empty($profile)) {
        $sigBase64 = app(\App\Services\MitcAgreementPdfService::class)->resolveSignatureBase64($profile);
    }
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=3.0, user-scalable=yes">
    <title>MITC Compliance Agreement - {{ $profile->full_name ?? 'Client' }}</title>
    <style>
        @page {
            size: A4 portrait;
            margin: 12mm 22mm 10mm 22mm;
        }

        * {
            box-sizing: border-box;
        }

        body {
            font-family: 'Helvetica Neue', Helvetica, Arial, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            color: #1e293b;
            font-size: 10px;
            line-height: 1.45;
            margin: 0;
            padding: 0;
            background: #ffffff;
            -webkit-font-smoothing: antialiased;
        }

        @if(empty($isPdf))
        /* ── SCREEN / BROWSER VIEW (A4 PDF READER CANVAS) ── */
        @media screen {
            html {
                background-color: #1e293b;
                min-height: 100%;
                height: auto;
                overflow-y: auto;
                overflow-x: hidden;
                touch-action: pan-y;
                -webkit-overflow-scrolling: touch;
            }

            body {
                background-color: #1e293b;
                background-image:
                    radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
                    linear-gradient(to bottom, #0f172a 0%, #1e293b 100%);
                background-size: 20px 20px, 100% 100%;
                background-attachment: scroll;
                min-height: 100vh;
                height: auto;
                margin: 0;
                padding: 24px 16px 100px;
                display: block;
                overflow-y: auto;
                overflow-x: hidden;
                touch-action: pan-y;
                -webkit-overflow-scrolling: touch;
            }

            .pdf-page-wrapper {
                width: 100%;
                display: flex;
                justify-content: center;
                align-items: flex-start;
            }

            .pdf-page-sheet {
                background: #ffffff;
                width: 100%;
                max-width: 780px;
                min-height: 1100px;
                height: auto;
                margin: 0 auto;
                padding: 40px 48px;
                border-radius: 8px;
                box-shadow:
                    0 25px 50px -12px rgba(0, 0, 0, 0.55),
                    0 0 0 1px rgba(255, 255, 255, 0.08),
                    0 2px 4px rgba(0, 0, 0, 0.15);
                position: relative;
                overflow: visible;
            }

            @media (max-width: 640px) {
                body {
                    padding: 10px 6px 60px;
                    background-attachment: scroll;
                }

                .pdf-page-sheet {
                    padding: 22px 18px;
                    border-radius: 6px;
                    min-height: auto;
                }
            }

            .doc-main-heading {
                background: linear-gradient(135deg, #312e81 0%, #4f46e5 55%, #6366f1 100%);
                -webkit-background-clip: text;
                -webkit-text-fill-color: transparent;
                background-clip: text;
            }
        }
        @else
        /* ── PURE PDF COMPILATION STYLES (FOR CLEAN DOWNLOAD) ── */
        html, body {
            background: #ffffff;
            width: 100%;
        }
        .pdf-page-wrapper, .pdf-page-sheet {
            width: 100%;
            margin: 0;
            padding: 0;
            background: #ffffff;
            box-shadow: none;
            border: none;
        }
        @endif

        /* ── PRINT & DOMPDF COMPATIBILITY ── */
        @media print {
            .no-print {
                display: none !important;
            }
        }

        .header-table {
            width: 100%;
            border-collapse: collapse;
            border-bottom: 2px solid #4f46e5;
            padding-bottom: 8px;
            margin-bottom: 11px;
        }
        .header-logo-td {
            text-align: center;
            padding-bottom: 4px;
        }
        .brand-title {
            font-size: 18px;
            font-weight: 800;
            color: #0b132b;
            text-transform: uppercase;
            letter-spacing: 1.2px;
            margin: 2px 0;
        }
        .brand-subtitle {
            font-size: 8.5px;
            font-weight: 700;
            color: #0b132b;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            margin: 0;
        }
        .doc-title-box {
            text-align: center;
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-left: 4px solid #4f46e5;
            padding: 6px 12px;
            margin-bottom: 10px;
        }
        .doc-main-heading {
            font-size: 12px;
            font-weight: 800;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin: 0;
        }
        .doc-meta {
            font-size: 8.5px;
            color: #64748b;
            margin-top: 2px;
        }
        .section-heading {
            font-size: 9.5px;
            font-weight: 800;
            color: #0b132b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            background-color: #f1f5f9;
            padding: 3px 8px;
            border-left: 3px solid #4f46e5;
            margin: 7px 0 4px 0;
        }
        .particulars-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 6px;
        }
        .particulars-table td {
            padding: 2.5px 5px;
            font-size: 9.5px;
            vertical-align: top;
            border-bottom: 1px dashed #e2e8f0;
        }
        .field-label {
            width: 28%;
            color: #475569;
            font-weight: 600;
        }
        .field-colon {
            width: 2%;
            color: #94a3b8;
            text-align: center;
        }
        .field-value {
            width: 70%;
            color: #0f172a;
            font-weight: 700; /* BOLD dynamic variables */
        }
        .field-value-mono {
            font-family: monospace;
            font-size: 10px;
            color: #0b132b;
            font-weight: 700; /* BOLD */
        }
        .clause-p {
            font-size: 9.2px;
            color: #334155;
            line-height: 1.4;
            margin: 0 0 4px 0;
            text-align: justify;
        }
        .highlight-bold {
            font-weight: 700;
            color: #0f172a;
        }
        .bottom-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
            page-break-inside: avoid;
        }
        .bottom-left-td {
            width: 55%;
            vertical-align: top;
            padding-right: 15px;
        }
        .bottom-right-td {
            width: 45%;
            vertical-align: top;
            text-align: right;
            padding-left: 15px;
        }
        .sig-box {
            border: 1px solid #cbd5e1;
            background-color: #ffffff;
            padding: 4px;
            border-radius: 4px;
            min-height: 44px;
            max-height: 50px;
            max-width: 175px;
            margin: 3px 0 4px 0;
            text-align: center;
        }
        .sig-img {
            max-height: 44px;
            max-width: 165px;
            display: block;
            margin: 0 auto;
        }
        .date-text {
            font-size: 10px;
            font-weight: 700;
            color: #0f172a;
            margin-top: 3px;
        }
        .compliance-badge {
            display: inline-block;
            background-color: #ecfdf5;
            border: 1px solid #10b981;
            color: #059669;
            font-size: 9px;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 4px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
        }
        .footer-note {
            margin-top: 8px;
            padding-top: 6px;
            border-top: 1px solid #e2e8f0;
            font-size: 8px;
            color: #94a3b8;
            text-align: center;
            page-break-inside: avoid;
        }
    </style>
</head>
<body>


    <!-- Centered A4 PDF Document Sheet -->
    <div class="pdf-page-wrapper">
        <div class="pdf-page-sheet">

            <!-- Top Header: Logo & Brand Name -->
            <table class="header-table">
        <tr>
            <td class="header-logo-td" style="text-align: center;">
                @if (!empty($logoBase64))
                    <div style="margin-bottom: 6px; text-align: center;">
                        <img src="{{ $logoBase64 }}" alt="{{ $brandName ?? 'Worth Market Research' }}" style="max-height: 56px; max-width: 220px; display: inline-block; object-fit: contain;" />
                    </div>
                @endif
                <div class="brand-title">{{ $brandName ?? 'Worth Market Research' }}</div>
                <div class="brand-subtitle">SEBI Registered Research Analyst • Statutory Compliance Agreement</div>
            </td>
        </tr>
    </table>

    <!-- Document Title Box -->
    <div class="doc-title-box">
        <h1 class="doc-main-heading">Most Important Terms and Conditions (MITC) Agreement</h1>
        <div class="doc-meta">
            Executed under Securities and Exchange Board of India (Research Analysts) Regulations, 2014 • Reference ID: <strong style="font-family: monospace; color: #0b132b;">WM-MITC-{{ str_pad((string)$profile->id, 6, '0', STR_PAD_LEFT) }}</strong>
        </div>
    </div>

    <!-- Section 1: Client Statutory Particulars (Dynamic variables in BOLD) -->
    <div class="section-heading">1. Client Statutory Particulars</div>
    <table class="particulars-table">
        <tr>
            <td class="field-label">Full Legal Name</td>
            <td class="field-colon">:</td>
            <td class="field-value">{{ $profile->full_name ?? ($profile->user?->name ?? 'Valued Client') }}</td>
        </tr>
        <tr>
            <td class="field-label">Father's / Spouse Name</td>
            <td class="field-colon">:</td>
            <td class="field-value">{{ $profile->father_name ?: '—' }}</td>
        </tr>
        <tr>
            <td class="field-label">Date of Birth</td>
            <td class="field-colon">:</td>
            <td class="field-value">
                @if ($profile->date_of_birth)
                    {{ $profile->date_of_birth->format('d/m/Y') }}
                @else
                    —
                @endif
            </td>
        </tr>
        <tr>
            <td class="field-label">PAN Card Number</td>
            <td class="field-colon">:</td>
            <td class="field-value-mono">{{ $profile->pan_number ?: '—' }}</td>
        </tr>
        <tr>
            <td class="field-label">Registered Mobile</td>
            <td class="field-colon">:</td>
            <td class="field-value">{{ $profile->mobile ?: ($profile->user?->phone ?: '—') }}</td>
        </tr>
        <tr>
            <td class="field-label">Registered Email</td>
            <td class="field-colon">:</td>
            <td class="field-value">{{ $profile->email ?: ($profile->user?->email ?: '—') }}</td>
        </tr>
        <tr>
            <td class="field-label">Residential Address</td>
            <td class="field-colon">:</td>
            <td class="field-value">{{ $profile->address ?: '—' }}</td>
        </tr>
    </table>

    <!-- Section 2: Statutory Advisory Mandate -->
    <div class="section-heading">2. Statutory Nature of Research Advisory Services</div>
    <p class="clause-p">
        <strong>{{ $brandName ?? 'Worth Market Research' }}</strong> provides independent equity and derivatives market research recommendations in strict compliance with the SEBI (Research Analysts) Regulations, 2014. The advisory services provided are non-discretionary in nature. <strong>{{ $brandName ?? 'Worth Market Research' }}</strong> does <span class="highlight-bold">NOT</span> offer any portfolio management services (PMS), fund management, profit-sharing models, or guaranteed returns schemes under any circumstances.
    </p>

    <!-- Section 3: Non-Discretionary Execution Policy -->
    <div class="section-heading">3. Non-Discretionary Execution Policy</div>
    <p class="clause-p">
        All investment decisions and trade executions are strictly at the sole discretion and independent judgement of the client: <span class="highlight-bold">{{ $profile->full_name ?? 'the Client' }}</span>. <strong>{{ $brandName ?? 'Worth Market Research' }}</strong> and its representatives do not ask for, manage, or operate client trading accounts, demat accounts, login credentials, or banking funds.
    </p>

    <!-- Section 4: Risk Disclosure & Market Volatility -->
    <div class="section-heading">4. Risk Disclosure &amp; Market Volatility</div>
    <p class="clause-p">
        Securities trading and derivative contracts involve substantial financial market risk, including the risk of capital erosion. Historical recommendation accuracy or past performance is not a guarantee of future profitability. The client confirms having evaluated their personal financial risk tolerance prior to executing any trade.
    </p>

    <!-- Section 5: Grievance Redressal Mechanism -->
    <div class="section-heading">5. Grievance Redressal Mechanism</div>
    <p class="clause-p">
        In case of any grievance or query, the client may write directly to our designated compliance desk or escalate matters through the SEBI SCORES portal at <span class="highlight-bold">scores.gov.in</span> or SEBI SMART ODR platform at <span class="highlight-bold">smartodr.in</span>.
    </p>

    <!-- Section 6: Client Statutory Consent -->
    <div class="section-heading">6. Client Declaration &amp; Statutory Consent</div>
    <p class="clause-p">
        I, <span class="highlight-bold">{{ $profile->full_name }}</span> (PAN: <span class="highlight-bold" style="font-family: monospace;">{{ $profile->pan_number }}</span>), confirm having read, understood, and agreed to all terms, conditions, and regulatory risk disclosures set forth in this MITC Agreement.
    </p>

    <!-- Bottom Layout: Left Side = Signature & Record Creation Date -->
    <table class="bottom-table">
        <tr>
            <!-- Left Side: Signature & Record Date -->
            <td class="bottom-left-td">
                <div style="font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">
                    Client Specimen Signature:
                </div>
                
                <div class="sig-box">
                    @if (!empty($sigBase64))
                        <img src="{{ $sigBase64 }}" alt="Client Specimen Signature" class="sig-img" />
                    @else
                        <div style="padding-top: 14px; font-style: italic; color: #475569; font-weight: 700; font-size: 11px;">
                            [Digitally Signed by {{ $profile->full_name }}]
                        </div>
                    @endif
                </div>

                <!-- Date just below signature on left -->
                <div class="date-text">
                    Date: <span style="font-weight: 700;">{{ $profile->created_at ? $profile->created_at->format('d/m/Y') : date('d/m/Y') }}</span>
                </div>
            </td>

            <!-- Right Side: Reference -->
            <td class="bottom-right-td">
                <div style="font-size: 9.5px; color: #64748b; margin-top: 4px;">
                    Agreement Ref: <strong style="font-family: monospace; color: #0b132b;">WM-MITC-{{ str_pad((string)$profile->id, 6, '0', STR_PAD_LEFT) }}</strong>
                </div>
                <div style="font-size: 9px; color: #94a3b8; margin-top: 2px;">
                    Digitally Executed via Worth Market Research Compliance Portal
                </div>
            </td>
        </tr>
    </table>

    <!-- Footer Note -->
    <div class="footer-note">
        This is an official statutory record generated by {{ $brandName ?? 'Worth Market Research' }}. For compliance inquiries, contact compliance desk.
    </div>

        </div> <!-- /.pdf-page-sheet -->
    </div> <!-- /.pdf-page-wrapper -->

</body>
</html>
