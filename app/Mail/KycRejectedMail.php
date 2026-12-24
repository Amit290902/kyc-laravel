<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class KycRejectedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $clientName,
        public string $email,
        public string $rejectionReason,
        public string $kycUrl,
        public ?string $brandName = null
    ) {}

    public function envelope(): Envelope
    {
        $brand = $this->brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');
        return new Envelope(
            subject: "Action Required: KYC Verification Update - {$brand}",
        );
    }

    public function content(): Content
    {
        $brand = $this->brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');
        return new Content(
            view: 'emails.kyc-rejected',
            with: [
                'clientName' => $this->clientName,
                'email' => $this->email,
                'rejectionReason' => $this->rejectionReason,
                'kycUrl' => $this->kycUrl,
                'brandName' => $brand,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
