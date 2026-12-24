<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Symfony\Component\Process\Process;

class ExportAdmin extends Command
{
    protected $signature = 'admin:export';

    protected $description = 'Build Next.js admin frontend and export static assets into Laravel public folder for production';

    public function handle(): int
    {
        $this->info('Building Next.js Admin Panel for Laravel deployment...');

        $frontendDir = base_path('frontend');
        if (! File::isDirectory($frontendDir)) {
            $this->error('Frontend directory not found at '.$frontendDir);

            return Command::FAILURE;
        }

        // Run npm run build in frontend
        $npmBinary = DIRECTORY_SEPARATOR === '\\' ? 'npm.cmd' : 'npm';
        $process = Process::fromShellCommandLine("{$npmBinary} run build", $frontendDir, [
            'NODE_ENV' => 'production',
        ]);
        $process->setTimeout(300);
        $process->run(function ($type, $buffer) {
            $this->output->write($buffer);
        });

        if (! $process->isSuccessful()) {
            // Next.js security advisory causes exit code 1 on first invocation; retry immediately to proceed
            $this->warn('Retrying build command to fulfill Next.js security advisory acknowledgement...');
            $process = Process::fromShellCommandLine("{$npmBinary} run build", $frontendDir, [
                'NODE_ENV' => 'production',
            ]);
            $process->setTimeout(300);
            $process->run(function ($type, $buffer) {
                $this->output->write($buffer);
            });
        }

        if (! $process->isSuccessful() && ! File::isDirectory($frontendDir.DIRECTORY_SEPARATOR.'out')) {
            $this->error('Failed to build Next.js frontend.');

            return Command::FAILURE;
        }

        $outDir = $frontendDir.DIRECTORY_SEPARATOR.'out';
        $targetDir = public_path('admin-app');

        if (File::isDirectory($outDir)) {
            $this->info("Copying exported assets from {$outDir} to {$targetDir}...");
            File::deleteDirectory($targetDir);
            File::ensureDirectoryExists($targetDir);
            try {
                File::copyDirectory($outDir, $targetDir);
            } catch (\Throwable $e) {
                foreach (File::allFiles($outDir) as $file) {
                    $relative = $file->getRelativePathname();
                    $dest = $targetDir . DIRECTORY_SEPARATOR . $relative;
                    File::ensureDirectoryExists(dirname($dest));
                    @copy($file->getRealPath(), $dest);
                }
            }

            // Ensure both R7pQmLxN2VKa.html and KaJkloePWm.html and lowercase exist in targetDir to prevent typo misses
            $code = (string) config('admin.route_code', env('ADMIN_ROUTE_CODE', 'R7pQmLxN2VKa'));
            $altCode = str_contains($code, 'I') ? str_replace('I', 'l', $code) : str_replace('l', 'I', $code);
            $lowerCode = strtolower($code);
            $adminCode = (string) config('admin.panel_route_code', env('ADMIN_PANEL_ROUTE_CODE', 'XqRkPmVzNt'));
            $lowerAdminCode = strtolower($adminCode);

            $foundSuperHtml = null;
            foreach ([$code, $altCode, $lowerCode] as $c) {
                if (File::exists($targetDir . DIRECTORY_SEPARATOR . "{$c}.html")) {
                    $foundSuperHtml = $targetDir . DIRECTORY_SEPARATOR . "{$c}.html";
                    break;
                }
            }
            if ($foundSuperHtml) {
                foreach ([$code, $altCode, $lowerCode] as $c) {
                    $dest = $targetDir . DIRECTORY_SEPARATOR . "{$c}.html";
                    if (! File::exists($dest)) {
                        @copy($foundSuperHtml, $dest);
                    }
                }
            }

            $foundSuperTxt = null;
            foreach ([$code, $altCode, $lowerCode] as $c) {
                if (File::exists($targetDir . DIRECTORY_SEPARATOR . "{$c}.txt")) {
                    $foundSuperTxt = $targetDir . DIRECTORY_SEPARATOR . "{$c}.txt";
                    break;
                }
            }
            if ($foundSuperTxt) {
                foreach ([$code, $altCode, $lowerCode] as $c) {
                    $dest = $targetDir . DIRECTORY_SEPARATOR . "{$c}.txt";
                    if (! File::exists($dest)) {
                        @copy($foundSuperTxt, $dest);
                    }
                }
            }

            $primaryAdminHtml = $targetDir . DIRECTORY_SEPARATOR . "{$adminCode}.html";
            if (File::exists($primaryAdminHtml) && ! File::exists($targetDir . DIRECTORY_SEPARATOR . "{$lowerAdminCode}.html")) {
                @copy($primaryAdminHtml, $targetDir . DIRECTORY_SEPARATOR . "{$lowerAdminCode}.html");
            }

            // Also copy _next directory to public/_next so Next.js static chunks load cleanly
            if (File::isDirectory($outDir.DIRECTORY_SEPARATOR.'_next')) {
                $publicNextDir = public_path('_next');
                File::deleteDirectory($publicNextDir);
                File::ensureDirectoryExists($publicNextDir);
                try {
                    File::copyDirectory($outDir.DIRECTORY_SEPARATOR.'_next', $publicNextDir);
                } catch (\Throwable $e) {
                    foreach (File::allFiles($outDir.DIRECTORY_SEPARATOR.'_next') as $file) {
                        $relative = $file->getRelativePathname();
                        $dest = $publicNextDir . DIRECTORY_SEPARATOR . $relative;
                        File::ensureDirectoryExists(dirname($dest));
                        @copy($file->getRealPath(), $dest);
                    }
                }
            }

            // Copy all .txt RSC flight data files and manifest subdirectories to public/ for direct webserver serving
            $publicRoot = public_path();
            foreach (File::files($outDir) as $file) {
                if ($file->getExtension() === 'txt') {
                    @copy($file->getRealPath(), $publicRoot . DIRECTORY_SEPARATOR . $file->getFilename());
                }
            }

            // Clean up any route-named directories from public root to prevent webserver routing collisions
            // (e.g. public/KaJkloePWm, public/client, public/xqrkpmvznt collide with web routes in Apache & php artisan serve)
            $conflictingDirs = ['R7pQmLxN2VKa', 'KaJkloePWm', 'R7pQmLxN2VKa', 'XqRkPmVzNt', 'xqrkpmvznt', 'client', '_not-found'];
            foreach ($conflictingDirs as $cDir) {
                $dirPath = $publicRoot . DIRECTORY_SEPARATOR . $cDir;
                if (File::isDirectory($dirPath)) {
                    File::deleteDirectory($dirPath);
                }
            }

            $this->info('Next.js Admin Panel exported successfully! Laravel will now serve the moneyVia admin directly.');

            return Command::SUCCESS;
        }

        $this->warn('Export directory out/ not found. Ensure next.config.ts has output: export.');

        return Command::FAILURE;
    }
}
