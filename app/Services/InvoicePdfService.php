<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\Setting;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class InvoicePdfService
{
    /**
     * Generate or retrieve Invoice PDF, save to public storage, and return file details.
     */
    public function generateAndSave(Invoice $invoice, bool $forceRegenerate = false): array
    {
        $invoice->loadMissing(['user.kycProfile', 'service', 'pricing']);

        $cleanInvNo = preg_replace('/[^A-Za-z0-9_-]/', '_', $invoice->invoice_number);
        $fileName = 'Invoice_' . $cleanInvNo . '.pdf';
        $relativePath = 'invoices/' . $fileName;

        if (! Storage::disk('public')->exists('invoices')) {
            Storage::disk('public')->makeDirectory('invoices');
        }

        // Return cached file if valid and not forcing regeneration
        if (! $forceRegenerate && Storage::disk('public')->exists($relativePath)) {
            $storagePath = Storage::disk('public')->path($relativePath);
            if (file_exists($storagePath) && filesize($storagePath) > 5000) {
                $this->syncToPublicStorage($relativePath);
                $publicUrl = url('storage/' . $relativePath);

                if ($invoice->pdf_file_path !== $relativePath) {
                    $invoice->update(['pdf_file_path' => $relativePath]);
                }

                return [
                    'success' => true,
                    'file_name' => $fileName,
                    'relative_path' => $relativePath,
                    'storage_path' => $storagePath,
                    'download_url' => $publicUrl,
                    'file_url' => $publicUrl,
                    'size_bytes' => (int) filesize($storagePath),
                ];
            } else {
                // Remove stale or corrupted dummy PDF
                @unlink($storagePath);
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

        $companyDetails = $this->getCompanyDetails();
        $brandName = $companyDetails['name'];
        $logoBase64 = $this->resolveLogoBase64();
        $signatureBase64 = $this->resolveSignatureBase64();

        $html = view('pdf.invoice', [
            'invoice' => $invoice,
            'user' => $invoice->user,
            'kyc' => $invoice->user?->kycProfile,
            'brandName' => $brandName,
            'logoBase64' => $logoBase64,
            'signatureBase64' => $signatureBase64,
            'company' => $companyDetails,
            'isPdf' => true,
            'printableMode' => false,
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

            try {
                $pdf = Pdf::loadHTML($html);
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
                Log::warning('DomPDF invoice generation exception: ' . $e->getMessage());
                try {
                    $cleanHtml = preg_replace('/<img[^>]+>/i', '', $html);
                    $pdf = Pdf::loadHTML($cleanHtml);
                    $pdf->setPaper('a4', 'portrait');
                    $pdf->setOptions([
                        'isHtml5ParserEnabled' => true,
                        'isRemoteEnabled' => false,
                        'fontDir' => $fontsDir,
                        'fontCache' => $fontsDir,
                        'tempDir' => $cacheDir,
                        'defaultFont' => 'Helvetica',
                    ]);
                    $pdfBinary = $pdf->output();
                } catch (\Throwable $e2) {
                    Log::error('DomPDF fallback exception: ' . $e2->getMessage());
                }
            }
        }

        $isValidPdf = ! empty($pdfBinary) && strlen($pdfBinary) > 4000 && str_starts_with($pdfBinary, '%PDF');

        if (! $isValidPdf) {
            Log::warning("DomPDF could not generate valid PDF for invoice {$invoice->invoice_number}. Falling back to printable HTML view.");
            return [
                'success' => false,
                'file_name' => $fileName,
                'relative_path' => null,
                'storage_path' => null,
                'download_url' => null,
                'file_url' => null,
                'size_bytes' => 0,
                'html_fallback' => true,
            ];
        }

        Storage::disk('public')->put($relativePath, $pdfBinary);
        $this->syncToPublicStorage($relativePath, $pdfBinary);

        $storagePath = Storage::disk('public')->path($relativePath);
        $publicUrl = url('storage/' . $relativePath);

        $invoice->update(['pdf_file_path' => $relativePath]);

        return [
            'success' => true,
            'file_name' => $fileName,
            'relative_path' => $relativePath,
            'storage_path' => $storagePath,
            'download_url' => $publicUrl,
            'file_url' => $publicUrl,
            'size_bytes' => strlen($pdfBinary),
        ];
    }

    /**
     * Render HTML string for browser modal preview (exact identical layout).
     */
    public function renderHtmlPreview(Invoice $invoice, bool $printableMode = false): string
    {
        $invoice->loadMissing(['user.kycProfile', 'service', 'pricing']);

        $companyDetails = $this->getCompanyDetails();
        $brandName = $companyDetails['name'];
        $logoBase64 = $this->resolveLogoBase64();
        $signatureBase64 = $this->resolveSignatureBase64();

        return view('pdf.invoice', [
            'invoice' => $invoice,
            'user' => $invoice->user,
            'kyc' => $invoice->user?->kycProfile,
            'brandName' => $brandName,
            'logoBase64' => $logoBase64,
            'signatureBase64' => $signatureBase64,
            'company' => $companyDetails,
            'isPdf' => false,
            'printableMode' => $printableMode,
        ])->render();
    }

    /**
     * Resolve dynamic company & invoice settings for PDF, HTML preview, and API responses.
     */
    public function getCompanyDetails(): array
    {
        $brandName = trim((string) (Setting::get('invoice_company_name') ?: (Setting::get('site_name') ?: Setting::get('company_name', 'Worth Market Research'))));
        $sebiReg = trim((string) (Setting::get('invoice_sebi_reg_no') ?: Setting::get('sebi_reg_number', Setting::get('sebi_reg_no', Setting::get('sebi_registration_no', 'N/A')))));
        $defaultTerms = "1. Advisory fee once paid is non-refundable in accordance with SEBI compliance and statutory service terms.\n2. Service commences from the designated activation start date and remains valid until the recorded expiry date.\n3. This is a computer-generated tax invoice issued by {$brandName}.";
        $defaultNotice = 'Investment in securities market are subject to market risks. Read all the related documents carefully before investing. Registration granted by SEBI and certification from NISM in no way guarantee performance of the intermediary or provide any assurance of returns to investors.';

        return [
            'name' => $brandName ?: 'Worth Market Research',
            'sebi_reg_no' => $sebiReg ?: 'N/A',
            'gstin' => trim((string) Setting::get('company_gstin', '')),
            'pan' => trim((string) Setting::get('company_pan', '')),
            'email' => trim((string) (Setting::get('invoice_email') ?: Setting::get('contact_email', ''))),
            'phone' => trim((string) (Setting::get('invoice_phone') ?: Setting::get('contact_phone', ''))),
            'address' => trim((string) (Setting::get('invoice_address') ?: Setting::get('company_address', ''))),
            'category' => trim((string) (Setting::get('invoice_category') ?: 'Financial Market Research & Advisory Services')),
            'sac_code' => trim((string) (Setting::get('invoice_sac_code') ?: '998311')),
            'sac_description' => trim((string) (Setting::get('invoice_sac_description') ?: 'Market Research & Advisory')),
            'state' => trim((string) (Setting::get('invoice_state') ?: 'Madhya Pradesh')),
            'state_code' => trim((string) (Setting::get('invoice_state_code') ?: '23')),
            'compliance_notice' => trim((string) (Setting::get('invoice_compliance_notice') ?: $defaultNotice)),
            'terms' => trim((string) (Setting::get('invoice_terms') ?: $defaultTerms)),
            'signatory_label' => trim((string) (Setting::get('invoice_signatory_label') ?: 'Authorized Signatory')),
            'signature_url' => Setting::get('invoice_signature') ? url((string) Setting::get('invoice_signature')) : null,
        ];
    }

    /**
     * Resolve Base64 PNG signature for PDF and preview.
     */
    public function resolveSignatureBase64(): ?string
    {
        $sig = Setting::get('invoice_signature');
        if (! $sig || ! is_string($sig)) {
            return null;
        }

        return $this->resolveImageCandidatesBase64([$sig]);
    }

    /**
     * Resolve Base64 PNG logo for PDF and preview.
     */
    public function resolveLogoBase64(): ?string
    {
        $candidates = [
            Setting::get('site_logo'),
            Setting::get('logo'),
            Setting::get('company_logo'),
            Setting::get('header_logo'),
            'admin-logo-white.png',
            'client-logo.png',
            'logo.png',
            'images/logo.png',
        ];

        $resolved = $this->resolveImageCandidatesBase64($candidates);
        if ($resolved) {
            return $resolved;
        }

        // Fallback: look in public/branding
        $brandingDir = public_path('branding');
        if (is_dir($brandingDir)) {
            $files = glob($brandingDir . DIRECTORY_SEPARATOR . '{site_logo_*,admin_logo_*,logo.*}', GLOB_BRACE);
            if (! empty($files)) {
                usort($files, fn ($a, $b) => filemtime($b) <=> filemtime($a));
                foreach ($files as $file) {
                    if (file_exists($file) && ! is_dir($file)) {
                        $base64 = $this->imageFileToBase64Png($file);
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
     * Resolve an ordered list of image path/URL candidates into a Base64 data URI.
     */
    protected function resolveImageCandidatesBase64(array $candidates): ?string
    {
        foreach ($candidates as $cand) {
            if (! $cand || ! is_string($cand)) {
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
                Storage::disk('public')->path($noStorage),
                Storage::disk('public')->path($cleaned),
            ]));

            foreach ($testPaths as $path) {
                if ($path && is_string($path) && file_exists($path) && ! is_dir($path)) {
                    $base64 = $this->imageFileToBase64Png($path);
                    if ($base64) {
                        return $base64;
                    }
                }
            }
        }

        return null;
    }

    protected function imageFileToBase64Png(string $absolutePath): ?string
    {
        try {
            if (! file_exists($absolutePath) || is_dir($absolutePath)) {
                return null;
            }

            $raw = @file_get_contents($absolutePath);
            if (! $raw || strlen($raw) < 8) {
                return null;
            }

            // Downscale large logos via GD so DomPDF won't exceed memory limits on cPanel
            if (extension_loaded('gd') && function_exists('imagecreatefromstring')) {
                $im = @imagecreatefromstring($raw);
                if ($im) {
                    $width = imagesx($im);
                    $height = imagesy($im);
                    $maxWidth = 320;
                    $maxHeight = 90;

                    if ($width > $maxWidth || $height > $maxHeight) {
                        $ratio = min($maxWidth / $width, $maxHeight / $height);
                        $newW = (int) max(1, round($width * $ratio));
                        $newH = (int) max(1, round($height * $ratio));

                        $canvas = imagecreatetruecolor($newW, $newH);
                        imagealphablending($canvas, false);
                        imagesavealpha($canvas, true);
                        $transparent = imagecolorallocatealpha($canvas, 255, 255, 255, 127);
                        imagefilledrectangle($canvas, 0, 0, $newW, $newH, $transparent);

                        imagecopyresampled($canvas, $im, 0, 0, 0, 0, $newW, $newH, $width, $height);
                        imagedestroy($im);
                        $im = $canvas;
                    }

                    ob_start();
                    imagepng($im, null, 7);
                    $pngData = ob_get_clean();
                    imagedestroy($im);

                    if ($pngData) {
                        return 'data:image/png;base64,' . base64_encode($pngData);
                    }
                }
            }

            $ext = strtolower(pathinfo($absolutePath, PATHINFO_EXTENSION));
            $mime = match ($ext) {
                'jpg', 'jpeg' => 'image/jpeg',
                'gif' => 'image/gif',
                'webp' => 'image/webp',
                'svg' => 'image/svg+xml',
                default => 'image/png',
            };

            return 'data:' . $mime . ';base64,' . base64_encode($raw);
        } catch (\Throwable $e) {
            return null;
        }
    }

    protected function syncToPublicStorage(string $relativePath, ?string $binary = null): void
    {
        try {
            $dest = public_path('storage/' . $relativePath);
            $dir = dirname($dest);
            if (! is_dir($dir)) {
                @mkdir($dir, 0755, true);
            }
            if ($binary !== null) {
                @file_put_contents($dest, $binary);
            } else {
                $src = Storage::disk('public')->path($relativePath);
                if (file_exists($src) && (! file_exists($dest) || filemtime($src) > filemtime($dest))) {
                    @copy($src, $dest);
                }
            }
        } catch (\Throwable $e) {
            Log::warning('Public storage sync error: ' . $e->getMessage());
        }
    }
}
