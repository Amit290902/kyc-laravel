<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Action Required: KYC Verification Update - {{ $brandName ?? 'Worth Market Research' }}</title>
    <style>
        body { margin: 0; padding: 0; background-color: #07090e; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased; }
        table { border-collapse: collapse; }
        a { color: #f7931a; text-decoration: none; }
    </style>
</head>
<body style="margin: 0; padding: 0; background-color: #07090e; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; -webkit-font-smoothing: antialiased;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#07090e" style="background-color: #07090e; width: 100%; table-layout: fixed; padding: 40px 16px;">
        <tr>
            <td align="center">
                <!-- Master Card Container (600px Max Width) -->
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b; box-shadow: 0 12px 36px rgba(0, 0, 0, 0.45);">
                    <!-- Brand Header -->
                    <tr>
                        <td align="center" style="background-color: #080d1a; border-top: 4px solid #f7931a; border-bottom: 2px solid #1e293b; padding: 28px 24px; text-align: center;">
                            <table cellpadding="0" cellspacing="0" border="0" align="center">
                                <tr>
                                    <td align="center" style="vertical-align: middle;">
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 20px; font-weight: 800; letter-spacing: 2px; color: #f7931a; text-transform: uppercase; line-height: 1.2;">
                                            {{ $brandName ?? 'WORTH MARKET RESEARCH' }}
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 10.5px; font-weight: 600; letter-spacing: 1.4px; color: #94a3b8; text-transform: uppercase; margin-top: 5px;">
                                            SEBI REGISTERED RESEARCH ANALYST &bull; STATUTORY COMPLIANCE
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body Content -->
                    <tr>
                        <td style="padding: 36px 32px; background-color: #ffffff;">
                            <!-- Category Badge -->
                            <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 18px;">
                                <tr>
                                    <td style="background-color: #fef2f2; border: 1px solid #fecaca; border-radius: 9999px; padding: 5px 14px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11.5px; font-weight: 700; color: #dc2626; letter-spacing: 0.6px; text-transform: uppercase;">
                                        &#9888; ACTION REQUIRED: KYC REVIEW
                                    </td>
                                </tr>
                            </table>

                            <h1 style="margin: 0 0 14px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 22px; font-weight: 800; color: #0f172a; line-height: 1.3;">
                                KYC Verification Requires Updates
                            </h1>

                            <p style="margin: 0 0 16px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 15px; color: #334155; line-height: 1.65;">
                                Dear {{ $clientName ?? 'Valued Client' }},
                            </p>

                            <p style="margin: 0 0 20px 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 15px; color: #475569; line-height: 1.65;">
                                Our statutory compliance desk has reviewed your Know Your Customer (KYC) documentation for account <strong>{{ $email }}</strong>. Unfortunately, we were unable to approve your application due to the compliance remarks noted below:
                            </p>

                            <!-- Rejection Reason Card -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 22px 0 26px 0; background-color: #fff1f2; border: 1px solid #fecdd3; border-left: 5px solid #e11d48; border-radius: 8px;">
                                <tr>
                                    <td style="padding: 18px 20px;">
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px; font-weight: 800; color: #9f1239; letter-spacing: 0.8px; text-transform: uppercase; margin-bottom: 8px;">
                                            Remark from Compliance Officer:
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 15px; font-weight: 600; line-height: 1.6; color: #881337;">
                                            &ldquo;{{ $rejectionReason }}&rdquo;
                                        </div>
                                    </td>
                                </tr>
                            </table>

                            <!-- Instructions Box -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 20px 0 26px 0; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 18px 20px;">
                                <tr>
                                    <td>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px;">
                                            How to Clear Your Verification:
                                        </div>
                                        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; color: #475569; line-height: 1.6;">
                                            &bull; Re-open the KYC submission form using the link below.<br>
                                            &bull; Verify PAN, Aadhaar, and full legal name match government databases.<br>
                                            &bull; Upload legible, high-resolution document scans without glare or cropped corners.
                                        </div>
                                    </td>
                                </tr>
                            </table>

                            <!-- Bulletproof Outlook Button -->
                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 28px 0;">
                                <tr>
                                    <td align="center">
                                        <table cellpadding="0" cellspacing="0" border="0">
                                            <tr>
                                                <td align="center" bgcolor="#f7931a" style="border-radius: 8px; background: linear-gradient(135deg, #f7931a 0%, #e07d06 100%); box-shadow: 0 4px 14px rgba(247, 147, 26, 0.4);">
                                                    <a href="{{ $kycUrl }}" target="_blank" style="display: inline-block; padding: 15px 36px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 15px; font-weight: 800; color: #080d1a !important; text-decoration: none; border-radius: 8px; letter-spacing: 0.4px;">
                                                        Update &amp; Re-Submit KYC &rarr;
                                                    </a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; color: #64748b; line-height: 1.6;">
                                If you require clarification or believe this remark was issued in error, reply to this email or contact our compliance desk directly at <a href="mailto:noreply@worthmarketresearch.in" style="color: #f7931a;">noreply@worthmarketresearch.in</a>.
                            </p>
                        </td>
                    </tr>

                    <!-- Enterprise Compliance Footer -->
                    <tr>
                        <td style="background-color: #080d1a; border-top: 1px solid #1e293b; padding: 30px 24px; text-align: center;">
                            <table width="100%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                    <td align="center" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 13px; color: #e2e8f0; line-height: 1.6; text-align: center;">
                                        <strong style="color: #f7931a; font-size: 14px; letter-spacing: 0.8px;">{{ $brandName ?? 'WORTH MARKET RESEARCH' }}</strong><br>
                                        <span style="color: #94a3b8; font-size: 12px;">SEBI Registration No. {{ \App\Models\Setting::get('sebi_reg_number', \App\Models\Setting::get('sebi_registration_no', 'N/A')) }} &bull; BSE Enlistment No. {{ \App\Models\Setting::get('bse_enlistment_number', \App\Models\Setting::get('bse_enlistment_no', 'N/A')) }}</span><br>
                                        <span style="color: #64748b; font-size: 11.5px;">Registered Address: {{ \App\Models\Setting::get('company_address') ?: (\App\Models\Setting::get('office_address') ?: 'Seoni, Madhya Pradesh, 480661, India') }}</span>
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding: 16px 0 14px 0;">
                                        <table cellpadding="0" cellspacing="0" border="0" align="center">
                                            <tr>
                                                <td style="padding: 0 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px;">
                                                    <a href="{{ url('/client/login') }}" style="color: #f7931a; text-decoration: none; font-weight: 600;">Client Workstation</a>
                                                </td>
                                                <td style="color: #475569; font-size: 12px;">&bull;</td>
                                                <td style="padding: 0 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px;">
                                                    <a href="{{ url('/regulatory') }}" style="color: #94a3b8; text-decoration: none;">Regulatory Disclosures</a>
                                                </td>
                                                <td style="color: #475569; font-size: 12px;">&bull;</td>
                                                <td style="padding: 0 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px;">
                                                    <a href="{{ url('/terms-and-conditions') }}" style="color: #94a3b8; text-decoration: none;">Terms of Service</a>
                                                </td>
                                                <td style="color: #475569; font-size: 12px;">&bull;</td>
                                                <td style="padding: 0 10px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 12px;">
                                                    <a href="{{ url('/privacy-policy') }}" style="color: #94a3b8; text-decoration: none;">Privacy Policy</a>
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                                <tr>
                                    <td align="center" style="padding-top: 14px; border-top: 1px solid #1e293b; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; font-size: 11px; color: #64748b; line-height: 1.5; text-align: center;">
                                        <strong>SEBI Risk Disclosure:</strong> Investments in the securities market are subject to market risks. Read all related documents carefully before investing.<br><br>
                                        &copy; {{ date('Y') }} {{ $brandName ?? 'Worth Market Research' }}. All rights reserved. This is an official compliance transmission.
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
