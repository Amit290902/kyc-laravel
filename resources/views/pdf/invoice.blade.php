<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Invoice {{ $invoice->invoice_number }} - Worth Market Research</title>
    <style>
        @page {
            margin: 25px 30px;
            size: a4 portrait;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            color: #1e293b;
        }
        body {
            background: #ffffff;
            font-size: 11px;
            line-height: 1.45;
            padding: 15px;
        }
        .invoice-card {
            max-width: 800px;
            margin: 0 auto;
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            padding: 24px;
            background: #ffffff;
        }
        /* Top Header */
        .header-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 18px;
            padding-bottom: 14px;
            border-bottom: 2px solid #0f172a;
        }
        .header-left {
            width: 55%;
            vertical-align: top;
        }
        .header-right {
            width: 45%;
            vertical-align: top;
            text-align: right;
        }
        .logo-wrap {
            margin-bottom: 6px;
        }
        .logo-img {
            max-height: 52px;
            max-width: 180px;
            object-fit: contain;
        }
        .brand-name {
            font-size: 18px;
            font-weight: 800;
            color: #0f172a;
            letter-spacing: -0.3px;
            margin-top: 2px;
            margin-bottom: 2px;
        }
        .brand-sub {
            font-size: 9.5px;
            color: #64748b;
            font-weight: 600;
            line-height: 1.35;
        }
        .doc-title-badge {
            display: inline-block;
            font-size: 20px;
            font-weight: 900;
            letter-spacing: 1.5px;
            color: #0f172a;
            text-transform: uppercase;
            margin-bottom: 4px;
        }
        .doc-sub {
            font-size: 9px;
            font-weight: 700;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 8px;
        }
        .inv-meta-table {
            margin-left: auto;
            border-collapse: collapse;
            font-size: 10.5px;
        }
        .inv-meta-table td {
            padding: 2px 6px;
        }
        .meta-label {
            font-weight: 600;
            color: #64748b;
            text-align: right;
        }
        .meta-val {
            font-weight: 700;
            color: #0f172a;
            text-align: right;
        }
        .status-pill {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .status-approved {
            background: #dcfce7;
            color: #15803d;
            border: 1px solid #86efac;
        }
        .status-pending {
            background: #fef3c7;
            color: #b45309;
            border: 1px solid #fde68a;
        }
        .status-cancelled {
            background: #fee2e2;
            color: #b91c1c;
            border: 1px solid #fca5a5;
        }

        /* Two Column Addresses */
        .address-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 18px;
        }
        .address-box {
            width: 48%;
            vertical-align: top;
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 10px 14px;
        }
        .address-sep {
            width: 4%;
        }
        .box-title {
            font-size: 9px;
            font-weight: 800;
            color: #475569;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            margin-bottom: 6px;
            padding-bottom: 4px;
            border-bottom: 1px solid #e2e8f0;
        }
        .client-name {
            font-size: 13px;
            font-weight: 800;
            color: #0f172a;
            margin-bottom: 3px;
        }
        .box-text {
            font-size: 10px;
            color: #334155;
            line-height: 1.4;
        }
        .box-text strong {
            color: #0f172a;
        }

        /* Service Line Items */
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 16px;
        }
        .items-table th {
            background: #0f172a;
            color: #ffffff;
            font-size: 9.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.6px;
            padding: 8px 10px;
            text-align: left;
        }
        .items-table th.text-right {
            text-align: right;
        }
        .items-table th.text-center {
            text-align: center;
        }
        .items-table td {
            padding: 10px;
            border-bottom: 1px solid #e2e8f0;
            font-size: 10.5px;
            vertical-align: middle;
        }
        .item-title {
            font-weight: 700;
            color: #0f172a;
            font-size: 11.5px;
            margin-bottom: 2px;
        }
        .item-sub {
            font-size: 9.5px;
            color: #64748b;
        }

        /* Calculations & Totals */
        .totals-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 16px;
        }
        .totals-left {
            width: 55%;
            vertical-align: top;
            padding-right: 14px;
        }
        .totals-right {
            width: 45%;
            vertical-align: top;
        }
        .calc-box {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 8px 12px;
        }
        .calc-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10.5px;
        }
        .calc-table td {
            padding: 4px 0;
        }
        .calc-table tr.total-row td {
            padding-top: 8px;
            border-top: 2px solid #0f172a;
            font-size: 13px;
            font-weight: 800;
            color: #0f172a;
        }
        .words-box {
            background: #f8fafc;
            border: 1px dashed #cbd5e1;
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 9.5px;
            color: #334155;
            margin-bottom: 10px;
        }
        .words-box strong {
            color: #0f172a;
        }

        /* Bank & Payment Info */
        .bank-info-box {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 8px 12px;
            font-size: 9px;
            color: #475569;
            line-height: 1.4;
        }
        .bank-info-box strong {
            color: #0f172a;
        }

        /* Terms & Signatures */
        .footer-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 14px;
            padding-top: 10px;
            border-top: 1px solid #e2e8f0;
        }
        .footer-terms {
            width: 62%;
            vertical-align: top;
            font-size: 8.5px;
            color: #64748b;
            line-height: 1.35;
        }
        .footer-terms h5 {
            font-size: 9px;
            font-weight: 700;
            color: #334155;
            text-transform: uppercase;
            margin-bottom: 3px;
        }
        .footer-sign {
            width: 38%;
            vertical-align: bottom;
            text-align: right;
            padding-left: 14px;
        }
        .sign-company {
            font-size: 10.5px;
            font-weight: 800;
            color: #0f172a;
            margin-bottom: 35px;
        }
        .sign-line {
            display: inline-block;
            border-top: 1px solid #475569;
            width: 160px;
            padding-top: 4px;
            font-size: 9px;
            font-weight: 700;
            color: #334155;
            text-transform: uppercase;
        }

        @media print {
            body { padding: 0; }
            .invoice-card { border: none; padding: 0; }
            .no-print { display: none !important; }
        }
    </style>
</head>
<body>
    @if(!empty($printableMode))
    <div class="no-print" style="position: sticky; top: 0; z-index: 999999; background: #0f172a; color: #ffffff; padding: 12px 20px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 12px rgba(0,0,0,0.18); margin-bottom: 16px; border-radius: 6px;">
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
            <strong style="font-size: 13.5px; color: #38bdf8;">Tax Invoice {{ $invoice->invoice_number }}</strong>
            <span style="margin-left: 14px; font-size: 12px; color: #cbd5e1;">Select <strong>"Save as PDF"</strong> in Destination to download or save your copy.</span>
        </div>
        <div style="display: flex; gap: 8px;">
            <button onclick="window.print()" style="background: #2563eb; color: #ffffff; border: none; padding: 7px 16px; border-radius: 5px; font-weight: 700; font-size: 12.5px; cursor: pointer;">
                Print / Save PDF
            </button>
            <button onclick="window.close()" style="background: #334155; color: #e2e8f0; border: none; padding: 7px 12px; border-radius: 5px; font-size: 12px; cursor: pointer;">
                Close
            </button>
        </div>
    </div>
    <script>
        window.addEventListener('load', function() {
            setTimeout(function() {
                try { window.print(); } catch (e) {}
            }, 450);
        });
    </script>
    @endif

    @php
        $taxRate = (float)($invoice->tax_rate ?? 18.00);
        $taxAmount = (float)($invoice->tax_amount ?? 0.00);
        $halfTaxRate = $taxRate / 2;
        $halfTaxAmount = $taxAmount / 2;

        $stateMapping = [
            'jammuandkashmir' => ['name' => 'Jammu & Kashmir', 'code' => '01'],
            'jammukashmir' => ['name' => 'Jammu & Kashmir', 'code' => '01'],
            'himachalpradesh' => ['name' => 'Himachal Pradesh', 'code' => '02'],
            'punjab' => ['name' => 'Punjab', 'code' => '03'],
            'chandigarh' => ['name' => 'Chandigarh', 'code' => '04'],
            'uttarakhand' => ['name' => 'Uttarakhand', 'code' => '05'],
            'haryana' => ['name' => 'Haryana', 'code' => '06'],
            'delhi' => ['name' => 'Delhi', 'code' => '07'],
            'rajasthan' => ['name' => 'Rajasthan', 'code' => '08'],
            'uttarpradesh' => ['name' => 'Uttar Pradesh', 'code' => '09'],
            'up' => ['name' => 'Uttar Pradesh', 'code' => '09'],
            'bihar' => ['name' => 'Bihar', 'code' => '10'],
            'sikkim' => ['name' => 'Sikkim', 'code' => '11'],
            'arunachalpradesh' => ['name' => 'Arunachal Pradesh', 'code' => '12'],
            'nagaland' => ['name' => 'Nagaland', 'code' => '13'],
            'manipur' => ['name' => 'Manipur', 'code' => '14'],
            'mizoram' => ['name' => 'Mizoram', 'code' => '15'],
            'tripura' => ['name' => 'Tripura', 'code' => '16'],
            'meghalaya' => ['name' => 'Meghalaya', 'code' => '17'],
            'assam' => ['name' => 'Assam', 'code' => '18'],
            'westbengal' => ['name' => 'West Bengal', 'code' => '19'],
            'wb' => ['name' => 'West Bengal', 'code' => '19'],
            'jharkhand' => ['name' => 'Jharkhand', 'code' => '20'],
            'odisha' => ['name' => 'Odisha', 'code' => '21'],
            'orissa' => ['name' => 'Odisha', 'code' => '21'],
            'chhattisgarh' => ['name' => 'Chhattisgarh', 'code' => '22'],
            'madhyapradesh' => ['name' => 'Madhya Pradesh', 'code' => '23'],
            'mp' => ['name' => 'Madhya Pradesh', 'code' => '23'],
            'gujarat' => ['name' => 'Gujarat', 'code' => '24'],
            'damananddiu' => ['name' => 'Daman & Diu', 'code' => '25'],
            'dadraandnagarhaveli' => ['name' => 'Dadra & Nagar Haveli', 'code' => '26'],
            'maharashtra' => ['name' => 'Maharashtra', 'code' => '27'],
            'mh' => ['name' => 'Maharashtra', 'code' => '27'],
            'andhrapradesh' => ['name' => 'Andhra Pradesh', 'code' => '28'],
            'ap' => ['name' => 'Andhra Pradesh', 'code' => '28'],
            'karnataka' => ['name' => 'Karnataka', 'code' => '29'],
            'goa' => ['name' => 'Goa', 'code' => '30'],
            'lakshadweep' => ['name' => 'Lakshadweep', 'code' => '31'],
            'kerala' => ['name' => 'Kerala', 'code' => '32'],
            'tamilnadu' => ['name' => 'Tamil Nadu', 'code' => '33'],
            'tn' => ['name' => 'Tamil Nadu', 'code' => '33'],
            'puducherry' => ['name' => 'Puducherry', 'code' => '34'],
            'andamanandnicobar' => ['name' => 'Andaman & Nicobar', 'code' => '35'],
            'telangana' => ['name' => 'Telangana', 'code' => '36'],
            'ladakh' => ['name' => 'Ladakh', 'code' => '38'],
        ];

        $rawState = trim((string)($kyc?->state ?: 'Madhya Pradesh'));
        $normState = strtolower(preg_replace('/[^a-zA-Z]/', '', $rawState));
        $stateInfo = $stateMapping[$normState] ?? null;
        if (! $stateInfo) {
            foreach ($stateMapping as $key => $val) {
                if (str_contains($normState, $key)) {
                    $stateInfo = $val;
                    break;
                }
            }
        }

        $displayStateName = $stateInfo['name'] ?? ($rawState ?: 'Madhya Pradesh');
        $displayStateCode = $stateInfo['code'] ?? '23';

        // Company registered in Madhya Pradesh (State code 23)
        $isSameState = ($displayStateCode === '23') || in_array($normState, ['madhyapradesh', 'mp']);
    @endphp

    <div class="invoice-card">
        <!-- 1. Header with Logo & Brand Name -->
        <table class="header-table">
            <tr>
                <td class="header-left">
                    <div class="logo-wrap">
                        @if(!empty($logoBase64))
                            <img src="{{ $logoBase64 }}" alt="{{ $company['name'] ?? 'Worth Market Research' }}" class="logo-img">
                        @endif
                    </div>
                    <div class="brand-name">{{ $company['name'] ?? 'Worth Market Research' }}</div>
                    <div class="brand-sub">
                        SEBI Registered Research Analyst • Reg No: {{ $company['sebi_reg_no'] }}<br>
                        @if(!empty($company['gstin']) && !empty($company['pan']))
                            GSTIN: {{ $company['gstin'] }} | PAN: {{ $company['pan'] }}<br>
                        @elseif(!empty($company['gstin']))
                            GSTIN: {{ $company['gstin'] }}<br>
                        @elseif(!empty($company['pan']))
                            PAN: {{ $company['pan'] }}<br>
                        @endif
                        @if(!empty($company['address'])){{ $company['address'] }}<br>@endif
                        @if(!empty($company['email']) && !empty($company['phone']))
                            Email: {{ $company['email'] }} | Phone: {{ $company['phone'] }}
                        @elseif(!empty($company['email']))
                            Email: {{ $company['email'] }}
                        @elseif(!empty($company['phone']))
                            Phone: {{ $company['phone'] }}
                        @endif
                    </div>
                </td>
                <td class="header-right">
                    <div class="doc-title-badge">TAX INVOICE</div>
                    <div class="doc-sub">Original For Recipient</div>
                    <table class="inv-meta-table">
                        <tr>
                            <td class="meta-label">Invoice No:</td>
                            <td class="meta-val">{{ $invoice->invoice_number }}</td>
                        </tr>
                        <tr>
                            <td class="meta-label">Invoice Date:</td>
                            <td class="meta-val">{{ $invoice->created_at ? $invoice->created_at->format('d M Y') : date('d M Y') }}</td>
                        </tr>
                        <tr>
                            <td class="meta-label">Service Period:</td>
                            <td class="meta-val">
                                {{ $invoice->start_date ? $invoice->start_date->format('d/m/Y') : '-' }} to
                                {{ $invoice->end_date ? $invoice->end_date->format('d/m/Y') : 'Ongoing' }}
                            </td>
                        </tr>
                        <tr>
                            <td class="meta-label">Place of Supply:</td>
                            <td class="meta-val">{{ $displayStateName }} ({{ $displayStateCode }})</td>
                        </tr>
                        <tr>
                            <td class="meta-label">Status:</td>
                            <td class="meta-val">
                                @if($invoice->status === 'approved')
                                    <span class="status-pill status-approved">Approved</span>
                                @elseif($invoice->status === 'cancelled')
                                    <span class="status-pill status-cancelled">Cancelled</span>
                                @else
                                    <span class="status-pill status-pending">Pending Approval</span>
                                @endif
                            </td>
                        </tr>
                    </table>
                </td>
            </tr>
        </table>

        <!-- 2. Address Details: Billed To / Client -->
        <table class="address-table">
            <tr>
                <td class="address-box">
                    <div class="box-title">Billed To (Client Details)</div>
                    <div class="client-name">{{ $user?->name ?: 'Valued Client' }}</div>
                    <div class="box-text">
                        <strong>Client ID:</strong> CLI-{{ str_pad((string)($user?->id ?? 0), 5, '0', STR_PAD_LEFT) }}<br>
                        <strong>Email:</strong> {{ $user?->email ?: '-' }}<br>
                        <strong>Phone:</strong> {{ $user?->phone ?: '-' }}<br>
                        @if($kyc && $kyc->pan_number)
                            <strong>PAN:</strong> {{ strtoupper($kyc->pan_number) }}<br>
                        @endif
                        @if($kyc && ($kyc->address_line_1 || $kyc->city || $kyc->state))
                            <strong>Address:</strong> {{ trim(($kyc->address_line_1 ? $kyc->address_line_1 . ', ' : '') . ($kyc->city ? $kyc->city . ', ' : '') . ($kyc->state ?: '') . ($kyc->pincode ? ' - ' . $kyc->pincode : '')) }}
                        @endif
                    </div>
                </td>
                <td class="address-sep"></td>
                <td class="address-box">
                    <div class="box-title">Issuer Details (Supplier)</div>
                    <div class="client-name">{{ $company['name'] ?? 'Worth Market Research' }}</div>
                    <div class="box-text">
                        <strong>Category:</strong> {{ $company['category'] ?? 'Financial Market Research & Advisory Services' }}<br>
                        <strong>SAC Code:</strong> {{ $company['sac_code'] ?? '998311' }}@if(!empty($company['sac_description'])) ({{ $company['sac_description'] }})@endif<br>
                        <strong>SEBI RA Reg:</strong> {{ $company['sebi_reg_no'] }}<br>
                        @if(!empty($company['gstin']))<strong>GSTIN:</strong> {{ $company['gstin'] }}<br>@endif
                        @if(!empty($company['pan']))<strong>PAN:</strong> {{ $company['pan'] }}<br>@endif
                        @if(!empty($company['email']))<strong>Support Desk:</strong> {{ $company['email'] }}@endif
                    </div>
                </td>
            </tr>
        </table>

        <!-- 3. Line Items Table -->
        <table class="items-table">
            <thead>
                <tr>
                    <th style="width: 5%;" class="text-center">#</th>
                    <th style="width: 48%;">Service Particulars</th>
                    <th style="width: 14%;" class="text-center">SAC Code</th>
                    <th style="width: 15%;" class="text-center">Plan Duration</th>
                    <th style="width: 18%;" class="text-right">Amount (₹)</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td class="text-center">1</td>
                    <td>
                        <div class="item-title">{{ $invoice->service_name }}</div>
                        <div class="item-sub">
                            Plan: {{ $invoice->plan_name ?: 'Standard Package' }}
                            @if($invoice->category_name)
                                &bull; {{ $invoice->category_name }}
                            @endif
                            <br>
                            Validity: {{ $invoice->start_date ? $invoice->start_date->format('d M Y') : 'Start' }} to {{ $invoice->end_date ? $invoice->end_date->format('d M Y') : 'Ongoing' }}
                        </div>
                    </td>
                    <td class="text-center">{{ $company['sac_code'] ?? '998311' }}</td>
                    <td class="text-center">{{ $invoice->duration ?: ($invoice->plan_name ?: 'Standard') }}</td>
                    <td class="text-right" style="font-weight: 700;">₹{{ number_format((float)$invoice->subtotal, 2) }}</td>
                </tr>
            </tbody>
        </table>

        <!-- 4. Calculations Summary -->
        <table class="totals-table">
            <tr>
                <td class="totals-left">
                    <div class="words-box">
                        <strong>Amount in Words:</strong><br>
                        Indian Rupees {{ number_format((float)$invoice->total_amount, 2) }} Only.
                    </div>
                    <div class="bank-info-box">
                        <strong>Official Compliance Notice:</strong><br>
                        {!! nl2br(e($company['compliance_notice'] ?? '')) !!}
                    </div>
                </td>
                <td class="totals-right">
                    <div class="calc-box">
                        <table class="calc-table">
                            <tr>
                                <td style="color: #64748b;">Taxable Value (Subtotal):</td>
                                <td class="text-right" style="font-weight: 600;">₹{{ number_format((float)$invoice->subtotal, 2) }}</td>
                            </tr>
                            @if($taxRate <= 0)
                                <tr>
                                    <td style="color: #64748b;">GST (0.0% / Without GST):</td>
                                    <td class="text-right">₹0.00</td>
                                </tr>
                            @elseif($isSameState)
                                <tr>
                                    <td style="color: #64748b;">CGST ({{ number_format($halfTaxRate, 1) }}%):</td>
                                    <td class="text-right">₹{{ number_format($halfTaxAmount, 2) }}</td>
                                </tr>
                                <tr>
                                    <td style="color: #64748b;">SGST ({{ number_format($halfTaxRate, 1) }}%):</td>
                                    <td class="text-right">₹{{ number_format($halfTaxAmount, 2) }}</td>
                                </tr>
                            @else
                                <tr>
                                    <td style="color: #64748b;">IGST ({{ number_format($taxRate, 1) }}%):</td>
                                    <td class="text-right">₹{{ number_format($taxAmount, 2) }}</td>
                                </tr>
                            @endif
                            <tr class="total-row">
                                <td>Total Invoice Amount:</td>
                                <td class="text-right">₹{{ number_format((float)$invoice->total_amount, 2) }}</td>
                            </tr>
                        </table>
                    </div>
                </td>
            </tr>
        </table>

        <!-- 5. Terms & Signatory Footer -->
        <table class="footer-table">
            <tr>
                <td class="footer-terms">
                    <h5>Terms &amp; Conditions:</h5>
                    {!! nl2br(e($company['terms'] ?? '')) !!}
                </td>
                <td class="footer-sign">
                    <div class="sign-company">For {{ $company['name'] ?? 'Worth Market Research' }}</div>
                    @if(!empty($signatureBase64))
                        <div style="margin: 6px 0;">
                            <img src="{{ $signatureBase64 }}" alt="Authorized Signature" style="max-height: 48px; max-width: 160px; object-fit: contain;">
                        </div>
                    @endif
                    <div class="sign-line">{{ $company['signatory_label'] ?? 'Authorized Signatory' }}</div>
                </td>
            </tr>
        </table>
    </div>
</body>
</html>
