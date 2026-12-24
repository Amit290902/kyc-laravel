<?php

namespace App\Jobs;

use App\Services\FirebaseNotificationService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class SendFirebaseMessage implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    /** @var array<int, int> */
    public array $backoff = [15, 60, 180];

    /**
     * @param  array<int, int>  $userIds
     * @param  array<string, mixed>  $payload
     */
    public function __construct(
        public array $userIds,
        public string $title = 'Worth Market Research',
        public string $body = '',
        public array $payload = [],
    ) {
        if (empty($this->title)) {
            $this->title = 'Worth Market Research';
        }
        $this->afterCommit();
    }

    public function handle(FirebaseNotificationService $firebase): void
    {
        $result = $firebase->sendToUsers($this->userIds, $this->title, $this->body, $this->payload);

        if (! ($result['success'] ?? false)) {
            throw new \RuntimeException((string) ($result['message'] ?? 'Firebase notification delivery failed.'));
        }

        Log::info('Queued Firebase message delivery completed.', [
            'group_id' => $this->payload['group_id'] ?? null,
            'user_count' => count($this->userIds),
            'sent_count' => $result['sent_count'] ?? 0,
            'failure_count' => $result['failure_count'] ?? 0,
        ]);
    }
}
