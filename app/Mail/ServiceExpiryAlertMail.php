<?php

namespace App\Mail;

use App\Models\Setting;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ServiceExpiryAlertMail extends Mailable
{
    use Queueable, SerializesModels;

    /**
     * @param array<int, array{
     *   id: int,
     *   service_name: string,
     *   category_name: ?string,
     *   plan_name: ?string,
     *   start_date: ?string,
     *   end_date: ?string,
     *   offset_day: int,
     *   status_label: string,
     *   status_badge: string
     * }> $servicesData
     */
    public function __construct(
        public User $user,
        public array $servicesData,
        public ?string $brandName = null
    ) {}

    public function envelope(): Envelope
    {
        $siteName = Setting::get('site_name');
        $companyName = Setting::get('company_name');
        $brand = trim((string)($this->brandName ?: (!empty($siteName) ? $siteName : (!empty($companyName) ? $companyName : 'Worth Market Research'))));
        if (empty($brand)) {
            $brand = 'Worth Market Research';
        }
        
        // Dynamic subject depending on whether services are expiring soon or expired
        $hasExpired = collect($this->servicesData)->contains(fn ($s) => ($s['offset_day'] ?? 0) > 0);
        $hasToday = collect($this->servicesData)->contains(fn ($s) => ($s['offset_day'] ?? 0) === 0);
        
        $subjectPrefix = 'Service Expiry Notice';
        if ($hasToday) {
            $subjectPrefix = 'Service Expiring Today';
        } elseif ($hasExpired) {
            $subjectPrefix = 'Important: Service Subscription Expired';
        } else {
            $subjectPrefix = 'Reminder: Advisory Service Expiring Soon';
        }

        return new Envelope(
            subject: "{$subjectPrefix} - {$brand}",
        );
    }

    public function content(): Content
    {
        $siteName = Setting::get('site_name');
        $companyName = Setting::get('company_name');
        $brand = trim((string)($this->brandName ?: (!empty($siteName) ? $siteName : (!empty($companyName) ? $companyName : 'Worth Market Research'))));
        if (empty($brand)) {
            $brand = 'Worth Market Research';
        }
        $contactPhone = Setting::get('contact_phone');
        $contactEmail = Setting::get('contact_email');
        $supportPhone = !empty($contactPhone) ? $contactPhone : '+91 1234567890';
        $supportEmail = !empty($contactEmail) ? $contactEmail : 'support@worthmarket.com';
        $portalUrl = rtrim(config('app.url', 'https://worthmarketresearch.in'), '/') . '/client/login';

        return new Content(
            view: 'emails.service-expiry-alert',
            with: [
                'user' => $this->user,
                'clientName' => $this->user->name ?: 'Valued Client',
                'servicesData' => $this->servicesData,
                'brandName' => $brand,
                'supportPhone' => $supportPhone,
                'supportEmail' => $supportEmail,
                'portalUrl' => $portalUrl,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
