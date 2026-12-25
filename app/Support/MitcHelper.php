<?php

namespace App\Support;

class MitcHelper
{
    /**
     * Get the default statutory SEBI-compliant MITC Agreement template.
     */
    public static function getDefaultTemplate(): string
    {
        return "MOST IMPORTANT TERMS AND CONDITIONS (MITC) AGREEMENT\n\n"
            . "This Most Important Terms and Conditions (MITC) Agreement is entered into on {agreement_date} between Worth Market Research (SEBI Registered Research Analyst, Registration No: "
            . \App\Models\Setting::get('sebi_reg_number', \App\Models\Setting::get('sebi_registration_no', 'N/A'))
            . ") and the Client whose statutory particulars are set forth below:\n\n"
            . "=========================================================\n"
            . "1. CLIENT STATUTORY PARTICULARS:\n"
            . "=========================================================\n"
            . "• Full Legal Name       : {user_name}\n"
            . "• Father's Name         : {fathers_name}\n"
            . "• Date of Birth         : {dob}\n"
            . "• PAN Card Number       : {pan_number}\n"
            . "• Registered Mobile     : {mobile}\n"
            . "• Registered Email      : {email}\n"
            . "• Residential Address   : {address}\n\n"
            . "=========================================================\n"
            . "2. STATUTORY NATURE OF RESEARCH ADVISORY SERVICES:\n"
            . "=========================================================\n"
            . "Worth Market Research provides independent research recommendations in equity cash and derivative segments in strict compliance with the SEBI (Research Analysts) Regulations, 2014. Worth Market Research does NOT offer any portfolio management services (PMS), trade execution, fund management, or guaranteed returns schemes.\n\n"
            . "=========================================================\n"
            . "3. NON-DISCRETIONARY EXECUTION POLICY:\n"
            . "=========================================================\n"
            . "All investment decisions and trade executions are strictly at the sole discretion and independent judgement of the client. Worth Market Research and its team do not manage client trading accounts, passwords, demat credentials, or funds under any circumstances.\n\n"
            . "=========================================================\n"
            . "4. RISK DISCLOSURE & MARKET VOLATILITY:\n"
            . "=========================================================\n"
            . "Securities investments and derivative trading are subject to market risks, including substantial risk of capital loss. Past performance of any recommendation is not indicative of future returns. The client acknowledges having read all relevant disclosure documents carefully.\n\n"
            . "=========================================================\n"
            . "5. GRIEVANCE REDRESSAL MECHANISM:\n"
            . "=========================================================\n"
            . "In case of any query, dispute, or complaint, the client may write directly to our compliance desk at compliance@kyc-portal.local or lodge grievances on the SEBI SCORES portal at scores.gov.in.\n\n"
            . "=========================================================\n"
            . "6. CLIENT STATUTORY DECLARATION & CONSENT:\n"
            . "=========================================================\n"
            . "The client confirms having read, understood, and agreed to all clauses, statutory terms, and risk disclosures contained in this MITC Agreement.\n\n"
            . "Client Specimen Signature:\n"
            . "{signature}\n\n"
            . "Executed on: {agreement_date}";
    }

    /**
     * Replace dynamic variables inside the MITC Agreement template.
     *
     * @param string $template
     * @param array $data
     * @param bool $forHtml Whether to render rich HTML for visual preview (e.g. signature image)
     * @return string
     */
    public static function replaceVariables(string $template, array $data, bool $forHtml = false): string
    {
        $userName = trim((string) ($data['name'] ?? $data['user_name'] ?? $data['full_name'] ?? ''));
        $fatherName = trim((string) ($data['fatherName'] ?? $data['father_name'] ?? $data['fathers_name'] ?? ''));
        $dobRaw = $data['dob'] ?? $data['date_of_birth'] ?? '';
        $dobFormatted = $dobRaw;
        if (!empty($dobRaw) && strtotime((string) $dobRaw)) {
            $dobFormatted = date('d-m-Y', strtotime((string) $dobRaw));
        }

        $mobile = trim((string) ($data['mobile'] ?? $data['phone'] ?? ''));
        $email = trim((string) ($data['email'] ?? ''));
        $pan = strtoupper(trim((string) ($data['pan'] ?? $data['pan_number'] ?? '')));
        $address = trim((string) ($data['address'] ?? ''));
        $agreementDate = $data['agreement_date'] ?? $data['date'] ?? now()->format('d F Y');

        // Signature replacement
        $signatureDisplay = '[Digitally Signed via Specimen Signature Attached]';
        if (!empty($data['signature_display'])) {
            $signatureDisplay = $data['signature_display'];
        } elseif (!empty($data['signature_url']) && $forHtml) {
            $signatureDisplay = '<img src="' . htmlspecialchars($data['signature_url']) . '" alt="Client Signature" style="max-height: 55px; max-width: 180px; object-fit: contain; background: #ffffff; padding: 4px 8px; border-radius: 6px; border: 1px solid #c8a050; display: inline-block; vertical-align: middle;" />';
        } elseif (!empty($userName)) {
            $signatureDisplay = "[Digitally Signed by {$userName}]";
        }

        $replacements = [
            '{user_name}' => $userName,
            '{fathers_name}' => $fatherName,
            '{dob}' => $dobFormatted,
            '{mobile}' => $mobile,
            '{email}' => $email,
            '{pan_number}' => $pan,
            '{address}' => $address,
            '{agreement_date}' => $agreementDate,
            '{signature}' => $signatureDisplay,
        ];

        // Map aliases to standard canonical keys
        $aliases = [
            'username' => '{user_name}',
            'usrname' => '{user_name}',
            'name' => '{user_name}',
            'client_name' => '{user_name}',
            'father_name' => '{fathers_name}',
            'fathername' => '{fathers_name}',
            'fathersname' => '{fathers_name}',
            'date_of_birth' => '{dob}',
            'birth_date' => '{dob}',
            'phone' => '{mobile}',
            'mobile_number' => '{mobile}',
            'pan' => '{pan_number}',
            'pancard' => '{pan_number}',
            'date' => '{agreement_date}',
            'today_date' => '{agreement_date}',
            'client_signature' => '{signature}',
            'user_signature' => '{signature}',
        ];

        foreach ($aliases as $alias => $canonicalKey) {
            $template = preg_replace('/\{\s*' . preg_quote($alias, '/') . '\s*\}/i', $replacements[$canonicalKey], $template);
        }

        foreach ($replacements as $key => $val) {
            $bare = trim($key, '{}');
            $template = preg_replace('/\{\s*' . preg_quote($bare, '/') . '\s*\}/i', (string) $val, $template);
        }

        return $template;
    }
}
