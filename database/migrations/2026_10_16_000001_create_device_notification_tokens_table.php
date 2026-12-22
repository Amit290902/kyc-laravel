<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('device_notification_tokens', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnUpdate()->cascadeOnDelete();
            $table->string('platform', 20);
            $table->string('device_id', 191);
            $table->text('token');
            $table->char('token_hash', 64)->unique();
            $table->timestamp('last_seen_at')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'platform', 'device_id'], 'device_tokens_user_platform_device_unique');
            $table->index(['user_id', 'platform']);
        });

        if (! Schema::hasTable('device_notifications')) {
            return;
        }

        DB::table('device_notifications')
            ->whereNotNull('user_id')
            ->where('is_active', true)
            ->orderBy('id')
            ->chunkById(250, function ($rows): void {
                foreach ($rows as $row) {
                    $token = trim((string) $row->device_token);
                    if ($token === '') {
                        continue;
                    }

                    $platform = strtolower(trim((string) ($row->platform_name ?: 'android')));
                    $deviceId = trim((string) ($row->device_id ?: 'legacy-'.$row->id));

                    $normalizedPlatform = in_array($platform, ['android', 'ios', 'web'], true) ? $platform : 'android';
                    $tokenHash = hash('sha256', $token);
                    DB::table('device_notification_tokens')->where('token_hash', $tokenHash)->delete();

                    DB::table('device_notification_tokens')->updateOrInsert(
                        [
                            'user_id' => $row->user_id,
                            'platform' => $normalizedPlatform,
                            'device_id' => $deviceId,
                        ],
                        [
                            'token' => $token,
                            'token_hash' => $tokenHash,
                            'last_seen_at' => $row->last_used_at ?? $row->updated_at ?? now(),
                            'created_at' => $row->created_at ?? now(),
                            'updated_at' => $row->updated_at ?? now(),
                        ]
                    );
                }
            });
    }

    public function down(): void
    {
        Schema::dropIfExists('device_notification_tokens');
    }
};
