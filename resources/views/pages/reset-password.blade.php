<x-layouts.app
    title="Reset Your Password | Worth Market Research"
    description="Set a new secure password for your Worth Market Research client or administrator account."
>
    <style>
        .reset-page-section {
            min-height: 100vh;
            padding: clamp(120px, 15vh, 160px) 20px 80px 20px;
            display: flex;
            align-items: flex-start;
            justify-content: center;
            background:
                radial-gradient(circle at 50% 12%, rgba(247, 147, 26, 0.1), transparent 48%),
                radial-gradient(circle at 10% 80%, rgba(247, 147, 26, 0.04), transparent 35%),
                #0a0c10;
            overflow-x: hidden;
            box-sizing: border-box;
        }

        .reset-container {
            width: 100%;
            max-width: 1060px;
            margin: 0 auto;
            display: grid;
            grid-template-columns: 1fr 1.12fr;
            gap: 48px;
            align-items: center;
            box-sizing: border-box;
        }

        /* Left Side: Guidance */
        .reset-guidance {
            padding-right: 12px;
            box-sizing: border-box;
        }

        .security-badge {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 6px 14px;
            border-radius: 9999px;
            background: rgba(247, 147, 26, 0.12);
            border: 1px solid rgba(247, 147, 26, 0.28);
            color: #f7931a;
            font-size: 11.5px;
            font-weight: 700;
            letter-spacing: 0.8px;
            text-transform: uppercase;
            margin-bottom: 20px;
        }

        .reset-guidance h2 {
            margin: 0 0 16px;
            color: #ffffff;
            font-family: 'Plus Jakarta Sans', 'Manrope', -apple-system, sans-serif;
            font-size: clamp(28px, 3.6vw, 44px);
            line-height: 1.18;
            font-weight: 800;
            letter-spacing: -0.02em;
        }

        .reset-guidance h2 .gold-text {
            background: linear-gradient(135deg, #f7931a 0%, #ffc067 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        .reset-guidance p.guidance-desc {
            color: #94a3b8;
            font-size: 15.5px;
            line-height: 1.7;
            margin: 0 0 28px;
            max-width: 440px;
        }

        .security-rules {
            display: flex;
            flex-direction: column;
            gap: 14px;
            margin-bottom: 32px;
        }

        .rule-item {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.06);
            border-radius: 12px;
            padding: 12px 14px;
        }

        .rule-icon {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            display: grid;
            place-items: center;
            background: rgba(247, 147, 26, 0.15);
            color: #f7931a;
            font-size: 13px;
            font-weight: 800;
            flex-shrink: 0;
            margin-top: 2px;
        }

        .rule-text strong {
            display: block;
            color: #e2e8f0;
            font-size: 13.5px;
            margin-bottom: 2px;
        }

        .rule-text span {
            display: block;
            color: #64748b;
            font-size: 12px;
            line-height: 1.4;
        }

        .guidance-contact {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
        }

        .contact-pill {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            border-radius: 8px;
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(255, 255, 255, 0.07);
            color: #64748b;
            font-size: 12px;
        }

        /* Right Side: Form Card */
        .reset-card-wrapper {
            width: 100%;
            max-width: 490px;
            margin: 0 auto;
            box-sizing: border-box;
        }

        .reset-card {
            background: #11141c;
            border: 1px solid rgba(255, 255, 255, 0.09);
            border-radius: 20px;
            padding: 38px 34px;
            box-shadow:
                0 24px 60px rgba(0, 0, 0, 0.6),
                0 0 0 1px rgba(247, 147, 26, 0.04);
            box-sizing: border-box;
            position: relative;
            overflow: hidden;
            width: 100%;
        }

        .reset-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            background: linear-gradient(90deg, transparent, #f7931a, transparent);
        }

        .reset-card-header {
            margin-bottom: 24px;
        }

        .reset-eyebrow {
            color: #f7931a;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1px;
            text-transform: uppercase;
            margin-bottom: 6px;
            display: block;
        }

        .reset-card-header h1 {
            color: #ffffff;
            font-size: clamp(24px, 4vw, 30px);
            font-weight: 800;
            margin: 0 0 8px;
            line-height: 1.2;
            letter-spacing: -0.01em;
        }

        .account-badge-wrap {
            display: flex;
            align-items: center;
            flex-wrap: wrap;
            gap: 6px;
            margin-top: 8px;
            color: #94a3b8;
            font-size: 13px;
        }

        .email-pill {
            display: inline-block;
            background: rgba(247, 147, 26, 0.1);
            color: #fbd38d;
            border: 1px solid rgba(247, 147, 26, 0.25);
            padding: 2px 10px;
            border-radius: 6px;
            font-family: monospace;
            font-size: 12.5px;
            word-break: break-all;
            overflow-wrap: anywhere;
            max-width: 100%;
        }

        /* 5-minute session banner */
        .session-timer-banner {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 10px 14px;
            border-radius: 10px;
            background: rgba(247, 147, 26, 0.08);
            border: 1px solid rgba(247, 147, 26, 0.2);
            color: #f7931a;
            font-size: 12.5px;
            margin-bottom: 22px;
            line-height: 1.4;
        }

        .session-timer-banner strong {
            color: #ffc067;
        }

        /* Form elements */
        .form-group {
            margin-bottom: 20px;
            box-sizing: border-box;
        }

        .form-label {
            display: block;
            color: #cbd5e1;
            font-size: 13px;
            font-weight: 600;
            margin-bottom: 8px;
        }

        .input-wrapper {
            position: relative;
            width: 100%;
            box-sizing: border-box;
        }

        .input-wrapper input {
            width: 100% !important;
            box-sizing: border-box !important;
            background: #090b0f !important;
            border: 1px solid #232834 !important;
            border-radius: 10px !important;
            padding: 13px 44px 13px 14px !important;
            color: #ffffff !important;
            font-size: 15px !important;
            font-family: inherit !important;
            transition: all 0.2s ease !important;
            outline: none !important;
            height: 48px !important;
        }

        .input-wrapper input:focus {
            border-color: #f7931a !important;
            box-shadow: 0 0 0 3px rgba(247, 147, 26, 0.18) !important;
            background: #0d1017 !important;
        }

        .input-wrapper input.has-error {
            border-color: #ef4444 !important;
            box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.15) !important;
        }

        .eye-toggle-btn {
            position: absolute;
            right: 8px;
            top: 50%;
            transform: translateY(-50%);
            width: 34px;
            height: 34px;
            display: grid;
            place-items: center;
            background: transparent;
            border: none;
            color: #64748b;
            cursor: pointer;
            border-radius: 6px;
            padding: 0;
            transition: color 0.2s, background 0.2s;
            z-index: 2;
        }

        .eye-toggle-btn:hover {
            color: #f7931a;
            background: rgba(255, 255, 255, 0.05);
        }

        .eye-toggle-btn svg {
            width: 18px;
            height: 18px;
            fill: none;
            stroke: currentColor;
            stroke-width: 2;
            stroke-linecap: round;
            stroke-linejoin: round;
        }

        /* Password strength bar */
        .strength-container {
            margin-top: 8px;
        }

        .strength-bar-bg {
            height: 4px;
            background: #1e2430;
            border-radius: 2px;
            overflow: hidden;
            display: flex;
            gap: 3px;
        }

        .strength-segment {
            flex: 1;
            height: 100%;
            background: #1e2430;
            border-radius: 2px;
            transition: background-color 0.25s ease;
        }

        .strength-label {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 5px;
            font-size: 11.5px;
            color: #64748b;
        }

        .strength-text {
            font-weight: 600;
        }

        /* Match indicator */
        .match-indicator {
            font-size: 12px;
            margin-top: 6px;
            display: flex;
            align-items: center;
            gap: 5px;
            min-height: 18px;
        }

        .match-indicator.match { color: #10b981; }
        .match-indicator.mismatch { color: #ef4444; }

        /* Error Banner */
        .alert-error {
            background: rgba(239, 68, 68, 0.12);
            border: 1px solid rgba(239, 68, 68, 0.3);
            border-radius: 10px;
            padding: 12px 16px;
            margin-bottom: 20px;
            color: #fca5a5;
            font-size: 13px;
            line-height: 1.5;
            display: flex;
            align-items: flex-start;
            gap: 10px;
        }

        .alert-error .alert-icon {
            font-size: 16px;
            color: #ef4444;
            flex-shrink: 0;
            margin-top: 1px;
        }

        /* Submit Button */
        .submit-btn-wrap {
            margin-top: 26px;
        }

        .reset-submit-btn {
            width: 100%;
            height: 48px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            background: linear-gradient(135deg, #f7931a 0%, #e07c09 100%) !important;
            color: #ffffff !important;
            font-weight: 700 !important;
            font-size: 15px !important;
            border-radius: 10px !important;
            border: none !important;
            cursor: pointer;
            transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1) !important;
            box-shadow: 0 4px 20px rgba(247, 147, 26, 0.35) !important;
            text-decoration: none;
        }

        .reset-submit-btn:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 6px 28px rgba(247, 147, 26, 0.5) !important;
            background: linear-gradient(135deg, #ff9e2c 0%, #f7931a 100%) !important;
        }

        .reset-submit-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
            transform: none !important;
        }

        .btn-spinner {
            width: 18px;
            height: 18px;
            border: 2px solid rgba(255, 255, 255, 0.3);
            border-top-color: #ffffff;
            border-radius: 50%;
            animation: spin 0.7s linear infinite;
            display: none;
        }

        @keyframes spin {
            to { transform: rotate(360deg); }
        }

        .card-footer-links {
            margin-top: 22px;
            text-align: center;
        }

        .card-footer-links a {
            color: #64748b;
            font-size: 13px;
            text-decoration: none;
            transition: color 0.2s;
        }

        .card-footer-links a:hover {
            color: #f7931a;
            text-decoration: underline;
        }

        /* Success & Expired Screen */
        .status-screen {
            text-align: center;
            padding: 16px 4px;
        }

        .status-icon-circle {
            width: 68px;
            height: 68px;
            border-radius: 50%;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 32px;
            line-height: 1;
        }

        .status-icon-circle svg {
            width: 34px;
            height: 34px;
            display: block;
        }

        .status-icon-circle.success {
            background: rgba(16, 185, 129, 0.15);
            border: 1px solid rgba(16, 185, 129, 0.35);
            color: #10b981;
        }

        .status-icon-circle.error {
            background: rgba(239, 68, 68, 0.15);
            border: 1px solid rgba(239, 68, 68, 0.35);
            color: #ef4444;
        }

        .status-screen h3 {
            color: #ffffff;
            font-size: 22px;
            font-weight: 800;
            margin: 0 0 10px;
        }

        .status-screen p {
            color: #94a3b8;
            font-size: 14.5px;
            line-height: 1.6;
            margin: 0 auto 24px;
            max-width: 360px;
        }

        /* Responsive Breakpoints */
        @media (max-width: 880px) {
            .reset-page-section {
                padding: 110px 16px 50px 16px;
            }

            .reset-container {
                grid-template-columns: 1fr;
                gap: 28px;
            }

            .reset-guidance {
                text-align: center;
                padding-right: 0;
            }

            .reset-guidance p.guidance-desc {
                margin-inline: auto;
            }

            .security-rules {
                display: none; /* Hide heavy rules list on mobile to keep focus on form */
            }

            .guidance-contact {
                justify-content: center;
            }

            .reset-card-wrapper {
                max-width: 100%;
            }

            .reset-card {
                padding: 28px 20px;
                border-radius: 16px;
            }
        }

        @media (max-width: 480px) {
            .reset-page-section {
                padding: 100px 12px 40px 12px;
            }

            .reset-card {
                padding: 24px 16px;
            }

            .reset-card-header h1 {
                font-size: 22px;
            }

            .account-badge-wrap {
                font-size: 12px;
            }

            .email-pill {
                font-size: 11.5px;
                padding: 2px 8px;
                word-break: break-all;
            }
        }
    </style>

    <section class="reset-page-section">
        <div class="reset-container">
            <!-- Left Column: Guidance & Security -->
            <div class="reset-guidance">
                <div class="security-badge">
                    <span>🛡️</span>
                    <span>SEBI REGULATED COMPLIANCE</span>
                </div>

                <h2>Enhanced Security.<br><span class="gold-text">Protected Capital.</span></h2>

                <p class="guidance-desc">
                    Your financial and advisory data is guarded with enterprise-grade encryption. Choose a strong, unique password to safeguard your portfolio access.
                </p>

                <div class="security-rules">
                    <div class="rule-item">
                        <span class="rule-icon">✓</span>
                        <div class="rule-text">
                            <strong>Minimum 8 Characters</strong>
                            <span>Combine uppercase, lowercase, numbers &amp; special characters</span>
                        </div>
                    </div>
                    <div class="rule-item">
                        <span class="rule-icon">⏱</span>
                        <div class="rule-text">
                            <strong>Single-Use 5-Minute Window</strong>
                            <span>This reset link expires in 5 minutes for strict account protection</span>
                        </div>
                    </div>
                    <div class="rule-item">
                        <span class="rule-icon">🔒</span>
                        <div class="rule-text">
                            <strong>Zero Cross-Account Reuse</strong>
                            <span>Never reuse financial passwords across external services</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right Column: Reset Card -->
            <div class="reset-card-wrapper">
                <div class="reset-card">
                    @if ($invalid)
                        <div class="status-screen">
                            <div class="status-icon-circle error">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18"></line>
                                    <line x1="6" y1="6" x2="18" y2="18"></line>
                                </svg>
                            </div>
                            <span class="reset-eyebrow">LINK INVALID</span>
                            <h3>Link Invalid or Already Used</h3>
                            <p>
                                This password reset link is invalid or has already been used. Security tokens are strictly single-use to protect your account.
                            </p>
                            <a href="{{ route('password.request') }}" class="reset-submit-btn">
                                Request Fresh Reset Link →
                            </a>
                            <div class="card-footer-links">
                                <a href="{{ url('/client/login') }}">← Back to Client Login</a>
                            </div>
                        </div>
                    @elseif ($expired)
                        <div class="status-screen">
                            <div class="status-icon-circle error">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <polyline points="12 6 12 12 16 14"></polyline>
                                </svg>
                            </div>
                            <span class="reset-eyebrow">SESSION EXPIRED</span>
                            <h3>Reset Link Has Expired</h3>
                            <p>
                                Password reset links are valid for exactly <strong>5 minutes</strong>. This link has expired to prevent unauthorized access.
                            </p>
                            <a href="{{ route('password.request') }}" class="reset-submit-btn">
                                Request Fresh Link →
                            </a>
                            <div class="card-footer-links">
                                <a href="{{ url('/client/login') }}">← Back to Client Login</a>
                            </div>
                        </div>
                    @else
                        <!-- Success View Container (shown dynamically upon AJAX completion) -->
                        <div id="reset-success-view" class="status-screen" style="display: none;">
                            <div class="status-icon-circle success">
                                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="20 6 9 17 4 12"></polyline>
                                </svg>
                            </div>
                            <span class="reset-eyebrow" style="color: #10b981;">PASSWORD UPDATED</span>
                            <h3>Password Updated Successfully!</h3>
                            <p id="success-redirect-msg">
                                Your account credentials have been updated securely. Redirecting you to the login screen...
                            </p>
                            <a id="success-login-btn" href="{{ url('/client/login') }}" class="reset-submit-btn" style="background: linear-gradient(135deg, #10b981 0%, #059669 100%) !important; box-shadow: 0 4px 20px rgba(16, 185, 129, 0.4) !important;">
                                Proceed to Login Now →
                            </a>
                        </div>

                        <!-- Reset Form -->
                        <div id="reset-form-container">
                            <div class="reset-card-header">
                                <span class="reset-eyebrow">ACCOUNT RECOVERY</span>
                                <h1>Set New Password</h1>
                                <div class="account-badge-wrap">
                                    <span>Resetting for</span>
                                    <span class="email-pill">{{ $email }}</span>
                                </div>
                            </div>

                            <div class="session-timer-banner">
                                <span style="font-size: 16px;">⏱</span>
                                <div>
                                    <strong>Active 5-Minute Session:</strong> Please submit your new password promptly.
                                </div>
                            </div>

                            <!-- Dynamic Error Box -->
                            <div id="reset-error-box" class="alert-error" style="display: {{ $errors->any() ? 'flex' : 'none' }};">
                                <span class="alert-icon">⚠️</span>
                                <div id="reset-error-text">
                                    @if ($errors->any())
                                        @foreach ($errors->all() as $error)
                                            <div>{{ $error }}</div>
                                        @endforeach
                                    @endif
                                </div>
                            </div>

                            <form id="reset-password-form" action="{{ url('/api/reset-password') }}" method="POST">
                                @csrf
                                <input type="hidden" name="token" value="{{ $token }}">
                                <input type="hidden" name="email" value="{{ $email }}">

                                <!-- New Password Field -->
                                <div class="form-group">
                                    <label class="form-label" for="reset-password-input">New Password</label>
                                    <div class="input-wrapper">
                                        <input
                                            id="reset-password-input"
                                            type="password"
                                            name="password"
                                            required
                                            autocomplete="new-password"
                                            placeholder="Minimum 8 characters"
                                        />
                                        <button
                                            type="button"
                                            class="eye-toggle-btn"
                                            onclick="togglePasswordVisibility('reset-password-input', this)"
                                            aria-label="Toggle password visibility"
                                        >
                                            <svg class="eye-icon" viewBox="0 0 24 24">
                                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                                <circle cx="12" cy="12" r="3"></circle>
                                            </svg>
                                        </button>
                                    </div>
                                    <!-- Strength Meter -->
                                    <div class="strength-container">
                                        <div class="strength-bar-bg">
                                            <div id="str-1" class="strength-segment"></div>
                                            <div id="str-2" class="strength-segment"></div>
                                            <div id="str-3" class="strength-segment"></div>
                                            <div id="str-4" class="strength-segment"></div>
                                        </div>
                                        <div class="strength-label">
                                            <span>Password strength</span>
                                            <span id="strength-text" class="strength-text">Too short</span>
                                        </div>
                                    </div>
                                </div>

                                <!-- Confirm Password Field -->
                                <div class="form-group">
                                    <label class="form-label" for="reset-password-confirm-input">Confirm New Password</label>
                                    <div class="input-wrapper">
                                        <input
                                            id="reset-password-confirm-input"
                                            type="password"
                                            name="password_confirmation"
                                            required
                                            autocomplete="new-password"
                                            placeholder="Re-enter your new password"
                                        />
                                        <button
                                            type="button"
                                            class="eye-toggle-btn"
                                            onclick="togglePasswordVisibility('reset-password-confirm-input', this)"
                                            aria-label="Toggle password visibility"
                                        >
                                            <svg class="eye-icon" viewBox="0 0 24 24">
                                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                                                <circle cx="12" cy="12" r="3"></circle>
                                            </svg>
                                        </button>
                                    </div>
                                    <div id="match-indicator" class="match-indicator"></div>
                                </div>

                                <!-- Submit Button -->
                                <div class="submit-btn-wrap">
                                    <button id="reset-submit-btn" class="reset-submit-btn" type="submit">
                                        <span class="btn-spinner" id="btn-spinner"></span>
                                        <span id="btn-text">Update Password →</span>
                                    </button>
                                </div>

                                <div class="card-footer-links">
                                    <a href="{{ url('/client/login') }}">Cancel &amp; Return to Login</a>
                                </div>
                            </form>
                        </div>

                        <script>
                            // 1. Password Visibility Toggle
                            function togglePasswordVisibility(inputId, btn) {
                                var input = document.getElementById(inputId);
                                var isPassword = input.type === 'password';
                                input.type = isPassword ? 'text' : 'password';

                                if (isPassword) {
                                    btn.innerHTML = '<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>';
                                    btn.style.color = '#f7931a';
                                } else {
                                    btn.innerHTML = '<svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
                                    btn.style.color = '#64748b';
                                }
                            }

                            // 2. Real-time Password Strength & Match Validation
                            var pwdInput = document.getElementById('reset-password-input');
                            var confirmInput = document.getElementById('reset-password-confirm-input');
                            var matchIndicator = document.getElementById('match-indicator');
                            var strText = document.getElementById('strength-text');
                            var segments = [
                                document.getElementById('str-1'),
                                document.getElementById('str-2'),
                                document.getElementById('str-3'),
                                document.getElementById('str-4')
                            ];

                            function checkStrength(val) {
                                if (!val || val.length === 0) {
                                    segments.forEach(function(s) { s.style.backgroundColor = '#1e2430'; });
                                    strText.textContent = 'Too short';
                                    strText.style.color = '#64748b';
                                    return 0;
                                }

                                var score = 0;
                                if (val.length >= 8) score++;
                                if (/[A-Z]/.test(val) && /[a-z]/.test(val)) score++;
                                if (/[0-9]/.test(val)) score++;
                                if (/[^A-Za-z0-9]/.test(val)) score++;

                                var colors = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981'];
                                var labels = ['Weak', 'Fair', 'Good', 'Strong'];

                                segments.forEach(function(s, idx) {
                                    if (idx < score) {
                                        s.style.backgroundColor = colors[score - 1];
                                    } else {
                                        s.style.backgroundColor = '#1e2430';
                                    }
                                });

                                if (score > 0) {
                                    strText.textContent = labels[score - 1];
                                    strText.style.color = colors[score - 1];
                                }
                                return score;
                            }

                            function checkMatch() {
                                var p1 = pwdInput.value;
                                var p2 = confirmInput.value;

                                if (!p2) {
                                    matchIndicator.textContent = '';
                                    matchIndicator.className = 'match-indicator';
                                    return;
                                }

                                if (p1 === p2) {
                                    matchIndicator.textContent = '✓ Passwords match';
                                    matchIndicator.className = 'match-indicator match';
                                    confirmInput.classList.remove('has-error');
                                } else {
                                    matchIndicator.textContent = '✕ Passwords do not match';
                                    matchIndicator.className = 'match-indicator mismatch';
                                    confirmInput.classList.add('has-error');
                                }
                            }

                            if (pwdInput && confirmInput) {
                                pwdInput.addEventListener('input', function() {
                                    checkStrength(this.value);
                                    checkMatch();
                                });

                                confirmInput.addEventListener('input', checkMatch);
                            }

                            // 3. Smooth AJAX / Fetch Submission with Error & Success Handling
                            var resetForm = document.getElementById('reset-password-form');
                            var submitBtn = document.getElementById('reset-submit-btn');
                            var btnSpinner = document.getElementById('btn-spinner');
                            var btnText = document.getElementById('btn-text');
                            var errorBox = document.getElementById('reset-error-box');
                            var errorText = document.getElementById('reset-error-text');

                            if (resetForm) {
                                resetForm.addEventListener('submit', function(e) {
                                    e.preventDefault();

                                    var pwd = pwdInput.value;
                                    var confirm = confirmInput.value;

                                    if (pwd.length < 8) {
                                        showError('Password must be at least 8 characters long.');
                                        pwdInput.focus();
                                        return;
                                    }

                                    if (pwd !== confirm) {
                                        showError('The password confirmation does not match.');
                                        confirmInput.focus();
                                        return;
                                    }

                                    // Set loading state
                                    submitBtn.disabled = true;
                                    btnSpinner.style.display = 'inline-block';
                                    btnText.textContent = 'Updating Password...';
                                    errorBox.style.display = 'none';

                                    var formData = new FormData(resetForm);
                                    var targetUrl = resetForm.action || '{{ url('/api/reset-password') }}';
                                    var csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '{{ csrf_token() }}';

                                    fetch(targetUrl, {
                                        method: 'POST',
                                        body: formData,
                                        headers: {
                                            'Accept': 'application/json',
                                            'X-Requested-With': 'XMLHttpRequest',
                                            'X-CSRF-TOKEN': csrfToken
                                        }
                                    })
                                    .then(function(res) {
                                        return res.json().then(function(data) {
                                            return { status: res.status, ok: res.ok, data: data };
                                        });
                                    })
                                    .then(function(result) {
                                        if (result.ok && result.data.success) {
                                            // Show Success View
                                            document.getElementById('reset-form-container').style.display = 'none';
                                            var successView = document.getElementById('reset-success-view');
                                            successView.style.display = 'block';

                                            var redirectUrl = result.data.redirect || '{{ url('/client/login') }}';
                                            var countdown = 3;
                                            var countdownMsg = document.getElementById('success-redirect-msg');

                                            var timer = setInterval(function() {
                                                countdown--;
                                                if (countdown <= 0) {
                                                    clearInterval(timer);
                                                    window.location.href = redirectUrl;
                                                } else {
                                                    countdownMsg.textContent = 'Password updated! Redirecting to login in ' + countdown + ' seconds...';
                                                }
                                            }, 1000);
                                        } else {
                                            // Handle validation or token errors
                                            submitBtn.disabled = false;
                                            btnSpinner.style.display = 'none';
                                            btnText.textContent = 'Update Password →';

                                            var msg = 'Failed to update password. Please check your entries.';
                                            if (result.data.message) {
                                                msg = result.data.message;
                                            } else if (result.data.errors) {
                                                var firstKey = Object.keys(result.data.errors)[0];
                                                msg = result.data.errors[firstKey][0];
                                            }
                                            showError(msg);
                                        }
                                    })
                                    .catch(function(err) {
                                        // Network error or unexpected fallback
                                        submitBtn.disabled = false;
                                        btnSpinner.style.display = 'none';
                                        btnText.textContent = 'Update Password →';
                                        showError('Connection error. Please try again or submit directly.');
                                    });
                                });
                            }

                            function showError(msg) {
                                errorText.innerHTML = '<div>' + msg + '</div>';
                                errorBox.style.display = 'flex';
                                errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }
                        </script>
                    @endif
                </div>
            </div>
        </div>
    </section>
</x-layouts.app>
