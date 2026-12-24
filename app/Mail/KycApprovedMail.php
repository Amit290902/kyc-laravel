<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class KycApprovedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $clientName,
        public string $email,
        public string $portalUrl,
        public ?string $brandName = null,
        public array $attachmentPaths = [],
        public ?string $panNumber = null,
        public ?string $agreementDownloadUrl = null,
    ) {}

    public function envelope(): Envelope
    {
        $brand = $this->brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');
        return new Envelope(
            subject: "KYC Verification Approved - {$brand}",
        );
    }

    public function content(): Content
    {
        $brand = $this->brandName ?: (\App\Models\Setting::get('site_name') ?: \App\Models\Setting::get('company_name') ?: 'Worth Market Research');
        return new Content(
            view: 'emails.kyc-approved',
            with: [
                'clientName' => $this->clientName,
                'email' => $this->email,
                'portalUrl' => $this->portalUrl,
                'brandName' => $brand,
                'panNumber' => $this->panNumber,
                'agreementDownloadUrl' => $this->agreementDownloadUrl,
            ],
        );
    }

    public function attachments(): array
    {
        $attachments = [];
        foreach ($this->attachmentPaths as $item) {
            $data = is_array($item) ? ($item['data'] ?? null) : null;
            $path = is_array($item) ? ($item['path'] ?? null) : $item;
            $name = is_array($item) ? ($item['name'] ?? null) : null;
            if ($data) {
                $attachments[] = Attachment::fromData(fn () => $data, $name ?: 'MITC-Agreement.pdf')->withMime('application/pdf');
            } elseif ($path && is_file($path)) {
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
