<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MitcAgreementSubmittedMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $clientName,
        public string $clientEmail,
        public ?string $clientPhone,
        public ?string $panNumber,
        public string $referenceId,
        public bool $forAdmin = true,
        public ?string $agreementPdfPath = null,
        public ?string $agreementPdfName = null,
        public ?string $downloadUrl = null,
    ) {}

    public function envelope(): Envelope
    {
        $subject = $this->forAdmin
            ? "New Client KYC & MITC Agreement - {$this->clientName} ({$this->referenceId})"
            : "Worth Market Research - Your KYC & MITC Agreement Copy ({$this->referenceId})";

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.mitc-agreement-submitted',
            with: [
                'clientName' => $this->clientName,
                'clientEmail' => $this->clientEmail,
                'clientPhone' => $this->clientPhone,
                'panNumber' => $this->panNumber,
                'referenceId' => $this->referenceId,
                'forAdmin' => $this->forAdmin,
                'downloadUrl' => $this->downloadUrl,
            ],
        );
    }

    public function attachments(): array
    {
        if ($this->agreementPdfPath && file_exists($this->agreementPdfPath)) {
            return [
                Attachment::fromPath($this->agreementPdfPath)
                    ->as($this->agreementPdfName ?: 'MITC_Agreement.pdf')
                    ->withMime('application/pdf'),
            ];
        }

        return [];
    }
}
