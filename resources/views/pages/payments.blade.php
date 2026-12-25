@php
    $settings = app(\App\Services\SiteDataService::class)->getSettings();
    $brandVer = $settings['branding_version'] ?? '1';
    $qrSetting = $settings['payment_qr'] ?? null;
    $qrUrl = $qrSetting 
        ? (str_starts_with($qrSetting, 'http') ? $qrSetting : url('/branding-asset/payment_qr') . '?v=' . $brandVer) 
        : url('/payment-qr.png');
    $bankName = $settings['payment_bank_name'] ?? 'M Small Finance Bank';
    $accountName = $settings['payment_account_name'] ?? ($settings['site_name'] ?? 'Worth Market Research Services');
    $accountNumber = $settings['payment_account_number'] ?? '1234567890';
    $ifsc = $settings['payment_ifsc'] ?? 'SBI000000';
    $swiftCode = $settings['payment_swift_code'] ?? 'ABCDIIII';
    $accountType = $settings['payment_account_type'] ?? 'Current Account';
    $branch = $settings['payment_branch'] ?? '';
    $upiId = $settings['payment_upi_id'] ?? 'money@marketservice';
    $upiName = $settings['payment_upi_name'] ?? ($settings['site_name'] ?? 'Worth Market Research');
    $paymentNote = $settings['payment_note'] ?? 'Choose your preferred payment method to activate your Worth Market Research services instantly via encrypted gateway.';
@endphp

<x-layouts.app
    title="Make Payment | {{ $settings['site_name'] ?? 'Worth Market Research' }}"
    description="Official bank transfer details and UPI QR code to complete your research subscription securely."
>
    <x-page-hero
        eyebrow="SECURE PAYMENTS"
        title="Complete your\nsubscription securely."
        desc="{{ $paymentNote }}"
    />

    <section class="payment-details-section">
        <div class="wrap payment-details-wrap">
            <x-eyebrow>APPROVED PAYMENT DETAILS</x-eyebrow>
            <h2>Below is our approved valid UPI handle for payment</h2>
            <div class="payment-details-grid">
                <article class="payment-method-card bank-details-card">
                    <div class="bank-transfer-title">
                        <span aria-hidden="true" style="display: inline-flex; align-items: center; justify-content: center; line-height: 1;">
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="3" y1="21" x2="21" y2="21"></line>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                                <polygon points="12 2 3 7 21 7"></polygon>
                                <line x1="5" y1="10" x2="5" y2="21"></line>
                                <line x1="10" y1="10" x2="10" y2="21"></line>
                                <line x1="14" y1="10" x2="14" y2="21"></line>
                                <line x1="19" y1="10" x2="19" y2="21"></line>
                            </svg>
                        </span>
                        <strong>Bank Transfer</strong>
                    </div>
                    <dl>
                        <div><dt>Name:</dt><dd>{{ $accountName }}</dd></div>
                        <div><dt>Account number:</dt><dd>{{ $accountNumber }}</dd></div>
                        <div><dt>IFSC:</dt><dd>{{ $ifsc }}</dd></div>
                        @if(!empty($swiftCode))
                            <div><dt>Swift Code:</dt><dd>{{ $swiftCode }}</dd></div>
                        @endif
                        <div><dt>Bank name:</dt><dd>{{ $bankName }}</dd></div>
                        @if(!empty($accountType))
                            <div><dt>Account Type:</dt><dd>{{ $accountType }}</dd></div>
                        @endif
                        @if(!empty($branch))
                            <div><dt>Branch:</dt><dd>{{ $branch }}</dd></div>
                        @endif
                    </dl>
                </article>

                <article class="payment-method-card upi-details-card">
                    <div class="payment-qr" role="img" aria-label="{{ $upiName }} UPI QR code" style="background-image: url('{{ $qrUrl }}');"></div>
                    <p><strong>UPI:</strong> {{ $upiId }}</p>
                    @if(!empty($upiName))
                        <p style="font-size: 13.5px; color: var(--color-text-muted, #94a3b8); margin-top: 6px;"><strong>Payee:</strong> {{ $upiName }}</p>
                    @endif
                </article>
            </div>
        </div>
    </section>

    <x-faq />
</x-layouts.app>
