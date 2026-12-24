<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Service Expiry Alert - {{ !empty($brandName) ? $brandName : 'Worth Market Research' }}</title>
    <style>
        body { margin: 0; padding: 0; background-color: #07090e; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
        table { border-collapse: collapse; }
        a { color: #f7931a; text-decoration: none; }
        @media only screen and (max-width: 600px) {
            .email-outer-table { padding: 16px 6px !important; }
            .email-card { width: 100% !important; border-radius: 8px !important; }
            .email-content { padding: 22px 12px !important; }
            .email-header { padding: 20px 14px !important; }
            .col-service { width: 52% !important; padding: 10px 8px !important; }
            .col-expiry { width: 25% !important; padding: 10px 4px !important; font-size: 11.5px !important; }
            .col-status { width: 23% !important; padding: 10px 6px !important; }
            .status-pill { padding: 3px 6px !important; font-size: 10px !important; }
            .service-title { font-size: 13px !important; }
            .service-sub { font-size: 11px !important; }
        }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #07090e; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#07090e" class="email-outer-table" style="background-color: #07090e; width: 100%; padding: 32px 12px;">
        <tr>
            <td align="center">
                <!-- Master Container (620px Max Width) -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" class="email-card" style="max-width: 620px; width: 100%; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);">
                    <!-- Brand Header -->
                    <tr>
                        <td align="center" class="email-header" style="background-color: #080d1a; border-top: 4px solid #f7931a; border-bottom: 2px solid #1e293b; padding: 26px 20px; text-align: center;">
                            <table cellpadding="0" cellspacing="0" border="0" align="center">
                                <tr>
                                    <td align="center" style="vertical-align: middle;">
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 20px; font-weight: 800; letter-spacing: 2px; color: #f7931a; text-transform: uppercase; line-height: 1.2;">
                                            {{ !empty($brandName) ? $brandName : 'WORTH MARKET RESEARCH' }}
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; font-weight: 600; letter-spacing: 1.4px; color: #94a3b8; text-transform: uppercase; margin-top: 5px;">
                                            SEBI REGISTERED RESEARCH ANALYST &bull; SUBSCRIPTION DESK
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td class="email-content" style="padding: 30px 24px; background-color: #ffffff;">
                            <!-- Alert Badge -->
                            <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 18px;">
                                <tr>
                                    <td style="background-color: #fff7ed; border: 1px solid #fed7aa; border-radius: 9999px; padding: 5px 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11.5px; font-weight: 700; color: #c2410c; letter-spacing: 0.6px; text-transform: uppercase;">
                                        &#9888;&#65039; ADVISORY SUBSCRIPTION ALERT
                                    </td>
                                </tr>
                            </table>

                            <h1 style="margin: 0 0 14px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 22px; font-weight: 800; color: #0f172a; line-height: 1.3;">
                                Important: Service Expiry Reminder
                            </h1>

                            <p style="margin: 0 0 16px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 15px; color: #334155; line-height: 1.65;">
                                Dear <strong>{{ $clientName }}</strong>,
                            </p>

                            <p style="margin: 0 0 22px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 15px; color: #475569; line-height: 1.65;">
                                This is an automated notification regarding the status of your research and advisory services subscribed with {{ !empty($brandName) ? $brandName : 'Worth Market Research' }}. Below are the details of the service(s) reaching or past their active duration:
                            </p>

                            <!-- Grouped Eligible Services Table -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 20px 0 28px 0; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; background-color: #ffffff; width: 100%;">
                                <thead>
                                    <tr style="background-color: #f8fafc; border-bottom: 2px solid #e2e8f0;">
                                        <th align="left" class="col-service" width="52%" style="width: 52%; padding: 12px 14px; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px;">Service / Plan</th>
                                        <th align="left" class="col-expiry" width="25%" style="width: 25%; padding: 12px 8px; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; white-space: nowrap;">Expiry Date</th>
                                        <th align="right" class="col-status" width="23%" style="width: 23%; padding: 12px 10px; font-size: 12px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; text-align: right; white-space: nowrap;">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @foreach($servicesData as $svc)
                                        <tr style="border-bottom: 1px solid #f1f5f9; background-color: {{ $loop->odd ? '#ffffff' : '#fcfcfd' }};">
                                            <td class="col-service" width="52%" style="width: 52%; padding: 12px 14px; vertical-align: top;">
                                                <strong class="service-title" style="font-size: 13.5px; font-weight: 700; color: #0f172a; display: block; line-height: 1.35; margin-bottom: 3px;">{{ $svc['service_name'] }}</strong>
                                                @if(!empty($svc['category_name']) || !empty($svc['plan_name']))
                                                    <span class="service-sub" style="font-size: 11.5px; color: #64748b; display: block; line-height: 1.4;">
                                                        {{ $svc['category_name'] ?? '' }}{{ (!empty($svc['category_name']) && !empty($svc['plan_name'])) ? ' • ' : '' }}{{ $svc['plan_name'] ?? '' }}
                                                    </span>
                                                @endif
                                            </td>
                                            <td class="col-expiry" width="25%" style="width: 25%; padding: 12px 8px; vertical-align: middle; font-size: 13px; font-weight: 600; color: #334155; white-space: nowrap;">
                                                {{ $svc['end_date'] ?? '—' }}
                                            </td>
                                            <td class="col-status" width="23%" align="right" style="width: 23%; padding: 12px 10px; vertical-align: middle; text-align: right; white-space: nowrap;">
                                                @if(($svc['offset_day'] ?? 0) < 0)
                                                    <span class="status-pill" style="display: inline-block; padding: 4px 8px; border-radius: 9999px; font-size: 11px; font-weight: 700; background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a; white-space: nowrap;">
                                                        Expiring ({{ abs($svc['offset_day']) }}d)
                                                    </span>
                                                @elseif(($svc['offset_day'] ?? 0) === 0)
                                                    <span class="status-pill" style="display: inline-block; padding: 4px 8px; border-radius: 9999px; font-size: 11px; font-weight: 700; background-color: #dbeafe; color: #1e40af; border: 1px solid #bfdbfe; white-space: nowrap;">
                                                        Expires Today
                                                    </span>
                                                @else
                                                    <span class="status-pill" style="display: inline-block; padding: 4px 8px; border-radius: 9999px; font-size: 11px; font-weight: 700; background-color: #fee2e2; color: #991b1b; border: 1px solid #fecaca; white-space: nowrap;">
                                                        Expired (+{{ $svc['offset_day'] }}d)
                                                    </span>
                                                @endif
                                            </td>
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>

                            <!-- Renewal Notice Box -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 24px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 18px 20px;">
                                <tr>
                                    <td>
                                        <strong style="display: block; font-size: 14px; color: #0f172a; margin-bottom: 6px;">
                                            How to Renew Your Subscription:
                                        </strong>
                                        <p style="margin: 0; font-size: 13.5px; color: #475569; line-height: 1.6;">
                                            To continue receiving institutional market research, advisory bulletins, and real-time execution recommendations without disruption, please reach out directly to our subscription desk. Our dedicated relationship team will assist you with seamless plan extension.
                                        </p>
                                    </td>
                                </tr>
                            </table>

                            <!-- CTA Button -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0 20px 0;">
                                <tr>
                                    <td align="center">
                                        <a href="{{ $portalUrl }}" target="_blank" style="display: inline-block; background-color: #f7931a; color: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 14.5px; font-weight: 700; text-decoration: none; padding: 14px 34px; border-radius: 8px; letter-spacing: 0.5px; box-shadow: 0 4px 12px rgba(247, 147, 26, 0.35);">
                                            Log In to Client Portal &rarr;
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <!-- Support Details Contact Box -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top: 26px; border-top: 1px solid #f1f5f9; padding-top: 18px;">
                                <tr>
                                    <td>
                                        <p style="margin: 0 0 6px 0; font-size: 13px; color: #64748b;">
                                            Need help or want to speak with our advisory desk?
                                        </p>
                                        <p style="margin: 0; font-size: 13.5px; color: #0f172a;">
                                            <strong>Phone:</strong> <a href="tel:{{ $supportPhone }}" style="color: #0f172a; font-weight: 600;">{{ $supportPhone }}</a> &nbsp;&bull;&nbsp;
                                            <strong>Email:</strong> <a href="mailto:{{ $supportEmail }}" style="color: #f7931a; font-weight: 600;">{{ $supportEmail }}</a>
                                        </p>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td align="center" style="background-color: #080d1a; padding: 24px; text-align: center; border-top: 1px solid #1e293b;">
                            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11.5px; color: #64748b; line-height: 1.6;">
                                &copy; {{ date('Y') }} {{ !empty($brandName) ? $brandName : 'Worth Market Research' }}. All rights reserved.<br>
                                SEBI Registered Research Analyst &bull; Statutory Regulatory Compliance.<br>
                                Securities investments are subject to market risks. Please read all scheme-related documents carefully.
                            </div>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>