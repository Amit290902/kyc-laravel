<?php
/**
 * Worth Market Research - Artisan Cache & Maintenance Tool
 * 
 * Runs Laravel artisan commands directly from Browser or CLI.
 * Works seamlessly in both local XAMPP and live cPanel/LiteSpeed environments.
 */

define('LARAVEL_START', microtime(true));

// Auto-detect Laravel Autoload and Bootstrap paths
$autoloadPaths = [
    __DIR__ . '/../core/vendor/autoload.php',
    __DIR__ . '/../vendor/autoload.php',
    __DIR__ . '/vendor/autoload.php',
    dirname(__DIR__) . '/core/vendor/autoload.php',
    dirname(__DIR__) . '/vendor/autoload.php',
];

$bootstrapPaths = [
    __DIR__ . '/../core/bootstrap/app.php',
    __DIR__ . '/../bootstrap/app.php',
    __DIR__ . '/bootstrap/app.php',
    dirname(__DIR__) . '/core/bootstrap/app.php',
    dirname(__DIR__) . '/bootstrap/app.php',
];

$autoloader = null;
foreach ($autoloadPaths as $path) {
    if (file_exists($path)) {
        $autoloader = $path;
        break;
    }
}

$bootstrap = null;
foreach ($bootstrapPaths as $path) {
    if (file_exists($path)) {
        $bootstrap = $path;
        break;
    }
}

if (!$autoloader || !$bootstrap) {
    die("❌ Error: Unable to locate Laravel installation.<br>Searched for vendor/autoload.php and bootstrap/app.php relative to: " . htmlspecialchars(__DIR__));
}

require $autoloader;
$app = require_once $bootstrap;

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\Artisan;

// Bootstrap Console Kernel
try {
    $kernel = $app->make(Kernel::class);
    $kernel->bootstrap();
} catch (\Throwable $e) {
    die("❌ Failed to bootstrap Laravel Console Kernel: " . htmlspecialchars($e->getMessage()));
}

$isCli = (php_sapi_name() === 'cli');

// Available Actions
$actions = [
    'optimize_clear' => [
        'name' => 'Clear All Caches (optimize:clear)',
        'description' => 'Clears config, cache, routes, views, and compiled files.',
        'commands' => ['optimize:clear'],
        'color' => '#f59e0b',
    ],
    'cache_everything' => [
        'name' => 'Cache Everything (Production Boost)',
        'description' => 'Caches configuration, routes, and views for lightning fast performance.',
        'commands' => ['config:cache', 'route:cache', 'view:cache'],
        'color' => '#10b981',
    ],
    'cache_clear' => [
        'name' => 'Clear Application Cache (cache:clear)',
        'description' => 'Flushes Redis / File / Database application cache.',
        'commands' => ['cache:clear'],
        'color' => '#3b82f6',
    ],
    'config_clear' => [
        'name' => 'Clear Config Cache (config:clear)',
        'description' => 'Forces Laravel to re-read .env and config files.',
        'commands' => ['config:clear'],
        'color' => '#6366f1',
    ],
    'route_clear' => [
        'name' => 'Clear Route Cache (route:clear)',
        'description' => 'Re-registers all dynamic web & API routes.',
        'commands' => ['route:clear'],
        'color' => '#8b5cf6',
    ],
    'view_clear' => [
        'name' => 'Clear Compiled Views (view:clear)',
        'description' => 'Deletes cached Blade template files from storage.',
        'commands' => ['view:clear'],
        'color' => '#ec4899',
    ],
    'storage_link' => [
        'name' => 'Create Storage Symlink (storage:link)',
        'description' => 'Links storage/app/public to public/storage for uploaded files & images.',
        'commands' => ['storage:link'],
        'color' => '#06b6d4',
    ],
];

// CLI Execution Handling
if ($isCli) {
    global $argv;
    $actionKey = $argv[1] ?? 'optimize_clear';
    if ($actionKey === 'optimize:clear') $actionKey = 'optimize_clear';
    if ($actionKey === 'cache:clear') $actionKey = 'cache_clear';

    if (!isset($actions[$actionKey])) {
        echo "Available commands:\n";
        foreach ($actions as $k => $v) {
            echo "  php " . basename(__FILE__) . " {$k}  ({$v['name']})\n";
        }
        exit(1);
    }

    echo "\n=== Running {$actions[$actionKey]['name']} ===\n";
    foreach ($actions[$actionKey]['commands'] as $cmd) {
        echo "Executing: php artisan {$cmd}\n";
        Artisan::call($cmd);
        echo Artisan::output() . "\n";
    }
    echo "Done!\n\n";
    exit(0);
}

// Web Request Handling
$requestedAction = $_POST['action'] ?? $_GET['action'] ?? null;
$executionResults = [];

if ($requestedAction && isset($actions[$requestedAction])) {
    foreach ($actions[$requestedAction]['commands'] as $cmd) {
        try {
            $exitCode = Artisan::call($cmd);
            $rawOutput = trim(Artisan::output());
            $executionResults[] = [
                'command' => "php artisan {$cmd}",
                'exit_code' => $exitCode,
                'output' => $rawOutput ?: 'Completed successfully (no output)',
                'success' => ($exitCode === 0),
            ];
        } catch (\Throwable $e) {
            $executionResults[] = [
                'command' => "php artisan {$cmd}",
                'exit_code' => 1,
                'output' => "Error: " . $e->getMessage(),
                'success' => false,
            ];
        }
    }
}

// Check Directory Permissions for Diagnostics
$storagePath = storage_path();
$sessionsPath = storage_path('framework/sessions');
$cachePath = storage_path('framework/cache');
$bootstrapCachePath = app()->bootstrapPath('cache');

$middlewareFile = app_path('Http/Middleware/AdminTokenAuth.php');
$middlewareContent = file_exists($middlewareFile) ? file_get_contents($middlewareFile) : '';
$isSessionMiddlewareInstalled = str_contains($middlewareContent, "admin_id");

$authControllerFile = app_path('Http/Controllers/Admin/AuthController.php');
$authContent = file_exists($authControllerFile) ? file_get_contents($authControllerFile) : '';
$isSessionAuthInstalled = str_contains($authContent, "admin_id");

$adminsCount = 0;
$hasOtpColumn = false;
$adminEmails = 'N/A';
$adminWithTokenCount = 0;
try {
    if (\Illuminate\Support\Facades\Schema::hasTable('admins')) {
        $adminsCount = \App\Models\Admin::count();
        $hasOtpColumn = \Illuminate\Support\Facades\Schema::hasColumn('admins', 'otp');
        $adminEmails = \App\Models\Admin::pluck('email')->implode(', ');
        $adminWithTokenCount = \App\Models\Admin::whereNotNull('remember_token')->where('remember_token', '!=', '')->count();
    }
} catch (\Throwable $e) {
    $adminEmails = 'Error: ' . $e->getMessage();
}

$webRoutesContent = file_exists(base_path('routes/web.php')) ? file_get_contents(base_path('routes/web.php')) : '';
$hasAdminTokenInRoutes = str_contains($webRoutesContent, "'admin.token'") || str_contains($webRoutesContent, '"admin.token"');

// DB connection details
$dbName = config('database.connections.mysql.database');
$dbHost = config('database.connections.mysql.host');
$dbUser = config('database.connections.mysql.username');

// Token lookup check if query param or form provided
$tokenToCheck = $_POST['token_to_test'] ?? $_GET['check_token'] ?? $_GET['admin_token'] ?? null;
$tokenStatus = null;
if ($tokenToCheck) {
    $cleanToken = trim($tokenToCheck);
    $inCache = \Illuminate\Support\Facades\Cache::get('admin_token_'.$cleanToken);
    $inDb = \App\Models\Admin::where('remember_token', $cleanToken)->first();

    // Check actual token in DB for comparison
    $firstAdmin = \App\Models\Admin::first();
    $actualDbToken = $firstAdmin ? $firstAdmin->remember_token : null;
    $dbTokenPreview = $actualDbToken ? (substr($actualDbToken, 0, 12) . '...' . substr($actualDbToken, -12)) : 'NULL';

    $isAuthSuccess = false;
    if ($inDb) {
        \Illuminate\Support\Facades\Auth::guard('admin')->setUser($inDb);
        $isAuthSuccess = \Illuminate\Support\Facades\Auth::guard('admin')->check();
    }

    $tokenStatus = [
        'input_token' => $cleanToken,
        'cache_result' => $inCache ? "✅ Found in Cache (Admin ID: {$inCache})" : "❌ NOT FOUND in Cache",
        'db_result' => $inDb ? "✅ MATCHED in Database (Admin: {$inDb->email}, ID: {$inDb->id})" : "❌ NOT MATCHED in Database! (Current DB token is: {$dbTokenPreview})",
        'auth_guard' => $isAuthSuccess ? "✅ Auth::guard('admin') Authenticated Successfully!" : "❌ Auth Guard NOT Authenticated",
    ];
}

$diagnostics = [
    'Laravel Version' => app()->version(),
    'PHP Version' => PHP_VERSION,
    'Environment' => app()->environment(),
    'Base Path' => base_path(),
    'Connected MySQL DB' => "Database '{$dbName}' on {$dbHost} (User: {$dbUser})",
    'Routes File Config' => $hasAdminTokenInRoutes ? "✅ 'admin.token' registered in routes/web.php" : "❌ CRITICAL: 'admin.token' is MISSING in routes/web.php!",
    'AdminTokenAuth Code Status' => $isSessionMiddlewareInstalled ? '✅ NEW Code (Session-enabled)' : '❌ OLD Code (Session check missing!)',
    'AuthController Code Status' => $isSessionAuthInstalled ? '✅ NEW Code (Session-enabled)' : '❌ OLD Code (Session check missing!)',
    'Storage Path' => is_writable($storagePath) ? '✅ Writable' : '❌ NOT Writable (' . substr(sprintf('%o', fileperms($storagePath)), -4) . ')',
    'Sessions Path' => is_writable($sessionsPath) ? '✅ Writable' : '❌ NOT Writable',
    'Bootstrap Cache' => is_writable($bootstrapCachePath) ? '✅ Writable' : '❌ NOT Writable',
    'Admins Table in DB' => "Found {$adminsCount} admins ({$adminEmails})",
    'Admins with Active Token' => "{$adminWithTokenCount} of {$adminsCount} admins have token saved",
    'Admins Table OTP Column' => $hasOtpColumn ? '✅ Column exists' : '❌ Column missing (migration needed)',
];

?>
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Artisan Cache Manager - Worth Market</title>
    <style>
        :root {
            --bg: #090d16;
            --surface: #111827;
            --surface-border: #1f2937;
            --text-main: #f3f4f6;
            --text-muted: #9ca3af;
            --primary: #3b82f6;
            --success: #10b981;
            --warning: #f59e0b;
            --danger: #ef4444;
            --font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            background-color: var(--bg);
            color: var(--text-main);
            font-family: var(--font);
            line-height: 1.5;
            padding: 30px 16px;
        }
        .container {
            max-width: 960px;
            margin: 0 auto;
        }
        .header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: 16px;
            padding-bottom: 24px;
            border-bottom: 1px solid var(--surface-border);
            margin-bottom: 28px;
        }
        .title-group h1 {
            font-size: 1.5rem;
            font-weight: 700;
            color: #ffffff;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .title-group p {
            font-size: 0.875rem;
            color: var(--text-muted);
            margin-top: 4px;
        }
        .status-badge {
            background: #1e293b;
            border: 1px solid #334155;
            padding: 6px 14px;
            border-radius: 9999px;
            font-size: 0.8rem;
            color: #38bdf8;
            font-weight: 600;
        }
        .grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 16px;
            margin-bottom: 30px;
        }
        .card {
            background: var(--surface);
            border: 1px solid var(--surface-border);
            border-radius: 12px;
            padding: 20px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            transition: transform 0.15s ease, border-color 0.15s ease;
        }
        .card:hover {
            transform: translateY(-2px);
            border-color: #374151;
        }
        .card-header h3 {
            font-size: 1rem;
            font-weight: 600;
            color: #ffffff;
            margin-bottom: 6px;
        }
        .card-header p {
            font-size: 0.825rem;
            color: var(--text-muted);
            margin-bottom: 16px;
            min-height: 40px;
        }
        .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            padding: 10px 16px;
            border-radius: 8px;
            font-size: 0.875rem;
            font-weight: 600;
            cursor: pointer;
            border: none;
            transition: all 0.15s ease;
            color: #ffffff;
            text-decoration: none;
        }
        .btn:hover { opacity: 0.9; }
        .btn:active { transform: scale(0.98); }
        .btn-warning { background: linear-gradient(135deg, #f59e0b, #d97706); }
        .btn-success { background: linear-gradient(135deg, #10b981, #059669); }
        .btn-primary { background: linear-gradient(135deg, #3b82f6, #2563eb); }
        .btn-indigo  { background: linear-gradient(135deg, #6366f1, #4f46e5); }
        .btn-purple  { background: linear-gradient(135deg, #8b5cf6, #7c3aed); }
        .btn-pink    { background: linear-gradient(135deg, #ec4899, #db2777); }
        .btn-cyan    { background: linear-gradient(135deg, #06b6d4, #0891b2); }

        .console-box {
            background: #030712;
            border: 1px solid #1f2937;
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 30px;
        }
        .console-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 12px;
            font-size: 0.85rem;
            color: #9ca3af;
        }
        .console-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            display: inline-block;
            margin-right: 6px;
        }
        .console-dot.green { background: #10b981; }
        .console-output {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 0.85rem;
            color: #34d399;
            white-space: pre-wrap;
            word-break: break-all;
            background: #0b0f19;
            padding: 16px;
            border-radius: 8px;
            border: 1px solid #1e293b;
        }
        .console-output .command-line {
            color: #60a5fa;
            font-weight: 600;
            margin-bottom: 8px;
        }
        .diagnostics-panel {
            background: var(--surface);
            border: 1px solid var(--surface-border);
            border-radius: 12px;
            padding: 20px;
        }
        .diagnostics-panel h4 {
            font-size: 0.95rem;
            font-weight: 600;
            margin-bottom: 12px;
            color: #e5e7eb;
        }
        .diagnostics-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 0.85rem;
        }
        .diagnostics-table td {
            padding: 8px 12px;
            border-bottom: 1px solid #1f2937;
        }
        .diagnostics-table tr:last-child td { border-bottom: none; }
        .diagnostics-table td:first-child {
            color: var(--text-muted);
            width: 35%;
        }
    </style>
</head>
<body>
<div class="container">
    <div class="header">
        <div class="title-group">
            <h1>⚡ Laravel Artisan & Cache Console</h1>
            <p>One-click command executor for server caches, routes, config, and views.</p>
        </div>
        <div class="status-badge">
            Env: <?php echo htmlspecialchars(app()->environment()); ?> | PHP <?php echo PHP_VERSION; ?>
        </div>
    </div>

    <?php if (!empty($executionResults)): ?>
        <div class="console-box">
            <div class="console-header">
                <div>
                    <span class="console-dot green"></span>
                    <strong>Command Execution Result:</strong>
                </div>
                <div>Status: Completed</div>
            </div>
            <?php foreach ($executionResults as $res): ?>
                <div class="console-output">
                    <div class="command-line">$ <?php echo htmlspecialchars($res['command']); ?></div>
                    <div><?php echo htmlspecialchars($res['output']); ?></div>
                </div>
            <?php endforeach; ?>
        </div>
    <?php endif; ?>

    <!-- Token Authentication Tester -->
    <div class="console-box" style="border-color: #3b82f6; margin-bottom: 24px;">
        <div class="console-header">
            <div>
                <span class="console-dot" style="background: #3b82f6;"></span>
                <strong style="color: #60a5fa;">🔑 Instant Token & Database Match Tester</strong>
            </div>
        </div>
        <form method="POST" style="display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap;">
            <input type="text" name="token_to_test" placeholder="Paste admin token here (e.g. Fwrn9z4Tw...)" value="<?php echo htmlspecialchars($tokenToCheck ?? ''); ?>" style="flex: 1; min-width: 250px; background: #111827; border: 1px solid #374151; color: #fff; padding: 10px 14px; border-radius: 8px; font-family: monospace; font-size: 0.85rem;">
            <button type="submit" class="btn btn-primary" style="width: auto; padding: 10px 20px;">Verify Token in DB</button>
        </form>

        <?php if (!empty($tokenStatus)): ?>
            <div style="margin-top: 16px; background: #0b0f19; padding: 14px; border-radius: 8px; border: 1px solid #1e293b; font-family: monospace; font-size: 0.85rem;">
                <div style="color: #9ca3af; margin-bottom: 6px;">Testing Token: <span style="color: #f3f4f6;"><?php echo htmlspecialchars($tokenStatus['input_token']); ?></span></div>
                <div style="margin-bottom: 4px;"><?php echo $tokenStatus['db_result']; ?></div>
                <div style="margin-bottom: 4px;"><?php echo $tokenStatus['cache_result']; ?></div>
                <div><?php echo $tokenStatus['auth_guard']; ?></div>
            </div>
        <?php endif; ?>
    </div>

    <div class="grid">
        <!-- 1. Optimize Clear (Main Recommended Action) -->
        <div class="card" style="border-color: #f59e0b;">
            <div class="card-header">
                <h3>⚡ Clear All Caches (Recommended)</h3>
                <p>Runs <code>php artisan optimize:clear</code>. Flushes config, application cache, routes, views, and compiled classes.</p>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="optimize_clear">
                <button type="submit" class="btn btn-warning">Execute optimize:clear</button>
            </form>
        </div>

        <!-- 2. Cache Everything -->
        <div class="card" style="border-color: #10b981;">
            <div class="card-header">
                <h3>🚀 Cache Everything (Production)</h3>
                <p>Runs <code>config:cache</code>, <code>route:cache</code>, and <code>view:cache</code> for highest production response speed.</p>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="cache_everything">
                <button type="submit" class="btn btn-success">Cache Everything</button>
            </form>
        </div>

        <!-- 3. Config Clear -->
        <div class="card">
            <div class="card-header">
                <h3>📝 Clear Config Cache</h3>
                <p>Runs <code>config:clear</code>. Forces Laravel to immediately reload modifications from the <code>.env</code> file.</p>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="config_clear">
                <button type="submit" class="btn btn-indigo">Clear Config Cache</button>
            </form>
        </div>

        <!-- 4. Route Clear -->
        <div class="card">
            <div class="card-header">
                <h3>🛣️ Clear Route Cache</h3>
                <p>Runs <code>route:clear</code>. Re-compiles all dynamic endpoints including Admin and Client portal APIs.</p>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="route_clear">
                <button type="submit" class="btn btn-purple">Clear Route Cache</button>
            </form>
        </div>

        <!-- 5. App Cache Clear -->
        <div class="card">
            <div class="card-header">
                <h3>🗄️ Clear App Cache</h3>
                <p>Runs <code>cache:clear</code>. Purges stored keys, tokens, session caches, and transient records.</p>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="cache_clear">
                <button type="submit" class="btn btn-primary">Clear App Cache</button>
            </form>
        </div>

        <!-- 6. View Clear -->
        <div class="card">
            <div class="card-header">
                <h3>🎨 Clear Blade Views</h3>
                <p>Runs <code>view:clear</code>. Deletes compiled Blade templates from <code>storage/framework/views</code>.</p>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="view_clear">
                <button type="submit" class="btn btn-pink">Clear Blade Views</button>
            </form>
        </div>

        <!-- 7. Storage Link -->
        <div class="card">
            <div class="card-header">
                <h3>🔗 Storage Link</h3>
                <p>Runs <code>storage:link</code>. Creates symlink between <code>public/storage</code> and <code>storage/app/public</code>.</p>
            </div>
            <form method="POST">
                <input type="hidden" name="action" value="storage_link">
                <button type="submit" class="btn btn-cyan">Run storage:link</button>
            </form>
        </div>
    </div>

    <!-- Diagnostic Information -->
    <div class="diagnostics-panel">
        <h4>🔍 Server & Environment Diagnostics</h4>
        <table class="diagnostics-table">
            <?php foreach ($diagnostics as $key => $val): ?>
                <tr>
                    <td><?php echo htmlspecialchars($key); ?></td>
                    <td><strong><?php echo htmlspecialchars($val); ?></strong></td>
                </tr>
            <?php endforeach; ?>
        </table>
    </div>
</div>
</body>
</html>
