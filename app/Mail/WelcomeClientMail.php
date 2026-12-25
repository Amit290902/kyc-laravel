<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class WelcomeClientMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $clientName,
        public string $email,
        public string $generatedPassword,
        public string $loginUrl,
        public ?string $agreementPdfPath = null,
        public ?string $agreementPdfName = null,
        public ?string $customSubject = null,
        public ?string $welcomeBodyHtml = null,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->customSubject ?: 'Welcome to Worth Market Research - Your Client Account Details',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.welcome-client',
            with: [
                'clientName' => $this->clientName,
                'email' => $this->email,
                'generatedPassword' => $this->generatedPassword,
                'loginUrl' => $this->loginUrl,
                'welcomeBodyHtml' => $this->welcomeBodyHtml,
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
