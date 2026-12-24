<x-layouts.app
    title="Forgot Password | Worth Market Research"
    description="Request a secure 5-minute password reset link for your Worth Market Research account."
>
    <section class="login-portal">
        <div class="wrap login-layout">
            <div class="login-support">
                <x-eyebrow>WORTH MARKET RESEARCH</x-eyebrow>
                <h2>
                    Account Security &amp;<br />Recovery.
                </h2>
                <p>
                    All password recovery actions are encrypted and logged in accordance with SEBI compliance standards. Reset tokens expire within 5 minutes.
                </p>
                <div class="contact-list">
                    <span>✉ noreply@worthmarketresearch.in</span>
                    <span>☎ +91 1234567890</span>
                    <span>⌾ Seoni, Madhya Pradesh, 480661</span>
                </div>
            </div>

            <div class="login-card">
                @if (session('status'))
                    <div style="background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); color: #10b981; padding: 12px 16px; border-radius: 8px; margin-bottom: 20px; font-size: 14px;">
                        ✓ {{ session('status') }}
                    </div>
                @endif

                @if ($errors->any())
                    <div style="color: #ef4444; background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.2); padding: 12px 16px; border-radius: 8px; margin-bottom: 20px; font-size: 13.5px;">
                        @foreach ($errors->all() as $error)
                            <p style="margin: 2px 0;">{{ $error }}</p>
                        @endforeach
                    </div>
                @endif

                <form action="{{ route('password.email') }}" method="POST">
                    @csrf
                    <x-eyebrow>PASSWORD RECOVERY</x-eyebrow>
                    <h1>Forgot Password</h1>
                    <p class="login-intro">Enter your registered email address and we will dispatch a secure password reset link valid for 5 minutes.</p>

                    <label style="display: block; margin-bottom: 20px;">
                        Registered Email Address
                        <input
                            type="email"
                            name="email"
                            value="{{ old('email') }}"
                            required
                            autocomplete="email"
                            placeholder="you@example.com"
                            style="width: 100%; box-sizing: border-box;"
                        />
                    </label>

                    <button class="gold-btn form-submit" type="submit" style="width: 100%;">
                        Send Reset Link <x-arrow />
                    </button>

                    <div style="margin-top: 24px; text-align: center;">
                        <a href="{{ route('login') }}" style="color: #94a3b8; font-size: 13.5px; text-decoration: underline;">
                            &larr; Back to Client Login
                        </a>
                    </div>
                </form>
            </div>
        </div>
    </section>
</x-layouts.app>
