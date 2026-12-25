'use client';

import { useState, useRef, useEffect, type FormEvent } from 'react';
import { motion, easeOut } from 'framer-motion';
import { MoveRight, Lock, Mail, KeyRound, ArrowLeft, RefreshCw, ShieldCheck, ShieldAlert, Eye, EyeOff } from 'lucide-react';
import { ArrowIcon } from '@/components/ui/skiper-ui/skiper99';
import { SkiperInput, SkiperOtpDigit } from '@/components/v1/skiper68';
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
      document.title = 'Worth Market Research';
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

  // Motion variants from @spectrumui/login-card
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        duration: 0.7,
        staggerChildren: 0.08,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: easeOut },
    },
  };

  const buttonVariants = {
    hover: {
      scale: 1.015,
      transition: { duration: 0.2 },
    },
    tap: { scale: 0.985 },
  };

  // Submit credentials (Step 1)
  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setErrors({});
    setNoticeMessage(null);

    try {
      const result = await clientApi<ApiResult<LoginOtpData & ClientUser & { token?: string }>>('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      if (result?.data?.requires_otp) {
        setStep('otp');
        setOtp(['', '', '', '']);
        setNoticeMessage(null);
        if (result.data.dev_otp) {
          const code = result.data.dev_otp.replace(/\D/g, '').slice(0, 4);
          setOtp(code.split(''));
          await verifyOtpCode(email, code);
          return;
        }
        void toast('Verification code dispatched to your registered email address.');
        setTimeout(() => {
          inputRefs[0].current?.focus();
        }, 150);
      } else if (result?.data?.token) {
        try {
          localStorage.removeItem('admin_impersonating');
          localStorage.removeItem('impersonated_user_name');
          localStorage.removeItem('impersonated_user_id');
          sessionStorage.removeItem('admin_impersonating');
          document.cookie = 'admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        } catch {}
        setClientToken(result.data.token);
        void toast(result?.message || 'Login successful!');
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
      const result = await clientApi<ApiResult<{ email: string; dev_otp?: string }>>('/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });

      if (result.data?.dev_otp) {
        const code = result.data.dev_otp.replace(/\D/g, '').slice(0, 4);
        setOtp(code.split(''));
        await verifyOtpCode(email, code);
        return;
      }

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
    const enteredDigits = value.replace(/\D/g, '').slice(0, 4);
    if (enteredDigits.length > 1) {
      const updated = [...otp];
      enteredDigits.split('').forEach((digit, offset) => {
        if (index + offset < updated.length) updated[index + offset] = digit;
      });
      setOtp(updated);
      setNoticeMessage(null);

      const code = updated.join('');
      if (code.length === 4 && !updated.includes('') && !busy) {
        void verifyOtpCode(email, code);
      }
      return;
    }

    const char = enteredDigits.slice(-1);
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

  const logoSrc = logo || '/branding-asset/site_logo';

  return (
    <main className="spectrum-login-wrapper">
      <div className="spectrum-bg-glow-1" />
      <div className="spectrum-bg-glow-2" />

      <div className="spectrum-login-main-layout">
        <div className="spectrum-login-split-container">
          {/* Left Column: Client Portal Banner Image */}
          <div className="spectrum-showcase-column">
            <div className="portal-login-banner-card">
              <img
                src="/admin-app/login-assets/client-login-banner.png"
                alt="Client Portal"
                className="portal-login-banner-img"
                loading="eager"
              />
            </div>
          </div>

          {/* Right Column: Existing Login Form (Unchanged UI and Backend Connection) */}
          <div className="spectrum-form-column">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="spectrum-card"
            >
          {step === 'credentials' ? (
            /* STEP 1: Email and Password */
            <form onSubmit={submitCredentials} className="spectrum-form" autoComplete="off">
              <motion.div variants={itemVariants} style={{ textAlign: 'center' }}>
                <div className="spectrum-logo-badge">
                  <img
                    src={logoSrc}
                    alt="Worth Market Research"
                  />
                </div>
                <div className="spectrum-portal-tag">
                  <span>Client Login</span>
                </div>
                <div className="spectrum-card-title">
                  <h1>Welcome back</h1>
                  <p>Sign in to access your portfolio, live advisory signals & compliance records</p>
                </div>
              </motion.div>

              {noticeMessage && (
                <motion.div variants={itemVariants} className="spectrum-alert-notice">
                  <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#f87171' }} />
                  <div>
                    <strong style={{ display: 'block', fontWeight: 600, color: '#ffffff', marginBottom: '2px' }}>
                      Access Notice
                    </strong>
                    <span>{noticeMessage}</span>
                  </div>
                </motion.div>
              )}

              <motion.div variants={itemVariants} className="spectrum-field">
                <label htmlFor="client-email">Registered Email</label>
                <div className="spectrum-input-wrapper">
                  <SkiperInput
                    id="client-email"
                    name="email"
                    type="email"
                    autoComplete="new-password"
                    placeholder="Enter your email address"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      setNoticeMessage(null);
                    }}
                    required
                    className="spectrum-input"
                  />
                  <Mail className="spectrum-input-icon" size={17} />
                </div>
                {errors.email && <div className="spectrum-field-error">{errors.email[0]}</div>}
              </motion.div>

              <motion.div variants={itemVariants} className="spectrum-field">
                <label htmlFor="client-password">Password</label>
                <div className="spectrum-input-wrapper">
                  <input
                    id="client-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => {
                      setPassword(e.target.value);
                      setNoticeMessage(null);
                    }}
                    required
                    className="spectrum-input"
                  />
                  <Lock className="spectrum-input-icon" size={17} />
                  <button
                    type="button"
                    className="spectrum-input-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <div className="spectrum-field-error">{errors.password[0]}</div>}
              </motion.div>

              <motion.div variants={itemVariants} className="spectrum-form-row">
                <label className="spectrum-checkbox-label">
                  <input type="checkbox" defaultChecked />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('');
                    setStep('forgot');
                    setErrors({});
                    setNoticeMessage(null);
                  }}
                  className="spectrum-link-btn"
                >
                  Forgot Password?
                </button>
              </motion.div>

              <motion.div variants={itemVariants} style={{ display: 'flex', justifyContent: 'center' }}>
                <motion.button
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap"
                  type="submit"
                  className="spectrum-btn-submit"
                  disabled={busy}
                >
                  <span style={{ fontWeight: 600 }}>
                    {busy ? 'Signing in…' : 'Sign in'}
                  </span>
                </motion.button>
              </motion.div>
            </form>
          ) : step === 'otp' ? (
            /* STEP 2: 4-Digit OTP Verification */
            <form onSubmit={handleOtpSubmit} className="spectrum-form">
              <motion.div variants={itemVariants} style={{ textAlign: 'center' }}>
                <div className="spectrum-logo-badge">
                  <KeyRound size={28} style={{ color: '#10b981' }} />
                </div>
                <div className="spectrum-portal-tag">
                  <span>Step 2 of 2</span>
                </div>
                <div className="spectrum-card-title">
                  <h1>Two-Step Verification</h1>
                  <p>
                    A 4-digit verification code has been dispatched to{' '}
                    <strong style={{ color: '#f8fafc' }}>{email}</strong>
                  </p>
                </div>
              </motion.div>

              {noticeMessage && (
                <motion.div variants={itemVariants} className="spectrum-alert-notice">
                  <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#f87171' }} />
                  <div>
                    <strong style={{ display: 'block', fontWeight: 600, color: '#ffffff', marginBottom: '2px' }}>
                      Notice
                    </strong>
                    <span>{noticeMessage}</span>
                  </div>
                </motion.div>
              )}

              <motion.div variants={itemVariants}>
                <div className="spectrum-otp-container">
                  {otp.map((digit, idx) => (
                    <SkiperOtpDigit
                      key={idx}
                      ref={inputRefs[idx]}
                      digit={digit}
                      onChange={e => handleDigitChange(idx, e.target.value)}
                      onKeyDown={e => handleKeyDown(idx, e)}
                      className={`spectrum-otp-digit ${digit ? 'filled' : ''}`}
                      autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                      maxLength={idx === 0 ? 4 : 1}
                      disabled={busy}
                      autoFocus={idx === 0}
                    />
                  ))}
                </div>
                {errors.otp && (
                  <p className="spectrum-field-error" style={{ textAlign: 'center', paddingLeft: 0 }}>
                    {errors.otp[0]}
                  </p>
                )}
              </motion.div>

              <motion.div variants={itemVariants} style={{ display: 'flex', justifyContent: 'center' }}>
                <motion.button
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap"
                  type="submit"
                  className="spectrum-btn-submit"
                  disabled={busy || otp.join('').length !== 4}
                >
                  <span style={{ fontWeight: 600 }}>
                    {busy ? 'Entering Client Portal…' : 'Confirm & Enter Dashboard'}
                  </span>
                </motion.button>
              </motion.div>

              <motion.div variants={itemVariants} className="spectrum-otp-nav">
                <button
                  type="button"
                  className="spectrum-nav-link accent"
                  onClick={resendCode}
                  disabled={resending || busy}
                >
                  <RefreshCw
                    size={14}
                    style={{
                      animation: resending ? 'spin 1s linear infinite' : 'none',
                    }}
                  />
                  <span>{resending ? 'Resending…' : 'Resend Code'}</span>
                </button>

                <button
                  type="button"
                  className="spectrum-nav-link"
                  onClick={() => {
                    setStep('credentials');
                    setNoticeMessage(null);
                  }}
                  disabled={busy}
                >
                  <ArrowLeft size={14} />
                  <span>Back to login</span>
                </button>
              </motion.div>
            </form>
          ) : (
            /* STEP 3: Forgot Password Request */
            <form onSubmit={handleForgotSubmit} className="spectrum-form" autoComplete="off">
              <motion.div variants={itemVariants} style={{ textAlign: 'center' }}>
                <div className="spectrum-logo-badge">
                  <Mail size={28} style={{ color: '#10b981' }} />
                </div>
                <div className="spectrum-portal-tag">
                  <span>Password Assistance</span>
                </div>
                <div className="spectrum-card-title">
                  <h1>Reset Password</h1>
                  <p>Enter your registered email address to receive a secure 5-minute recovery link</p>
                </div>
              </motion.div>

              {noticeMessage && (
                <motion.div variants={itemVariants} className="spectrum-alert-notice">
                  <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px', color: '#f87171' }} />
                  <div>
                    <strong style={{ display: 'block', fontWeight: 600, color: '#ffffff', marginBottom: '2px' }}>
                      Notice
                    </strong>
                    <span>{noticeMessage}</span>
                  </div>
                </motion.div>
              )}

              <motion.div variants={itemVariants} className="spectrum-field">
                <label htmlFor="client-forgot-email">Registered Email</label>
                <div className="spectrum-input-wrapper">
                  <input
                    id="client-forgot-email"
                    name="recovery-email"
                    type="email"
                    autoComplete="new-password"
                    required
                    placeholder="Enter your email address"
                    value={email}
                    onChange={e => {
                      setEmail(e.target.value);
                      setNoticeMessage(null);
                    }}
                    className="spectrum-input"
                  />
                  <Mail className="spectrum-input-icon" size={17} />
                </div>
                {errors.email && <div className="spectrum-field-error">{errors.email[0]}</div>}
              </motion.div>

              <motion.div variants={itemVariants} style={{ display: 'flex', justifyContent: 'center' }}>
                <motion.button
                  variants={buttonVariants}
                  whileHover="hover"
                  whileTap="tap"
                  type="submit"
                  className="spectrum-btn-submit"
                  disabled={busy}
                >
                  <span style={{ fontWeight: 600 }}>
                    {busy ? 'Sending Reset Link…' : 'Send Recovery Link'}
                  </span>
                </motion.button>
              </motion.div>

              <motion.div variants={itemVariants} style={{ display: 'flex', justifyContent: 'center', marginTop: '14px' }}>
                <button
                  type="button"
                  className="spectrum-nav-link"
                  onClick={() => {
                    setStep('credentials');
                    setErrors({});
                    setNoticeMessage(null);
                  }}
                  disabled={busy}
                >
                  <ArrowLeft size={14} />
                  <span>Back to login</span>
                </button>
              </motion.div>
            </form>
          )}
          </motion.div>
        </div>
      </div>

      <div className="spectrum-copyright">
        <p>© {new Date().getFullYear()} Worth Market Research. All rights reserved.</p>
      </div>
    </div>
  </main>
);
}
