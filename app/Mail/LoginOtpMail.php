<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class LoginOtpMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $otp,
        public int $lifetimeMinutes = 10,
        public string $recipientName = 'Valued User'
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Your Login Verification Code - Worth Market Research',
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.login-otp',
            with: [
                'otp' => $this->otp,
                'lifetimeMinutes' => $this->lifetimeMinutes,
                'recipientName' => $this->recipientName,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
