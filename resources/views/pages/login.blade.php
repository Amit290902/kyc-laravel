<x-layouts.app
    title="Worth Market Research"
    description="Sign in to access your active research calls, live alerts, performance tracking, and client account settings."
>
    <section class="login-portal">
        <div class="wrap login-layout">
            <div class="login-support">
                <x-eyebrow>WORTH MARKET RESEARCH</x-eyebrow>
                <h2>
                    Professional Support.<br />Personal Attention.
                </h2>
                <p>
                    Your information is processed in strict compliance with SEBI standards. Our compliance and onboarding specialists will guide you through every step.
                </p>
                <div class="contact-list">
                    <span>✉ noreply@worthmarketresearch.in</span>
                    <span>☎ +91 1234567890</span>
                    <span>⌾ Seoni, Madhya Pradesh, 480661</span>
                </div>
            </div>

            <div class="login-card">
                @if (session('success'))
                    <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); color: #10b981; padding: 12px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 13.5px;">
                        ✓ {{ session('success') }}
                    </div>
                @endif

                <div class="login-error-box" style="display: none; color: #ef4444; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 13px;"></div>
                <div class="login-info-box" style="display: none; color: #10b981; background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 13px;"></div>

                {{-- Step 1: Email Form --}}
                <form id="login-email-form" data-action="{{ route('client.send-otp') }}">
                    @csrf
                    <x-eyebrow>CLIENT LOGIN</x-eyebrow>
                    <h1>Login to your account</h1>
                    <p class="login-intro">Enter your registered email address and we'll send a 4-digit verification code to your email.</p>
                    <label>
                        Email Address
                        <input
                            type="email"
                            name="email"
                            required
                            autocomplete="email"
                            placeholder="you@example.com"
                        />
                    </label>
                    <button class="gold-btn form-submit" type="submit">
                        Send OTP <x-arrow />
                    </button>
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 18px; font-size: 13px;">
                        <button type="button" id="toggle-forgot-password-btn" class="client-forgot-btn" style="background: none; border: none; padding: 0; color: #10b981; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; font-size: 13px; font-weight: 500; transition: all 0.25s ease-in-out;">
                            Forgot Password?
                        </button>
                        <a href="{{ route('password.request') }}" style="color: #94a3b8; text-decoration: none;">
                            Password Help
                        </a>
                    </div>
                </form>

                {{-- Step 2: OTP Form --}}
                <form id="login-otp-form" data-action="{{ route('client.verify-otp') }}" style="display: none;">
                    @csrf
                    <button class="login-back" type="button">← Change email</button>
                    <x-eyebrow>EMAIL VERIFICATION</x-eyebrow>
                    <h1>Enter your OTP</h1>
                    <p class="login-intro">We sent a 4-digit code to <strong id="otp-email-target">email</strong>.</p>
                    
                    <div class="otp-fields" aria-label="4 digit OTP">
                        <input type="text" inputmode="numeric" maxlength="1" required aria-label="OTP digit 1" autocomplete="one-time-code" />
                        <input type="text" inputmode="numeric" maxlength="1" required aria-label="OTP digit 2" />
                        <input type="text" inputmode="numeric" maxlength="1" required aria-label="OTP digit 3" />
                        <input type="text" inputmode="numeric" maxlength="1" required aria-label="OTP digit 4" />
                    </div>

                    <button class="gold-btn form-submit verify-otp-btn" type="submit" disabled>
                        Verify &amp; Login <x-arrow />
                    </button>
                    <button class="resend-otp" type="button">Resend OTP</button>
                </form>

                {{-- Step 3: Forgot Password Form --}}
                <form id="login-forgot-form" data-action="{{ route('password.email') }}" style="display: none;">
                    @csrf
                    <button class="forgot-back-btn" type="button" style="background: none; border: none; padding: 0; color: #94a3b8; cursor: pointer; font-size: 13px; margin-bottom: 14px;">
                        ← Back to Login
                    </button>
                    <x-eyebrow>PASSWORD RECOVERY</x-eyebrow>
                    <h1>Forgot Password</h1>
                    <p class="login-intro">Enter your registered email address to receive a secure 5-minute password reset link.</p>
                    <label>
                        Registered Email Address
                        <input
                            type="email"
                            name="email"
                            id="forgot-email-input"
                            required
                            autocomplete="email"
                            placeholder="you@example.com"
                        />
                    </label>
                    <button class="gold-btn form-submit" type="submit">
                        Send Reset Link <x-arrow />
                    </button>
                </form>

                {{-- Step 4: Success Box --}}
                <div id="login-success-box" class="login-success" role="status" style="display: none;">
                    <div class="login-success-icon">✓</div>
                    <x-eyebrow>LOGIN SUCCESSFUL</x-eyebrow>
                    <h1>You're all set!</h1>
                    <p>You have successfully logged in to your Worth Market Research client account.</p>
                    <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                        <a class="gold-btn form-submit" href="{{ route('client.dashboard') }}">
                            Go to Dashboard <x-arrow />
                        </a>
                        <a class="kyc-secondary-btn" style="padding: 12px 20px; font-size: 13px;" href="{{ route('home') }}">
                            Home Page
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </section>
</x-layouts.app>

@push('styles')
<style>
.client-forgot-btn {
    background: none;
    border: none;
    padding: 0;
    color: #10b981 !important;
    cursor: pointer;
    text-decoration: underline;
    text-underline-offset: 3px;
    font-size: 13px;
    font-weight: 500;
    transition: all 0.25s ease-in-out;
}
.client-forgot-btn:hover {
    color: #34d399 !important;
    text-shadow: 0 0 8px rgba(16, 185, 129, 0.75), 0 0 16px rgba(16, 185, 129, 0.4) !important;
}
</style>
@endpush
