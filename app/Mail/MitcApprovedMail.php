<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MitcApprovedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $clientName,
        public string $email,
        public string $portalUrl,
        public ?string $referenceId = null,
        public ?string $panNumber = null,
        public ?string $brandName = null
    ) {}

    public function envelope(): Envelope
    {
        $brand = $this->brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');
        return new Envelope(
            subject: "MITC Compliance Agreement Approved & Verified - {$brand}",
        );
    }

    public function content(): Content
    {
        $brand = $this->brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');
        return new Content(
            view: 'emails.mitc-approved',
            with: [
                'clientName' => $this->clientName,
                'email' => $this->email,
                'portalUrl' => $this->portalUrl,
                'referenceId' => $this->referenceId,
                'panNumber' => $this->panNumber,
                'brandName' => $brand,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
