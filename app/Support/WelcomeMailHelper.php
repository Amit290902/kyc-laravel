<?php

namespace App\Support;

use App\Models\Setting;

class WelcomeMailHelper
{
    /**
     * Get the default Welcome Mail email subject.
     */
    public static function getDefaultSubject(): string
    {
        return 'Welcome to {company_name} - Your Client Account Details';
    }

    /**
     * Get the default Welcome Mail content matching the statutory template.
     */
    public static function getDefaultTemplate(): string
    {
        return "WELCOME MAIL\n\n"
            . "Greetings for the day!!!!\n\n"
            . "Dear Client {client_name},\n\n"
            . "{owner_name} Proprietor of {company_name} is a SEBI (Securities and Exchange Boards of India) registered Research Analyst having registration number: {sebi_reg_number} offering research services.\n\n"
            . "You are receiving this mail as you have subscribed to our research services.\n\n"
            . "I request you to kindly go through this Welcome mail and visit our website {website_url} and if you have any query feel free to reach out us at {contact_email}.\n\n"
            . "Important Notes:\n"
            . "• I do not offer any refund on our services.\n"
            . "• You need to do the KYC before proceeding ahead with the service.\n"
            . "• I do not provide profit guaranteed or committed returns. In case any person is trying to sell you such services do inform us at {contact_phone}. Also, we do not sell any profit-sharing services.\n"
            . "• I do not engage in Managing of fund, Portfolio management or Investment Advisory services.\n"
            . "• Investment in securities market is subject to risk, trade carefully with proper Stop Loss; you may loss more than your actual Investment.\n"
            . "• Please pay our service charges only in the bank account mentioned on our website. If anyone ask for payment in personal bank account, kindly inform us at {contact_phone}.\n\n"
            . "Disclaimer\n"
            . "• Investments in securities market are subject to market risks. Read all the related documents carefully before investing.\n"
            . "• Registration granted by SEBI, Enlistment as RA with Exchange, and certification from NISM do not guarantees the performance of the intermediary or provide any assurance of returns to investors.\n"
            . "• I do not recommend any stock broker to the clients.\n"
            . "• I do not operate any trading or Demat account of any client.\n"
            . "• I do not offer any distribution or execution services.\n"
            . "• I do not share any information of our client with any third-party vendors and companies nor do we store details of customer debit and credit cards in our database.\n"
            . "• All the research recommendations are based on proper technical and fundamental analysis.\n"
            . "• Any profits or losses resulting from our recommendations are solely the responsibility of the client. {owner_name} Proprietor of {company_name} shall not be liable for any trade losses incurred based on the research provided, and clients have no right to claim compensation for any losses under any circumstances.\n\n"
            . "Our scope of work is restricted to offering the trading/research recommendations.\n\n"
            . "Investment in securities is subject to market risk, though sufficient research, attempts are made for predicting markets, but there is no surety of return or accuracy of any kind is guaranteed. Clients are recommended to consider all the research recommendation as just an opinion and make investment decision on their own. In case of any query feel free to contact us. {contact_phone}.\n\n"
            . "Regards,\n"
            . "{owner_name} Proprietor of {company_name}\n"
            . "Sebi Registered Research Analyst\n"
            . "Reg. No. {sebi_reg_number}";
    }

    /**
     * Replace dynamic placeholders in the Welcome Mail template.
     */
    public static function replaceVariables(string $template, array $data = []): string
    {
        $clientName = trim((string) ($data['client_name'] ?? $data['clientName'] ?? 'Valued Client'));
        $websiteUrl = trim((string) ($data['website_url'] ?? Setting::get('website_url', url('/'))));
        $contactPhone = trim((string) ($data['contact_phone'] ?? Setting::get('company_phone', Setting::get('contact_phone', '+91'))));
        $contactEmail = trim((string) ($data['contact_email'] ?? Setting::get('company_email', Setting::get('contact_email', 'info@kyc-portal.local'))));
        $sebiReg = trim((string) ($data['sebi_reg_number'] ?? Setting::get('sebi_reg_number', Setting::get('sebi_registration_no', 'INH000030700'))));
        if ($sebiReg === '' || strtoupper($sebiReg) === 'N/A') {
            $sebiReg = 'INH000030700';
        }

        $ownerName = trim((string) ($data['owner_name'] ?? Setting::get('owner_name', Setting::get('proprietor_name', 'Proprietor'))));
        $companyName = trim((string) ($data['company_name'] ?? Setting::get('site_name', config('app.name', 'Worth Market Research'))));
        $email = trim((string) ($data['email'] ?? ''));
        $password = trim((string) ($data['password'] ?? $data['generatedPassword'] ?? ''));
        $loginUrl = trim((string) ($data['login_url'] ?? $data['loginUrl'] ?? url('/client/login')));

        $replacements = [
            '{owner_name}' => $ownerName,
            '{{owner_name}}' => $ownerName,
            '{company_name}' => $companyName,
            '{{company_name}}' => $companyName,
            '{client_name}' => $clientName,
            '{{client_name}}' => $clientName,
            '{website_url}' => $websiteUrl,
            '{{website_url}}' => $websiteUrl,
            '{contact_phone}' => $contactPhone,
            '{{contact_phone}}' => $contactPhone,
            '{contact_email}' => $contactEmail,
            '{{contact_email}}' => $contactEmail,
            '{sebi_reg_number}' => $sebiReg,
            '{{sebi_reg_number}}' => $sebiReg,
            '{email}' => $email,
            '{{email}}' => $email,
            '{password}' => $password,
            '{{password}}' => $password,
            '{login_url}' => $loginUrl,
            '{{login_url}}' => $loginUrl,
        ];

        return strtr($template, $replacements);
    }

    /**
     * Format the resolved Welcome Mail plain-text template into structured email-safe HTML
     * preserving the exact document formatting (headings, bullets, underlines, and signature).
     */
    public static function formatAsHtml(string $content): string
    {
        $lines = preg_split("/\r\n|\n|\r/", trim($content));
        $html = [];
        $inList = false;
        $inRegards = false;

        $closeList = static function () use (&$html, &$inList): void {
            if ($inList) {
                $html[] = '</ul>';
                $inList = false;
            }
        };

        foreach ($lines as $rawLine) {
            $trimmed = trim($rawLine);

            if ($trimmed === '') {
                $closeList();
                continue;
            }

            // Bullet items (•, -, *, or >)
            if (preg_match('/^(?:•|\-|\*|➤|➢|>)\s*(.+)$/u', $trimmed, $m)) {
                if (! $inList) {
                    $html[] = '<ul style="margin: 8px 0 18px 0; padding-left: 22px; color: #1e293b;">';
                    $inList = true;
                }
                $itemHtml = self::linkifyEscaped(e(trim($m[1])));
                $html[] = '<li style="margin-bottom: 8px; font-size: 14.5px; line-height: 1.65; color: #1e293b;">' . $itemHtml . '</li>';
                continue;
            }

            $closeList();

            if (strcasecmp($trimmed, 'WELCOME MAIL') === 0) {
                $html[] = '<h2 style="margin: 0 0 18px 0; text-align: center; font-size: 18px; font-weight: 800; color: #0f172a; text-decoration: underline; letter-spacing: 0.6px;">' . e($trimmed) . '</h2>';
                continue;
            }

            if (strcasecmp($trimmed, 'Important Notes:') === 0) {
                $html[] = '<h3 style="margin: 22px 0 10px 0; font-size: 15px; font-weight: 800; font-style: italic; text-decoration: underline; color: #0f172a;">' . e($trimmed) . '</h3>';
                continue;
            }

            if (strcasecmp($trimmed, 'Disclaimer') === 0) {
                $html[] = '<h3 style="margin: 22px 0 10px 0; text-align: center; font-size: 15.5px; font-weight: 800; text-decoration: underline; color: #0f172a;">' . e($trimmed) . '</h3>';
                continue;
            }

            if (stripos($trimmed, 'Our scope of work is restricted') === 0) {
                $html[] = '<p style="margin: 18px 0 12px 0; font-size: 14.5px; line-height: 1.65; color: #0f172a; text-decoration: underline;">' . e($trimmed) . '</p>';
                continue;
            }

            if (strcasecmp($trimmed, 'Regards,') === 0) {
                $inRegards = true;
                $html[] = '<p style="margin: 22px 0 4px 0; font-size: 14.5px; font-weight: 700; color: #0f172a;">' . e($trimmed) . '</p>';
                continue;
            }

            if ($inRegards) {
                $html[] = '<p style="margin: 0 0 3px 0; font-size: 14.5px; font-weight: 700; color: #0f172a; line-height: 1.55;">' . e($trimmed) . '</p>';
                continue;
            }

            $html[] = '<p style="margin: 0 0 12px 0; font-size: 14.5px; line-height: 1.65; color: #1e293b;">' . self::linkifyEscaped(e($trimmed)) . '</p>';
        }

        $closeList();

        return implode("\n", $html);
    }

    /**
     * Turn escaped URLs and email addresses into clickable links.
     */
    protected static function linkifyEscaped(string $escaped): string
    {
        $escaped = preg_replace(
            '~(https?://[^\s<]+)~i',
            '<a href="$1" target="_blank" style="color: #0369a1; text-decoration: underline;">$1</a>',
            $escaped
        ) ?? $escaped;

        $escaped = preg_replace(
            '/([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/',
            '<a href="mailto:$1" style="color: #0369a1; text-decoration: underline;">$1</a>',
            $escaped
        ) ?? $escaped;

        return $escaped;
    }
}
