'use client';

import { useState, useRef, type FormEvent } from 'react';
import { motion, easeOut } from 'framer-motion';
import { Lock, Mail, KeyRound, ArrowLeft, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { SkiperInput, SkiperOtpDigit } from '@/components/v1/skiper68';
import { api, ApiError, errorMessage, setAdminToken } from '@/lib/api';
import { toast } from '@/lib/alerts';
import MarketStreamShowcase from './MarketStreamShowcase';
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

    try {
      const result = await api<ApiResult<LoginOtpData>>('/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }, apiBase);

      if (result?.data?.requires_otp) {
        setStep('otp');
        setOtp(['', '', '', '']);
        const devOtp = result.data.dev_otp;
        if (devOtp) {
          const code = devOtp.replace(/\D/g, '').slice(0, 4);
          setOtp(code.split(''));
          await verifyOtpCode(email, code);
          return;
        }
        void toast('Verification code sent to your registered email address.');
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
      const result = await api<ApiResult<{ email: string; dev_otp?: string }>>('/resend-otp', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }, apiBase);

      if (result.data?.dev_otp) {
        const code = result.data.dev_otp.replace(/\D/g, '').slice(0, 4);
        setOtp(code.split(''));
        await verifyOtpCode(email, code);
        return;
      }

      setOtp(['', '', '', '']);
      void toast('A new 4-digit code has been dispatched to your email.');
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
    const enteredDigits = value.replace(/\D/g, '').slice(0, 4);
    if (enteredDigits.length > 1) {
      const updated = [...otp];
      enteredDigits.split('').forEach((digit, offset) => {
        if (index + offset < updated.length) updated[index + offset] = digit;
      });
      setOtp(updated);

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

  const logoSrc = adminLogo || `/branding-asset/${isSuperAdmin ? 'admin_logo' : 'regular_admin_logo'}`;

  return (
    <main className="spectrum-login-wrapper">
      <div className="spectrum-bg-glow-1" />
      <div className="spectrum-bg-glow-2" />

      <div className="spectrum-login-main-layout">
        <div className="spectrum-login-split-container">
          {/* Left Column: Super Admin Digital Dashboard Banner */}
          <div className="spectrum-showcase-column">
            <div className="portal-login-banner-card">
              <img
                src={isSuperAdmin ? '/admin-app/login-assets/super-admin-banner.jpeg' : '/admin-app/login-assets/admin-login-banner.png'}
                alt={isSuperAdmin ? 'Super Admin Digital Dashboard' : 'Admin Dashboard'}
                className="portal-login-banner-img"
                loading="eager"
              />
            </div>
          </div>

          {/* Right Column: Login Form */}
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
                  <motion.div variants={itemVariants} className="text-center" style={{ textAlign: 'center' }}>
                    <div className="spectrum-logo-badge">
                      <img
                        src={logoSrc}
                        alt="Worth Market Research"
                      />
                    </div>
                    <div className={`spectrum-portal-tag ${isSuperAdmin ? 'super-admin' : 'admin'}`}>
                      <span>{isSuperAdmin ? 'Super Admin Login' : 'Admin Login'}</span>
                    </div>
                    <div className="spectrum-card-title">
                      <h1>Welcome back</h1>
                      <p>
                        {isSuperAdmin
                          ? 'Enter your credentials to unlock administrative controls'
                          : 'Enter your credentials to access the admin console'}
                      </p>
                    </div>
                  </motion.div>

                  <motion.div variants={itemVariants} className="spectrum-field">
                    <label htmlFor="admin-email">Email Address</label>
                    <div className="spectrum-input-wrapper">
                      <SkiperInput
                        id="admin-email"
                        name="email"
                        type="email"
                        autoComplete="new-password"
                        placeholder="Enter your email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                        className="spectrum-input"
                      />
                      <Mail className="spectrum-input-icon" size={17} />
                    </div>
                    {errors.email && <div className="spectrum-field-error">{errors.email[0]}</div>}
                  </motion.div>

                  <motion.div variants={itemVariants} className="spectrum-field">
                    <label htmlFor="admin-password">Password</label>
                    <div className="spectrum-input-wrapper">
                      <input
                        id="admin-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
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
                      <span>Keep me signed in</span>
                    </label>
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
              ) : (
                /* STEP 2: 4-Digit OTP Verification */
                <form onSubmit={handleOtpSubmit} className="spectrum-form">
                  <motion.div variants={itemVariants} className="text-center" style={{ textAlign: 'center' }}>
                    <div className="spectrum-logo-badge">
                      <KeyRound size={28} style={{ color: '#6366f1' }} />
                    </div>
                    <div className="spectrum-portal-tag">
                      <span>Step 2 of 2</span>
                    </div>
                    <div className="spectrum-card-title">
                      <h1>Two-Step Verification</h1>
                      <p>
                        A 4-digit verification code has been dispatched to{' '}
                        <strong style={{ color: '#0f172a' }}>{email}</strong>
                      </p>
                    </div>
                  </motion.div>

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
                        {busy
                          ? isSuperAdmin
                            ? 'Entering Super Admin…'
                            : 'Entering Admin…'
                          : 'Confirm & Enter'}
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
                      onClick={() => setStep('credentials')}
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
