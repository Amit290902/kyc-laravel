<?php

namespace App\Services;

use App\Models\MitcProfile;
use App\Models\Setting;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class MitcAgreementPdfService
{
    /**
     * Generate MITC Compliance Agreement PDF, save it into the public storage folder ('agreements/'),
     * update the mitc_profile.agreement_document database record, and return file details and download URLs.
     *
     * @param MitcProfile $profile
     * @param bool $forceRegenerate
     * @return array{
     *     file_name: string,
     *     relative_path: string,
     *     storage_path: string,
     *     download_url: string,
     *     file_url: string,
     *     size_bytes: int
     * }
     */
    public function generateAndSave(MitcProfile $profile, bool $forceRegenerate = false): array
    {
        try {
            if ($profile->exists) {
                $profile->loadMissing('user');
            }
        } catch (\Throwable $e) {
            // Ignore database relation loading failure if user relation is not accessible
        }

        $applicantName = $profile->full_name ?: ($profile->user?->name ?: 'Client');
        $cleanName = preg_replace('/[^A-Za-z0-9_-]/', '_', $applicantName);
        $fileName = 'MITC_Agreement_' . $cleanName . '_' . $profile->id . '.pdf';
        $relativePath = 'agreements/' . $fileName;

        // Ensure agreements directory exists on public disk
        if (! Storage::disk('public')->exists('agreements')) {
            Storage::disk('public')->makeDirectory('agreements');
        }

        // Return already saved agreement if present, valid (not a broken dummy fallback), and regeneration not forced
        if (! $forceRegenerate && Storage::disk('public')->exists($relativePath)) {
            $storagePath = Storage::disk('public')->path($relativePath);
            $isValidAgreement = false;
            if (file_exists($storagePath)) {
                $size = filesize($storagePath);
                // Valid PDF must be at least 4KB and NOT contain the dummy single-line marker
                if ($size > 4000) {
                    $templatePath = resource_path('views/pdf/mitc-agreement.blade.php');
                    $templateMtime = file_exists($templatePath) ? filemtime($templatePath) : 0;
                    // If template was updated more recently than cached PDF, invalidate to regenerate with new layout
                    if (filemtime($storagePath) >= $templateMtime) {
                        $head = @file_get_contents($storagePath, false, null, 0, 1024);
                        if ($head && ! str_contains($head, 'Length 55>>stream') && ! str_contains($head, '(MITC Compliance Agreement - ')) {
                            $isValidAgreement = true;
                        }
                    }
                }
            }

            if ($isValidAgreement) {
                $this->syncToPublicStorage($relativePath);
                $publicUrl = url('storage/' . $relativePath);

                if ($profile->exists && $profile->agreement_document !== $relativePath) {
                    $profile->forceFill(['agreement_document' => $relativePath])->save();
                }

                return [
                    'file_name' => $fileName,
                    'relative_path' => $relativePath,
                    'storage_path' => $storagePath,
                    'download_url' => $publicUrl,
                    'file_url' => $publicUrl,
                    'size_bytes' => (int) filesize($storagePath),
                    'pdf_binary' => @file_get_contents($storagePath) ?: null,
                ];
            } else {
                // Remove stale or corrupted dummy PDF
                @unlink($storagePath);
                @unlink(public_path('storage/' . $relativePath));
            }
        }

        @ini_set('memory_limit', '512M');
        @set_time_limit(180);

        $fontsDir = storage_path('fonts');
        if (! is_dir($fontsDir)) {
            @mkdir($fontsDir, 0775, true);
        }
        $cacheDir = storage_path('framework/cache');
        if (! is_dir($cacheDir)) {
            @mkdir($cacheDir, 0775, true);
        }

        // 1. Resolve Brand Name & Logo Base64 (downscaled for high performance)
        $brandName = Setting::get('site_name') ?: Setting::get('company_name', 'Worth Market Research');
        $logoBase64 = $this->resolveLogoBase64();

        // 2. Resolve Specimen Signature Base64 (downscaled for high performance)
        $sigBase64 = $this->resolveSignatureBase64($profile);

        // 3. Render HTML for PDF compilation (complete statutory clauses, particulars & signature)
        $pdfHtml = view('pdf.mitc-agreement', [
            'profile' => $profile,
            'brandName' => $brandName,
            'logoBase64' => $logoBase64,
            'sigBase64' => $sigBase64,
            'isPdf' => true,
        ])->render();

        $pdfBinary = null;

        if (class_exists(Pdf::class)) {
            $resolvedPublicPath = is_dir(public_path())
                ? public_path()
                : (is_dir(base_path('../public_html')) ? base_path('../public_html') : base_path());
            if (! is_dir(public_path())) {
                app()->instance('path.public', $resolvedPublicPath);
            }
            config(['dompdf.public_path' => $resolvedPublicPath]);
            app()->forgetInstance('dompdf.wrapper');
            app()->forgetInstance('dompdf');

            try {
                $pdf = Pdf::loadHTML($pdfHtml);
                $pdf->setPaper('a4', 'portrait');
                $pdf->setOptions([
                    'isHtml5ParserEnabled' => true,
                    'isRemoteEnabled' => false,
                    'fontDir' => $fontsDir,
                    'fontCache' => $fontsDir,
                    'tempDir' => $cacheDir,
                    'chroot' => [$resolvedPublicPath, storage_path(), base_path()],
                    'defaultFont' => 'Helvetica',
                    'dpi' => 96,
                ]);
                $pdfBinary = $pdf->output();
            } catch (\Throwable $e) {
                Log::warning('DomPDF generation exception: ' . $e->getMessage());
                // Fallback attempt: compile full agreement with pure clean HTML without images
                try {
                    $cleanHtml = preg_replace('/<img[^>]+>/i', '', $pdfHtml);
                    $pdf = Pdf::loadHTML($cleanHtml);
                    $pdf->setPaper('a4', 'portrait');
                    $pdf->setOptions([
                        'isHtml5ParserEnabled' => true,
                        'isRemoteEnabled' => false,
                        'fontDir' => $fontsDir,
                        'fontCache' => $fontsDir,
                        'tempDir' => $cacheDir,
                        'defaultFont' => 'Helvetica',
                        'dpi' => 96,
                    ]);
                    $pdfBinary = $pdf->output();
                } catch (\Throwable $e2) {
                    Log::error('DomPDF fallback exception: ' . $e2->getMessage());
                }
            }
        }

        // 4. Save into public storage folder ('agreements/')
        if ($pdfBinary) {
            Storage::disk('public')->put($relativePath, $pdfBinary);
            $this->syncToPublicStorage($relativePath, $pdfBinary);
            Log::info("MITC Agreement PDF generated and stored at: {$relativePath} for client {$applicantName} (Profile #{$profile->id})");
        } else {
            Log::error("MITC Agreement PDF binary was empty and NOT saved for Profile #{$profile->id}");
        }

        // 5. Update database record
        if ($profile->exists) {
            $profile->forceFill([
                'agreement_document' => $relativePath,
            ])->save();
        }

        $storagePath = Storage::disk('public')->path($relativePath);
        $publicUrl = url('storage/' . $relativePath);

        return [
            'file_name' => $fileName,
            'relative_path' => $relativePath,
            'storage_path' => $storagePath,
            'download_url' => $publicUrl,
            'file_url' => $publicUrl,
            'size_bytes' => strlen((string) $pdfBinary),
            'pdf_binary' => $pdfBinary,
        ];
    }

    /**
     * Mirror agreement file to public/storage/agreements to ensure direct HTTP accessibility.
     */
    private function syncToPublicStorage(string $relativePath, ?string $content = null): void
    {
        try {
            $targets = [public_path('storage/' . $relativePath)];
            $publicHtml = base_path('../public_html');
            if (is_dir($publicHtml)) {
                $targets[] = $publicHtml . '/storage/' . $relativePath;
            }

            $src = Storage::disk('public')->path($relativePath);
            foreach ($targets as $target) {
                $dir = dirname($target);
                if (! file_exists($dir)) {
                    @mkdir($dir, 0777, true);
                }
                if ($content !== null) {
                    @file_put_contents($target, $content);
                } elseif (file_exists($src) && (! file_exists($target) || filesize($target) !== filesize($src))) {
                    @copy($src, $target);
                }
            }
        } catch (\Throwable $e) {
            Log::warning("Could not sync {$relativePath} to public/storage: " . $e->getMessage());
        }
    }

    /**
     * Resolve the super admin configured logo from settings table or branding assets as Base64.
     */
    public function resolveLogoBase64(): ?string
    {
        $logoCandidates = [
            Setting::get('site_logo'),
            Setting::get('logo'),
            Setting::get('admin_logo'),
            Setting::get('site_logo_transparent'),
            'branding/site_logo.png',
            'branding/logo.png',
            'worthmarket-logo-transparent.webp',
            'client-logo.png',
            'sidebar-logo.png',
            'logo.png',
            'admin-logo-white.png',
        ];

        foreach ($logoCandidates as $cand) {
            if (!$cand || !is_string($cand)) {
                continue;
            }

            if (str_starts_with($cand, 'data:image/')) {
                return $cand;
            }

            $cleaned = preg_replace('#^https?://[^/]+/#', '', $cand);
            $cleaned = ltrim($cleaned, '/');
            $noStorage = preg_replace('#^storage/#', '', $cleaned);
            $basename = basename($cleaned);

            $testPaths = array_unique(array_filter([
                $cand,
                public_path($cleaned),
                public_path($noStorage),
                public_path('branding/' . $basename),
                public_path($basename),
                public_path('branding/' . $cleaned),
                Storage::disk('public')->path($noStorage),
                Storage::disk('public')->path($cleaned),
                Storage::disk('public')->path('branding/' . $basename),
            ]));

            foreach ($testPaths as $path) {
                if ($path && is_string($path) && file_exists($path) && !is_dir($path)) {
                    $base64 = $this->imageFileToBase64Png($path, 400, 140);
                    if ($base64) {
                        return $base64;
                    }
                }
            }
        }

        // Fallback: look in public/branding directory for most recently uploaded logo
        $brandingDir = public_path('branding');
        if (is_dir($brandingDir)) {
            $files = glob($brandingDir . DIRECTORY_SEPARATOR . '{site_logo_*,admin_logo_*,logo.*}', GLOB_BRACE);
            if (!empty($files)) {
                usort($files, fn($a, $b) => filemtime($b) <=> filemtime($a));
                foreach ($files as $file) {
                    if (file_exists($file) && !is_dir($file)) {
                        $base64 = $this->imageFileToBase64Png($file, 400, 140);
                        if ($base64) {
                            return $base64;
                        }
                    }
                }
            }
        }

        return null;
    }

    /**
     * Resolve specimen signature as Base64 for PDF and browser preview.
     */
    public function resolveSignatureBase64(MitcProfile $profile): ?string
    {
        if (!$profile->signature_image || !is_string($profile->signature_image)) {
            return null;
        }

        if (str_starts_with($profile->signature_image, 'data:image/')) {
            return $profile->signature_image;
        }

        $sig = $profile->signature_image;
        $cleaned = preg_replace('#^https?://[^/]+/#', '', $sig);
        $cleaned = ltrim($cleaned, '/');
        $noStorage = preg_replace('#^storage/#', '', $cleaned);
        $basename = basename($cleaned);

        $testPaths = array_unique(array_filter([
            Storage::disk('local')->path($sig),
            Storage::disk('public')->path($sig),
            Storage::disk('public')->path($noStorage),
            Storage::disk('public')->path('signatures/' . $basename),
            public_path($sig),
            public_path($cleaned),
            public_path($noStorage),
            public_path('storage/' . $noStorage),
        ]));

        foreach ($testPaths as $path) {
            if ($path && is_string($path) && file_exists($path) && !is_dir($path)) {
                $base64 = $this->imageFileToBase64Png($path, 360, 120);
                if ($base64) {
                    return $base64;
                }
            }
        }

        return null;
    }

    /**
     * Convert an image file to Base64, guaranteeing PNG/JPEG format and safe dimensions for DomPDF compatibility.
     */
    protected function imageFileToBase64Png(string $path, int $maxWidth = 500, int $maxHeight = 200): ?string
    {
        try {
            if (!file_exists($path) || filesize($path) === 0) {
                return null;
            }

            $info = @getimagesize($path);
            $mime = $info['mime'] ?? (mime_content_type($path) ?: 'image/png');

            // If GD is available, downscale large images and convert WebP to PNG
            if (extension_loaded('gd') && function_exists('imagecreatetruecolor')) {
                $srcImg = null;
                if ($mime === 'image/webp' && function_exists('imagecreatefromwebp')) {
                    $srcImg = @imagecreatefromwebp($path);
                } elseif ($mime === 'image/jpeg' || $mime === 'image/jpg') {
                    $srcImg = @imagecreatefromjpeg($path);
                } elseif ($mime === 'image/png') {
                    $srcImg = @imagecreatefrompng($path);
                }

                if ($srcImg) {
                    $width = imagesx($srcImg);
                    $height = imagesy($srcImg);

                    $scale = min(1.0, $maxWidth / max(1, $width), $maxHeight / max(1, $height));

                    if ($scale < 1.0 || $mime === 'image/webp') {
                        $newW = max(1, (int) round($width * $scale));
                        $newH = max(1, (int) round($height * $scale));
                        $dst = imagecreatetruecolor($newW, $newH);
                        imagealphablending($dst, false);
                        imagesavealpha($dst, true);
                        $transparent = imagecolorallocatealpha($dst, 255, 255, 255, 127);
                        imagefilledrectangle($dst, 0, 0, $newW, $newH, $transparent);
                        imagecopyresampled($dst, $srcImg, 0, 0, 0, 0, $newW, $newH, $width, $height);

                        ob_start();
                        imagepng($dst, null, 7);
                        $pngBytes = ob_get_clean();
                        imagedestroy($dst);
                        imagedestroy($srcImg);

                        if (!empty($pngBytes)) {
                            return 'data:image/png;base64,' . base64_encode($pngBytes);
                        }
                    } else {
                        imagedestroy($srcImg);
                    }
                }
            }

            $bytes = @file_get_contents($path);
            if ($bytes !== false) {
                return 'data:' . $mime . ';base64,' . base64_encode($bytes);
            }
        } catch (\Throwable $e) {
            Log::warning('imageFileToBase64Png error: ' . $e->getMessage());
        }

        return null;
    }
}
