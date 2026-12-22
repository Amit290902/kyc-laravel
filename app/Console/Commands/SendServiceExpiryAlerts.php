<?php

namespace App\Console\Commands;

use App\Services\ServiceExpiryAlertService;
use Carbon\Carbon;
use Illuminate\Console\Command;

class SendServiceExpiryAlerts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'services:send-expiry-alerts {--date= : Custom evaluation date (YYYY-MM-DD) for testing} {--force : Force re-sending even if already processed today}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Process and send automated service expiry reminders via Email, FCM and On-site notifications.';

    /**
     * Execute the console command.
     */
    public function handle(ServiceExpiryAlertService $service): int
    {
        $dateOption = $this->option('date');
        $force = (bool) $this->option('force');
        $referenceDate = null;

        if ($dateOption) {
            try {
                $referenceDate = Carbon::parse($dateOption)->startOfDay();
                $this->info("Using custom evaluation date: {$referenceDate->toDateString()}");
            } catch (\Throwable $e) {
                $this->error("Invalid date format provided: {$dateOption}. Expected YYYY-MM-DD.");
                return self::FAILURE;
            }
        }

        if ($force) {
            $this->warn('Force mode active: Idempotency log check will be bypassed.');
        }

        $this->info('Starting service expiry alert run...');

        $result = $service->processAlerts($referenceDate, $force);

        $this->table(
            ['Metric', 'Value'],
            [
                ['Evaluation Date', $result['date']],
                ['Configured Offsets', implode(', ', $result['offsets'])],
                ['Total Matching Services', $result['total_matching_services']],
                ['Total Clients Notified', $result['total_clients_notified']],
                ['Already Processed (Idempotent)', $result['already_processed']],
                ['Emails Sent', $result['channels_delivered']['email'] ?? 0],
                ['FCM Push Sent', $result['channels_delivered']['fcm'] ?? 0],
                ['Onsite Alerts Created', $result['channels_delivered']['onsite'] ?? 0],
                ['Errors Count', count($result['errors'])],
            ]
        );

        if (! empty($result['clients'])) {
            $this->info('Notified Clients:');
            foreach ($result['clients'] as $c) {
                $channels = implode(', ', $c['channels'] ?? []);
                $services = implode(', ', $c['services'] ?? []);
                $this->line(" - Client #{$c['user_id']} ({$c['email']}) -> Channels: [{$channels}] | Services: [{$services}]");
            }
        }

        if (! empty($result['errors'])) {
            $this->warn('Errors encountered during processing:');
            foreach ($result['errors'] as $err) {
                $this->line(" - {$err}");
            }
        }

        $this->info('Service expiry alert process completed.');

        return self::SUCCESS;
    }
}
