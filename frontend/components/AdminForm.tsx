'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft, User as UserIcon, Mail, Lock, ShieldCheck } from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { Admin, ApiResult, FieldErrors } from '@/lib/types';

interface AdminFormProps {
  admin: Admin | null; // null for Create, Admin for Edit
  onBack: () => void;
  onSaved: () => void;
}

export default function AdminForm({ admin, onBack, onSaved }: AdminFormProps) {
  const isEdit = !!admin;

  // Form states
  const [name, setName] = useState(admin?.name ?? '');
  const [email, setEmail] = useState(admin?.email ?? '');
  const [password, setPassword] = useState('');

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const payload: { name: string; email: string; password?: string } = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
    };

    if (password.trim()) {
      payload.password = password.trim();
    }

    try {
      const endpoint = isEdit ? `/admin-accounts/${admin.id}` : '/admin-accounts';
      const result = await api<ApiResult<Admin>>(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });

      void toast(result.message || (isEdit ? 'Admin updated successfully.' : 'Admin created successfully.'));
      onSaved();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors);
      }
      void toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">{isEdit ? 'Edit Admin' : 'Add New Admin'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Admins"
            aria-label="Back to Admins"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Admins
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit Admin' : 'Add New Admin'}</strong>
          </div>
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="user-form-grid" style={{ gridTemplateColumns: '1fr' }}>
        <div className="user-form-left" style={{ maxWidth: '800px', width: '100%', margin: '0 auto' }}>
          {/* Card: Admin Information */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge" style={{ background: 'rgba(99, 102, 241, 0.12)', color: '#6366f1' }}>
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2>Admin Information</h2>
                <p>
                  {isEdit
                    ? 'Update administrative account credentials and profile details.'
                    : 'Fill in the details to create a new administrative staff account.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Full Name */}
              <div className="form-field-group">
                <label htmlFor="admin_name">
                  Full Name <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <UserIcon size={16} className="input-lead-icon" />
                  <input
                    id="admin_name"
                    type="text"
                    placeholder="Enter full name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    maxLength={120}
                    required
                  />
                </div>
                {errors.name && <small className="field-error-text">{errors.name[0]}</small>}
              </div>

              {/* Email Address */}
              <div className="form-field-group">
                <label htmlFor="admin_email">
                  Email Address <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Mail size={16} className="input-lead-icon" />
                  <input
                    id="admin_email"
                    type="email"
                    placeholder="Enter admin email address"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    maxLength={255}
                    required
                  />
                </div>
                {errors.email && <small className="field-error-text">{errors.email[0]}</small>}
              </div>

              {/* Password */}
              <div className="form-field-group">
                <label htmlFor="admin_password">
                  Password {isEdit ? <span className="text-muted" style={{ fontWeight: 'normal', fontSize: '12px' }}>(Leave blank to keep existing password)</span> : <span className="text-danger">*</span>}
                </label>
                <div className="input-icon-wrap">
                  <Lock size={16} className="input-lead-icon" />
                  <input
                    id="admin_password"
                    type="password"
                    placeholder={isEdit ? '••••••••' : 'Enter account password (min. 8 characters)'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    minLength={8}
                    maxLength={72}
                    required={!isEdit}
                  />
                </div>
                {errors.password && <small className="field-error-text">{errors.password[0]}</small>}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="user-form-actions-bar" style={{ maxWidth: '800px', width: '100%', margin: '0 auto' }}>
          <button type="button" className="upzet-btn-secondary" onClick={onBack} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="upzet-btn-primary" disabled={busy}>
            {busy ? (
              <>
                <span className="upzet-spinner-sm" />
                <span>{isEdit ? 'Saving Changes…' : 'Creating Admin…'}</span>
              </>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create Admin'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
