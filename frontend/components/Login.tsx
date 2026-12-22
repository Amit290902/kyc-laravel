'use client';

import { useState, useRef, type FormEvent } from 'react';
import { ArrowRight, Lock, Mail, KeyRound, ArrowLeft, RefreshCw, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { api, ApiError, errorMessage, setAdminToken } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { Admin, ApiResult, LoginOtpData, FieldErrors } from '@/lib/types';

type LoginProps = {
  onLogin: (admin: Admin) => void;
  adminLogo?: string;
  portalType: 'super_admin' | 'admin';
};

export default function Login({ onLogin, adminLogo, portalType }: LoginProps) {
  const isSuperAdmin = portalType === 'super_admin';
  const apiBase = isSuperAdmin ? '/api/super-admin' : '/api/admin';
  const [step, setStep] = useState<'credentials' | 'otp'>('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState<string[]>(['', '', '', '']);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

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

    try {
      const result = await api<ApiResult<LoginOtpData>>('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }, apiBase);

      if (result?.data?.requires_otp) {
        setStep('otp');
        const autoOtp = result.data.otp && result.data.otp.length === 4 ? result.data.otp.split('') : ['', '', '', ''];
        setOtp(autoOtp);
        void toast(result.data.otp ? 'Verification code autofilled.' : 'Verification code sent to your registered email address.');
        setTimeout(() => {
          inputRefs[0].current?.focus();
        }, 150);
      } else if (result?.message) {
        void toast(result.message, 'error');
      }
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.errors);
      void toast(errorMessage(error), 'error');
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

    try {
      const result = await api<ApiResult<Admin & { token?: string }>>('/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: targetEmail, otp: otpCode }),
      }, apiBase);

      if (result.data?.token) {
        setAdminToken(result.data.token);
      }

      void toast(result.message || 'Verification successful!');
      onLogin(result.data);
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.errors);
      void toast(errorMessage(error), 'error');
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
    try {
      const result = await api<ApiResult<{ email: string; otp?: string }>>('/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }, apiBase);
      const autoOtp = result?.data?.otp && result.data.otp.length === 4 ? result.data.otp.split('') : ['', '', '', ''];
      setOtp(autoOtp);
      void toast(result?.data?.otp ? 'New verification code autofilled.' : 'A new 4-digit code has been dispatched to your email.');
      setTimeout(() => {
        inputRefs[0].current?.focus();
      }, 150);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setResending(false);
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
                  <img src={adminLogo && adminLogo !== '/admin-logo-white.png' ? adminLogo : "/client-logo.png"} alt="Moneyara Research" className="client-login-logo-img" />
                </div>
                <h2>{isSuperAdmin ? 'Super Admin Login' : 'Admin Login'}</h2>
                <p>{isSuperAdmin ? 'Enter your authorized credentials to access the Super Admin console.' : 'Enter your Admin credentials to access the messaging panel.'}</p>
              </div>

              <div className="upzet-field-group">
                <label htmlFor="admin-email">Email Address</label>
                <div className="upzet-input-icon-box">
                  <Mail className="input-icon" size={16} />
                  <input
                    id="admin-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                  />
                </div>
                {errors.email && <small className="upzet-field-error">{errors.email[0]}</small>}
              </div>

              <div className="upzet-field-group">
                <label htmlFor="admin-password">{isSuperAdmin ? 'Master Password' : 'Password'}</label>
                <div className="upzet-input-icon-box">
                  <Lock className="input-icon" size={16} />
                  <input
                    id="admin-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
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

              <div className="upzet-form-remember">
                <label className="remember-checkbox">
                  <input type="checkbox" defaultChecked />
                  <span>Remember me</span>
                </label>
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
          ) : (
            /* STEP 2: 4-Digit OTP Verification (Manual Entry) */
            <form onSubmit={handleOtpSubmit} className="upzet-form">
              <div className="upzet-card-title">
                <div className="client-login-logo-box">
                  <img src={adminLogo && adminLogo !== '/admin-logo-white.png' ? adminLogo : "/client-logo.png"} alt="Moneyara Research" className="client-login-logo-img" />
                </div>
                <div className="otp-icon-header">
                  <KeyRound size={22} className="text-emerald-500" />
                </div>
                <h2>Two-Step Verification</h2>
                <p>
                  A 4-digit verification code was sent to <strong className="text-slate-800">{email}</strong>
                </p>
              </div>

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
                    <span>{isSuperAdmin ? 'Entering Super Admin Panel…' : 'Entering Admin Panel…'}</span>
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
          )}
        </div>

        <div className="upzet-copyright-note">
          <p>© {new Date().getFullYear()} Moneyara Research. All rights reserved.</p>
        </div>
      </div>
    </main>
  );
}
