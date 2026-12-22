'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { ArrowRight, Lock, Mail, KeyRound, ArrowLeft, RefreshCw, ShieldCheck, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { clientApi, ClientApiError, clientErrorMessage, setClientToken } from '@/lib/clientApi';
import { toast } from '@/lib/alerts';
import type { ClientUser, ApiResult, LoginOtpData, FieldErrors } from '@/lib/types';

interface ClientLoginProps {
  onLogin: (user: ClientUser) => void;
  logo?: string;
}

export default function ClientLogin({ onLogin, logo }: ClientLoginProps) {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Moneyara Research';
      try {
        localStorage.removeItem('admin_impersonating');
        localStorage.removeItem('impersonated_user_name');
        localStorage.removeItem('impersonated_user_id');
        sessionStorage.removeItem('admin_impersonating');
        document.cookie = 'admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
      } catch {}
    }
  }, []);

  const [step, setStep] = useState<'credentials' | 'otp' | 'forgot'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState<string[]>(['', '', '', '']);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const inputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  // Submit credentials (Step 1)
  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setNoticeMessage(null);

    try {
      const result = await clientApi<ApiResult<LoginOtpData | (ClientUser & { token?: string })>>('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      /* OTP flow temporarily disabled
      if (result?.data && 'requires_otp' in result.data && result.data.requires_otp) {
        setStep('otp');
        setOtp(['', '', '', '']);
        setNoticeMessage(null);
        void toast('Verification code dispatched to your registered email address.');
        setTimeout(() => {
          inputRefs[0].current?.focus();
        }, 150);
        return;
      }
      */

      const userData = result?.data as (ClientUser & { token?: string }) | undefined;
      if (userData?.token) {
        try {
          localStorage.removeItem('admin_impersonating');
          localStorage.removeItem('impersonated_user_name');
          localStorage.removeItem('impersonated_user_id');
          sessionStorage.removeItem('admin_impersonating');
          document.cookie = 'admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        } catch {}
        setClientToken(userData.token);
      }

      void toast(result?.message || 'Login successful! Welcome to your Client Portal.');
      if (userData) {
        onLogin(userData);
      }
    } catch (error) {
      const errMsg = clientErrorMessage(error);
      if (error instanceof ClientApiError) setErrors(error.errors);
      setNoticeMessage(errMsg);
      void toast(errMsg, 'error');
    } finally {
      setBusy(false);
    }
  }

  // Verify OTP code (Step 2 - Manual Entry)
  async function verifyOtpCode(targetEmail: string, otpCode: string) {
    if (otpCode.length !== 4) {
      void toast('Please enter the complete 4-digit code.', 'error');
      return;
    }

    setBusy(true);
    setErrors({});
    setNoticeMessage(null);

    try {
      const result = await clientApi<ApiResult<ClientUser & { token?: string }>>('/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, otp: otpCode }),
      });

      if (result?.data?.token) {
        try {
          localStorage.removeItem('admin_impersonating');
          localStorage.removeItem('impersonated_user_name');
          localStorage.removeItem('impersonated_user_id');
          sessionStorage.removeItem('admin_impersonating');
          document.cookie = 'admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        } catch {}
        setClientToken(result.data.token);
      }

      void toast(result?.message || 'Verification successful!');
      if (result?.data) {
        onLogin(result.data);
      }
    } catch (error) {
      const errMsg = clientErrorMessage(error);
      if (error instanceof ClientApiError) setErrors(error.errors);
      setNoticeMessage(errMsg);
      void toast(errMsg, 'error');
    } finally {
      setBusy(false);
    }
  }

  // Manual OTP submit
  function handleOtpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verifyOtpCode(email, otp.join(''));
  }

  // Resend OTP
  async function resendCode() {
    setResending(true);
    setErrors({});
    setNoticeMessage(null);
    try {
      await clientApi<ApiResult<{ email: string }>>('/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setOtp(['', '', '', '']);
      void toast('A new 4-digit verification code has been dispatched to your email.');
      setTimeout(() => {
        inputRefs[0].current?.focus();
      }, 150);
    } catch (error) {
      const errMsg = clientErrorMessage(error);
      setNoticeMessage(errMsg);
      void toast(errMsg, 'error');
    } finally {
      setResending(false);
    }
  }

  // Forgot password request
  async function handleForgotSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setNoticeMessage(null);
    try {
      await clientApi<{ message: string }>('/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      void toast('A 5-minute password reset link has been dispatched to your email.');
    } catch (error) {
      const errMsg = clientErrorMessage(error);
      if (error instanceof ClientApiError) setErrors(error.errors);
      setNoticeMessage(errMsg);
      void toast(errMsg, 'error');
    } finally {
      setBusy(false);
    }
  }

  function handleDigitChange(index: number, value: string) {
    const char = value.replace(/\D/g, '').slice(-1);
    const updated = [...otp];
    updated[index] = char;
    setOtp(updated);

    if (char && index < 3) {
      inputRefs[index + 1].current?.focus();
    }
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  }

  return (
    <main className="upzet-login-wrapper">
      <div className="upzet-login-container">
        <div className="upzet-login-card">
          {step === 'credentials' ? (
            /* STEP 1: Email and Password */
            <form onSubmit={submitCredentials} className="upzet-form">
              <div className="upzet-card-title">
                <div className="client-login-logo-box">
                  <img src={logo || "/client-logo.png"} alt="Moneyara Research" className="client-login-logo-img" />
                </div>
                <h2>Client Portal Login</h2>
                <p>Sign in to access your portfolio, advisory signals, and compliance documents.</p>
              </div>

              {noticeMessage && (
                <div
                  className="client-access-notice-box"
                  style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#b91c1c',
                    fontSize: '13px',
                    lineHeight: '1.45',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    marginBottom: '18px',
                    boxShadow: '0 1px 3px rgba(239, 68, 68, 0.08)',
                  }}
                >
                  <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#dc2626' }} />
                  <div>
                    <strong style={{ display: 'block', fontWeight: 700, marginBottom: '2px', color: '#991b1b' }}>
                      Access Denied
                    </strong>
                    <span>{noticeMessage}</span>
                  </div>
                </div>
              )}

              <div className="upzet-field-group">
                <label htmlFor="client-email">Registered Email</label>
                <div className="upzet-input-icon-box">
                  <Mail className="input-icon" size={16} />
                  <input
                    id="client-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="client@example.com"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      setNoticeMessage(null);
                    }}
                    required
                  />
                </div>
                {errors.email && <small className="upzet-field-error">{errors.email[0]}</small>}
              </div>

              <div className="upzet-field-group">
                <label htmlFor="client-password">Password</label>
                <div className="upzet-input-icon-box">
                  <Lock className="input-icon" size={16} />
                  <input
                    id="client-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    value={password}
                    onChange={e => {
                      setPassword(e.target.value);
                      setNoticeMessage(null);
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {errors.password && <small className="upzet-field-error">{errors.password[0]}</small>}
              </div>

              <div className="upzet-form-remember" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="remember-checkbox">
                  <input type="checkbox" defaultChecked />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => { setStep('forgot'); setErrors({}); }}
                  className="client-forgot-btn"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary-teal, #10b981)',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    textUnderlineOffset: '3px',
                    transition: 'all 0.25s ease-in-out',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = '#34d399';
                    e.currentTarget.style.textShadow = '0 0 8px rgba(16, 185, 129, 0.75), 0 0 16px rgba(16, 185, 129, 0.4)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = 'var(--primary-teal, #10b981)';
                    e.currentTarget.style.textShadow = 'none';
                  }}
                >
                  Forgot Password?
                </button>
              </div>

              <button type="submit" className="upzet-btn-primary" disabled={busy}>
                {busy ? (
                  <>
                    <span className="upzet-spinner-sm" />
                    <span>Verifying Credentials…</span>
                  </>
                ) : (
                  <>
                    <span>Log In</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="upzet-auth-footer">
                <ShieldCheck size={14} />
                <span>Protected by 4-digit Two-Factor Authentication</span>
              </div>
            </form>
          ) : step === 'otp' ? (
            /* STEP 2: 4-Digit OTP Verification (Manual Entry) */
            <form onSubmit={handleOtpSubmit} className="upzet-form">
              <div className="upzet-card-title">
                <div className="client-login-logo-box">
                  <img src={logo || "/client-logo.png"} alt="Moneyara Research" className="client-login-logo-img" />
                </div>
                <div className="otp-icon-header">
                  <KeyRound size={22} className="text-emerald-500" />
                </div>
                <h2>Two-Step Verification</h2>
                <p>
                  A 4-digit verification code was sent to <strong className="text-slate-800">{email}</strong>
                </p>
              </div>

              {noticeMessage && (
                <div
                  className="client-access-notice-box"
                  style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#b91c1c',
                    fontSize: '13px',
                    lineHeight: '1.45',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    marginBottom: '18px',
                    boxShadow: '0 1px 3px rgba(239, 68, 68, 0.08)',
                  }}
                >
                  <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#dc2626' }} />
                  <div>
                    <strong style={{ display: 'block', fontWeight: 700, marginBottom: '2px', color: '#991b1b' }}>
                      Access Denied
                    </strong>
                    <span>{noticeMessage}</span>
                  </div>
                </div>
              )}

              <div className="upzet-otp-boxes">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={inputRefs[idx]}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleDigitChange(idx, e.target.value)}
                    onKeyDown={e => handleKeyDown(idx, e)}
                    className={`upzet-otp-digit ${digit ? 'filled' : ''}`}
                    disabled={busy}
                    autoFocus={idx === 0}
                  />
                ))}
              </div>

              {errors.otp && <p className="upzet-field-error text-center">{errors.otp[0]}</p>}

              <button type="submit" className="upzet-btn-primary" disabled={busy || otp.join('').length !== 4}>
                {busy ? (
                  <>
                    <span className="upzet-spinner-sm" />
                    <span>Entering Client Portal…</span>
                  </>
                ) : (
                  <>
                    <span>Confirm & Enter Dashboard</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="upzet-otp-actions">
                <button
                  type="button"
                  className="upzet-link-btn"
                  onClick={resendCode}
                  disabled={resending || busy}
                >
                  <RefreshCw size={14} className={resending ? 'rotating' : ''} />
                  <span>{resending ? 'Resending…' : 'Resend Code'}</span>
                </button>

                <button
                  type="button"
                  className="upzet-link-btn text-muted"
                  onClick={() => {
                    setStep('credentials');
                  }}
                  disabled={busy}
                >
                  <ArrowLeft size={14} />
                  <span>Back to login</span>
                </button>
              </div>
            </form>
          ) : (
            /* STEP 3: Forgot Password Request */
            <form onSubmit={handleForgotSubmit} className="upzet-form">
              <div className="upzet-card-title">
                <div className="client-login-logo-box">
                  <img src={logo || "/client-logo.png"} alt="Moneyara Research" className="client-login-logo-img" />
                </div>
                <h2>Reset Password</h2>
                <p>Enter your registered email address to receive a 5-minute password reset link.</p>
              </div>

              {noticeMessage && (
                <div
                  className="client-access-notice-box"
                  style={{
                    padding: '12px 14px',
                    borderRadius: '8px',
                    background: 'rgba(239, 68, 68, 0.08)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    color: '#b91c1c',
                    fontSize: '13px',
                    lineHeight: '1.45',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '10px',
                    marginBottom: '18px',
                    boxShadow: '0 1px 3px rgba(239, 68, 68, 0.08)',
                  }}
                >
                  <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#dc2626' }} />
                  <div>
                    <strong style={{ display: 'block', fontWeight: 700, marginBottom: '2px', color: '#991b1b' }}>
                      Access Denied
                    </strong>
                    <span>{noticeMessage}</span>
                  </div>
                </div>
              )}

              <div className="upzet-field-group">
                <label htmlFor="client-forgot-email">Registered Email</label>
                <div className="upzet-input-icon-box">
                  <Mail className="input-icon" size={16} />
                  <input
                    id="client-forgot-email"
                    type="email"
                    required
                    placeholder="client@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                  />
                </div>
                {errors.email && <small className="upzet-field-error">{errors.email[0]}</small>}
              </div>

              <button type="submit" className="upzet-btn-primary" disabled={busy}>
                {busy ? (
                  <>
                    <span className="upzet-spinner-sm" />
                    <span>Sending Reset Link…</span>
                  </>
                ) : (
                  <>
                    <span>Send Password Reset Link</span>
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              <div className="upzet-otp-actions" style={{ justifyContent: 'center' }}>
                <button
                  type="button"
                  className="upzet-link-btn text-muted"
                  onClick={() => {
                    setStep('credentials');
                    setErrors({});
                  }}
                  disabled={busy}
                >
                  <ArrowLeft size={14} />
                  <span>Back to login</span>
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="upzet-copyright-note">
          <p>© {new Date().getFullYear()} Moneyara Research. All rights reserved.</p>
        </div>
      </div>
    </main>
  );
}
