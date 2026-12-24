@php
    $settings = app(\App\Services\SiteDataService::class)->getSettings();
@endphp

<x-layouts.app
    title="Contact Us | {{ $settings['site_name'] ?? 'Worth Market Research' }}"
    description="Get in touch with our senior research analysts and client support desk for queries, onboarding, and consultations."
>
    <section class="section form-section top-form">
        <div class="wrap form-layout">
            <div>
                <x-eyebrow>{{ strtoupper($settings['site_name'] ?? 'WORTH MARKET RESEARCH') }}</x-eyebrow>
                <h2>
                    Professional Support.<br />Personal Attention.
                </h2>
                <br />
                <p>
                    Your information is processed in strict compliance with SEBI standards. Our compliance and onboarding specialists at {{ $settings['site_name'] ?? 'Worth Market Research' }} will guide you through every step.
                </p>
                <div class="contact-list">
                    <span>✉ {{ $settings['contact_email'] ?? 'support@worthmarket.com' }}</span>
                    <span>☎ {{ $settings['contact_phone'] ?? '+91 1234567890' }}</span>
                    <span>⌾ {{ $settings['office_address'] ?? 'Seoni, Madhya Pradesh, 480661, India' }}</span>
                </div>
            </div>

            <form class="form-card contact-form-card" method="POST" action="{{ route('contact.submit') }}">
                @csrf
                <x-eyebrow>SEND AN INQUIRY</x-eyebrow>
                <h2>Talk to an Analyst</h2>

                @if (session('success'))
                    <div class="success form-success-box">
                        ✓ {{ session('success') }}
                    </div>
                @else
                    <div class="success form-success-box" style="display: none;">
                        ✓ Thank you! Your request has been securely registered. Our team will connect with you momentarily.
                    </div>
                @endif

                <div class="error form-error-box" style="display: none; color: #ef4444; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); padding: 10px 14px; border-radius: 8px; margin-bottom: 14px; font-size: 13px;"></div>

                @if ($errors->any())
                    <div class="error" style="color: #ef4444; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); padding: 10px 14px; border-radius: 8px; margin-bottom: 14px; font-size: 13px;">
                        <ul style="margin: 0; padding-left: 18px;">
                            @foreach ($errors->all() as $error)
                                <li>{{ $error }}</li>
                            @endforeach
                        </ul>
                    </div>
                @endif

                <div class="form-fields-wrap" @if(session('success')) style="display: none;" @endif>
                    <label>
                        Full Legal Name
                        <input name="name" value="{{ old('name') }}" required placeholder="Enter full name as per PAN" />
                    </label>

                    <label>
                        Email Address
                        <input type="email" name="email" value="{{ old('email') }}" required placeholder="you@example.com" />
                    </label>

                    <label>
                        Mobile Number (WhatsApp Enabled)
                        <input type="tel" name="phone" value="{{ old('phone') }}" required inputmode="numeric" pattern="[0-9]{10}" maxlength="10" title="Enter a valid 10-digit mobile number." placeholder="Enter 10-digit mobile number" />
                    </label>

                    <label>
                        How Can We Help You?
                        <textarea name="message" required placeholder="Tell us about your trading experience and services of interest...">{{ old('message') }}</textarea>
                    </label>

                    <button class="gold-btn form-submit" type="submit">
                        Submit Inquiry <x-arrow />
                    </button>
                </div>
            </form>
        </div>
    </section>

    <x-faq />
</x-layouts.app>
