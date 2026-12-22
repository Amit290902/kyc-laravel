<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ServiceExpiryAlertService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class CronController extends Controller
{
    /**
     * Automated Service Expiry Alert Cron API Endpoint.
     * Callable via external cron scheduler, curl, cPanel, or webhook.
     *
     * Supports:
     * - Optional secret header: X-Cron-Secret or ?secret=...
     * - Optional date override: ?date=YYYY-MM-DD
     * - Optional force mode: ?force=1 (bypasses idempotency check for testing)
     */
    public function sendServiceExpiryAlerts(Request $request, ServiceExpiryAlertService $service): JsonResponse
    {
        $cronSecret = config('services.cron.secret') ?? env('CRON_SECRET');
        if (! empty($cronSecret)) {
            $providedSecret = $request->input('secret') ?? $request->header('X-Cron-Secret');
            if ($providedSecret !== $cronSecret) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthorized: Invalid cron secret key provided.',
                ], 401);
            }
        }

        $referenceDate = null;
        if ($request->filled('date')) {
            try {
                $referenceDate = Carbon::parse($request->input('date'))->startOfDay();
            } catch (\Throwable $e) {
                return response()->json([
                    'success' => false,
                    'message' => "Invalid date format provided: {$request->input('date')}. Expected YYYY-MM-DD.",
                ], 422);
            }
        }

        $force = $request->boolean('force') || $request->input('force') === '1' || $request->input('force') === 'true';

        try {
            $result = $service->processAlerts($referenceDate, $force);

            return response()->json([
                'success' => true,
                'message' => 'Service expiry alert engine executed successfully.',
                'data' => $result,
            ]);
        } catch (\Throwable $e) {
            Log::error('CronController: Service expiry alert execution failed: ' . $e->getMessage(), [
                'exception' => $e,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Service expiry alert process encountered an error: ' . $e->getMessage(),
            ], 500);
        }
    }
}
