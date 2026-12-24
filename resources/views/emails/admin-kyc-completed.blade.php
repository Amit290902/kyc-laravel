<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Client KYC &amp; MITC Completed - {{ $brandName ?? 'Worth Market Research' }}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #07090e; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#07090e" style="background-color: #07090e; width: 100%; padding: 36px 16px;">
        <tr>
            <td align="center">
                <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 640px; width: 100%; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b;">
                    <tr>
                        <td align="center" style="background-color: #080d1a; border-top: 4px solid #f7931a; border-bottom: 2px solid #1e293b; padding: 24px;">
                            <div style="font-size: 19px; font-weight: 800; letter-spacing: 2px; color: #f7931a; text-transform: uppercase;">
                                {{ $brandName ?? 'WORTH MARKET RESEARCH' }}
                            </div>
                            <div style="font-size: 10.5px; font-weight: 600; letter-spacing: 1.4px; color: #94a3b8; text-transform: uppercase; margin-top: 4px;">
                                ADMIN COMPLIANCE ALERT &bull; DIGIO KYC + MITC
                            </div>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding: 30px 28px; background-color: #ffffff;">
                            <div style="display: inline-block; background-color: #ecfdf5; border: 1px solid #a7f3d0; border-radius: 9999px; padding: 4px 12px; font-size: 11px; font-weight: 700; color: #047857; text-transform: uppercase; margin-bottom: 14px;">
                                &#9989; KYC, VIDEO &amp; AADHAAR ESIGN COMPLETED
                            </div>
                            <h2 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 800; color: #0f172a;">
                                Client Onboarding Completed: {{ $kyc->full_name }}
                            </h2>
                            <p style="margin: 0 0 20px 0; font-size: 14px; color: #475569; line-height: 1.6;">
                                A client has completed Digio KYC verification, Video Verification, and Aadhaar eSign. The MITC Agreement PDF (and signed KYC document, if applicable) is attached to this email.
                            </p>

                            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; font-size: 13.5px;">
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; width: 38%; font-weight: 600;">Full Name</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a; font-weight: 700;">{{ $kyc->full_name }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600;">Email</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{{ $kyc->email }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600;">Mobile</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{{ $kyc->phone }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600;">PAN Number</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a; font-weight: 700;">{{ $kyc->pan_number ?: 'N/A' }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600;">Aadhaar (Last 4)</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{{ $kyc->aadhaar_last_four ? 'XXXX-XXXX-' . $kyc->aadhaar_last_four : 'N/A' }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600;">Date of Birth</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{{ $kyc->date_of_birth ? $kyc->date_of_birth->format('d M Y') : 'N/A' }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600;">Address</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #0f172a;">{{ trim(implode(', ', array_filter([$kyc->address, $kyc->city, $kyc->state, $kyc->pincode]))) ?: 'N/A' }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600;">Digio KYC ID / Status</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #059669; font-weight: 700;">{{ $kyc->digio_request_id ?: 'N/A' }} ({{ $kyc->digio_status ?: 'pending' }})</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #64748b; font-weight: 600;">Video Verification</td>
                                    <td style="padding: 10px 16px; border-bottom: 1px solid #e2e8f0; color: #059669; font-weight: 700;">{{ $kyc->digio_video_status ?: 'pending' }}</td>
                                </tr>
                                <tr>
                                    <td style="padding: 10px 16px; color: #64748b; font-weight: 600;">Aadhaar eSign Doc ID</td>
                                    <td style="padding: 10px 16px; color: #059669; font-weight: 700;">{{ $kyc->digio_esign_doc_id ?: 'N/A' }} ({{ $kyc->digio_esign_status ?: 'pending' }})</td>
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
