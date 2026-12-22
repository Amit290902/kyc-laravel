'use client';

import React, { useState } from 'react';
import {
  Lock,
  User as UserIcon,
  Mail,
  Phone,
  Check,
} from 'lucide-react';
import { clientApi, clientErrorMessage } from '@/lib/clientApi';
import { toast } from '@/lib/alerts';
import { initials } from '@/lib/format';
import type { ApiResult, ClientUser } from '@/lib/types';

interface ClientProfileTabProps {
  user: ClientUser;
  setUser: React.Dispatch<React.SetStateAction<ClientUser | null>>;
  isKycPending: boolean;
  isKycApproved: boolean;
}

export default function ClientProfileTab({
  user,
  setUser,
  isKycPending,
  isKycApproved,
}: ClientProfileTabProps) {
  const [profileName, setProfileName] = useState(user.name || '');
  const [profilePhone, setProfilePhone] = useState(user.phone || '');
  const [profilePassword, setProfilePassword] = useState('');
  const [profileConfirmPassword, setProfileConfirmPassword] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  async function handleProfileUpdate(e: React.FormEvent) {
    e.preventDefault();

    if (isKycPending && !profilePassword) {
      void toast('KYC is currently under review. Enter a new password to update your login password.', 'error');
      return;
    }

    if (profilePassword && profilePassword !== profileConfirmPassword) {
      void toast('Passwords do not match.', 'error');
      return;
    }

    if (!isKycPending && profilePhone.trim() && !/^\d{10}$/.test(profilePhone.trim())) {
      void toast('Please enter a valid 10-digit mobile number.', 'error');
      return;
    }

    setProfileSaving(true);
    try {
      const payload: Record<string, string | undefined> = {
        password: profilePassword || undefined,
        password_confirmation: profileConfirmPassword || undefined,
      };

      if (!isKycPending) {
        payload.name = profileName;
        payload.email = user.email;
        payload.phone = profilePhone;
      }

      const res = await clientApi<ApiResult<ClientUser>>('/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      if (res.data) {
        setUser(res.data);
        if (res.data.name) setProfileName(res.data.name);
        if (res.data.phone) setProfilePhone(res.data.phone);
      }
      setProfilePassword('');
      setProfileConfirmPassword('');
      void toast(res.message || (isKycPending ? 'Password updated successfully!' : 'Profile details saved successfully!'));
    } catch (err) {
      void toast(clientErrorMessage(err), 'error');
    } finally {
      setProfileSaving(false);
    }
  }

  return (
    <div className="upzet-users-view">
      {isKycPending ? (
        <div
          style={{
            maxWidth: '840px',
            margin: '0 auto 20px',
            background: 'rgba(245, 158, 11, 0.1)',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            borderRadius: '10px',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <Lock size={20} style={{ color: '#d97706', flexShrink: 0 }} />
          <span style={{ fontSize: '13px', color: 'var(--text-main)', lineHeight: 1.5 }}>
            <strong style={{ color: '#d97706' }}>KYC Under Review:</strong> Your KYC documents are currently being verified by compliance. Your full name and phone number are read-only. You can change your password below. Once approved, you can edit your profile details.
          </span>
        </div>
      ) : !isKycApproved ? (
        <div
          style={{
            maxWidth: '840px',
            margin: '0 auto 20px',
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '10px',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <Lock size={20} style={{ color: '#d97706', flexShrink: 0 }} />
          <span style={{ fontSize: '13px', color: '#92400e' }}>
            <strong>Notice:</strong> Complete your KYC verification to activate full research and advisory workstation access.
          </span>
        </div>
      ) : null}

      <div className="upzet-card" style={{ maxWidth: '840px', margin: '0 auto', width: '100%', padding: '28px' }}>
        <div className="dialog-top-bar" style={{ marginBottom: '18px' }}>
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">ACCOUNT PROFILE</span>
            <span className="nav-badge-green">CLIENT WORKSTATION</span>
          </div>
        </div>

        {/* Profile Header */}
        <div className="user-show-profile" style={{ marginBottom: '24px' }}>
          <div className="show-avatar-large">
            <span className="show-avatar-initials">{initials(user.name)}</span>
          </div>
          <h2 className="show-user-name" style={{ fontSize: '20px' }}>{user.name}</h2>
          <span className="show-user-role">{user.email}</span>
        </div>

        {/* Account Details & Edit Form */}
        <form onSubmit={handleProfileUpdate} className="upzet-form">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
            {/* Client Full Name */}
            <div className="upzet-field-group">
              <label>
                Client Full Name {isKycPending && <span style={{ fontSize: '11px', color: '#d97706', fontWeight: 500 }}>(Read-only during review)</span>}
              </label>
              <div className="upzet-input-with-icon">
                <UserIcon className="input-icon" size={16} />
                <input
                  type="text"
                  value={profileName}
                  onChange={e => setProfileName(e.target.value)}
                  disabled={isKycPending}
                  readOnly={isKycPending}
                  style={isKycPending ? { opacity: 0.7, cursor: 'not-allowed', background: 'var(--bg-app)' } : undefined}
                  required
                />
              </div>
            </div>

            {/* Registered Email */}
            <div className="upzet-field-group">
              <label>Registered Email</label>
              <div className="upzet-input-with-icon">
                <Mail className="input-icon" size={16} />
                <input
                  type="email"
                  value={user.email}
                  readOnly
                  disabled
                  style={{ opacity: 0.75, cursor: 'not-allowed', background: 'var(--bg-app)' }}
                />
              </div>
            </div>

            {/* Phone Number */}
            <div className="upzet-field-group">
              <label>
                Phone Number {isKycPending && <span style={{ fontSize: '11px', color: '#d97706', fontWeight: 500 }}>(Read-only during review)</span>}
              </label>
              <div className="upzet-input-with-icon">
                <Phone className="input-icon" size={16} />
                <input
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]{10}"
                  maxLength={10}
                  value={profilePhone}
                  onChange={e => setProfilePhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  disabled={isKycPending}
                  readOnly={isKycPending}
                  style={isKycPending ? { opacity: 0.7, cursor: 'not-allowed', background: 'var(--bg-app)' } : undefined}
                  placeholder="Enter 10-digit mobile number"
                />
              </div>
            </div>
          </div>

          {/* Security Section */}
          <div style={{ marginTop: '16px', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px', flexWrap: 'wrap', gap: '8px' }}>
              <h4 style={{ fontSize: '14px', margin: 0 }}>Security &amp; Password</h4>
              {isKycPending && (
                <span style={{ fontSize: '11.5px', color: '#10b981', fontWeight: 600, background: 'rgba(16, 185, 129, 0.1)', padding: '2px 8px', borderRadius: '4px' }}>
                  ✓ Available to change
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '12px' }}>
              {isKycPending
                ? 'Enter a new password below to change your login password while KYC is under review.'
                : 'Leave blank if you do not want to change your login password.'}
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
              <div className="upzet-field-group">
                <label>New Password {isKycPending && <span className="text-danger">*</span>}</label>
                <div className="upzet-input-with-icon">
                  <Lock className="input-icon" size={16} />
                  <input
                    type="password"
                    placeholder="Enter new password"
                    value={profilePassword}
                    onChange={e => setProfilePassword(e.target.value)}
                    required={isKycPending}
                  />
                </div>
              </div>

              <div className="upzet-field-group">
                <label>Confirm New Password {isKycPending && <span className="text-danger">*</span>}</label>
                <div className="upzet-input-with-icon">
                  <Lock className="input-icon" size={16} />
                  <input
                    type="password"
                    placeholder="Repeat new password"
                    value={profileConfirmPassword}
                    onChange={e => setProfileConfirmPassword(e.target.value)}
                    required={isKycPending}
                  />
                </div>
              </div>
            </div>
          </div>

          <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="upzet-btn-primary" disabled={profileSaving}>
              {profileSaving ? (
                <>
                  <span className="upzet-spinner-sm" />
                  <span>Saving Changes…</span>
                </>
              ) : (
                <>
                  <span>{isKycPending ? 'Update Password' : 'Save Profile Updates'}</span>
                  <Check size={16} />
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
