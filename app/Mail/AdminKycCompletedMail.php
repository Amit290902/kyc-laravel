<?php

namespace App\Mail;

use App\Models\KycProfile;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AdminKycCompletedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public KycProfile $kyc,
        public array $attachmentPaths = [],
        public ?string $brandName = null
    ) {}

    public function envelope(): Envelope
    {
        $brand = $this->brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');
        $clientName = $this->kyc->full_name ?: 'Client';

        return new Envelope(
            subject: "New KYC & MITC Verified: {$clientName} - {$brand}",
        );
    }

    public function content(): Content
    {
        $brand = $this->brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');

        return new Content(
            view: 'emails.admin-kyc-completed',
            with: [
                'kyc' => $this->kyc,
                'brandName' => $brand,
            ],
        );
    }

    public function attachments(): array
    {
        $attachments = [];
        foreach ($this->attachmentPaths as $item) {
            $path = is_array($item) ? ($item['path'] ?? null) : $item;
            $name = is_array($item) ? ($item['name'] ?? null) : null;
            if ($path && is_file($path)) {
                $attachment = Attachment::fromPath($path);
                if ($name) {
                    $attachment = $attachment->as($name);
                }
                $attachments[] = $attachment->withMime('application/pdf');
            }
        }

        return $attachments;
    }
}
