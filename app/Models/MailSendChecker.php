<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MailSendChecker extends Model
{
    protected $table = 'mail_send_checker';

    public const STATUS_PENDING = 'pending';
    public const STATUS_FAILED = 'failed';
    public const STATUS_DELIVERED = 'delivered';

    protected $fillable = [
        'user_id',
        'reference_type',
        'reference_id',
        'mail_type',
        'recipient_type',
        'recipient_email',
        'subject',
        'payload',
        'status',
        'attempts',
        'last_error',
        'sent_at',
    ];

    protected $casts = [
        'payload' => 'array',
        'sent_at' => 'datetime',
        'attempts' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Find or create a tracker row and return whether the mail should be sent.
     * Already-existing rows (unless failed/pending when retryFailed is true) are skipped.
     */
    public static function acquireForSend(
        ?int $userId,
        string $mailType,
        string $recipientEmail,
        string $recipientType = 'client',
        ?string $referenceType = null,
        ?int $referenceId = null,
        ?string $subject = null,
        array $payload = [],
        bool $retryFailed = false
    ): ?self {
        $existing = self::where('user_id', $userId)
            ->where('mail_type', $mailType)
            ->where('recipient_email', $recipientEmail)
            ->first();

        if ($existing) {
            if ($existing->status === self::STATUS_DELIVERED) {
                return null;
            }
            if (! $retryFailed && $existing->status === self::STATUS_FAILED) {
                return null;
            }
            return $existing;
        }

        return self::create([
            'user_id' => $userId,
            'reference_type' => $referenceType,
            'reference_id' => $referenceId,
            'mail_type' => $mailType,
            'recipient_type' => $recipientType,
            'recipient_email' => $recipientEmail,
            'subject' => $subject,
            'payload' => $payload ?: null,
            'status' => self::STATUS_PENDING,
            'attempts' => 0,
        ]);
    }

    public function markDelivered(): void
    {
        $this->update([
            'status' => self::STATUS_DELIVERED,
            'attempts' => $this->attempts + 1,
            'last_error' => null,
            'sent_at' => now(),
        ]);
    }

    public function markFailed(string $error): void
    {
        $this->update([
            'status' => self::STATUS_FAILED,
            'attempts' => $this->attempts + 1,
            'last_error' => mb_substr($error, 0, 2000),
        ]);
    }
}
