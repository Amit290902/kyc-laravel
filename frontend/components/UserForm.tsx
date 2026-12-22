'use client';

import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  User as UserIcon,
  Mail,
  Phone,
  UploadCloud,
  Trash2,
  Key,
  RefreshCw,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, User, UserStatus } from '@/lib/types';

interface UserFormProps {
  user: User | null; // null for Create, User for Edit
  onBack: () => void;
  onSaved: () => void;
}

export default function UserForm({ user, onBack, onSaved }: UserFormProps) {
  const isEdit = !!user;

  // Form states
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [status, setStatus] = useState<UserStatus>(user?.status ?? 'active');
  const [sos, setSos] = useState(user?.sos ?? '');

  // Profile Image states
  const [preview, setPreview] = useState<string | null>(user?.profile_image ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Cleanup object URLs to avoid memory leaks
  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // Handle image file selection
  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      void toast('Image file must be less than 2 MB.', 'error');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      void toast('Only JPG, PNG and WebP images are allowed.', 'error');
      return;
    }

    setSelectedFile(file);
    setRemoveImage(false);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
  }

  // Remove selected image (dustbin button action)
  function handleRemoveImage() {
    if (preview && preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }
    setPreview(null);
    setSelectedFile(null);
    setRemoveImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    void toast('Image removed. Click save to apply changes.');
  }

  // Form submission
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    if (phone.trim() && !/^\d{10}$/.test(phone.trim())) {
      setErrors({ phone: ['Please enter a valid 10-digit mobile number.'] });
      setBusy(false);
      return;
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('email', email);
    if (phone) formData.append('phone', phone);
    formData.append('status', status);
    if (sos) formData.append('sos', sos);

    if (selectedFile) {
      formData.append('profile_image', selectedFile);
    }

    if (removeImage) {
      formData.append('remove_image', '1');
    }

    if (isEdit) {
      formData.append('_method', 'PUT');
    }

    try {
      const endpoint = isEdit ? `/users/${user.uuid}` : '/users';
      const result = await api<ApiResult<User>>(endpoint, {
        method: 'POST',
        body: formData,
      });

      void toast(result.message || (isEdit ? 'User updated successfully.' : 'User created successfully.'));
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
        <h1 className="user-form-title">{isEdit ? 'Edit User' : 'Add New User'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Users"
            aria-label="Back to Users"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Users
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit User' : 'Add New User'}</strong>
          </div>
        </div>
      </div>

      {/* Main Layout: Left Form Columns + Right Preview Card */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        {/* LEFT COLUMN: Input Cards */}
        <div className="user-form-left">
          {/* Card 1: User Information */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <UserIcon size={20} />
              </div>
              <div>
                <h2>User Information</h2>
                <p>
                  {isEdit
                    ? 'Update personal details and status for this client account.'
                    : 'Fill in the details to create a new client account.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Full Name */}
              <div className="form-field-group">
                <label htmlFor="name">
                  Full Name <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <UserIcon size={16} className="input-lead-icon" />
                  <input
                    id="name"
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
                <label htmlFor="email">
                  Email Address <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Mail size={16} className="input-lead-icon" />
                  <input
                    id="email"
                    type="email"
                    placeholder="Enter email address"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    maxLength={255}
                    required
                  />
                </div>
                {errors.email && <small className="field-error-text">{errors.email[0]}</small>}
              </div>

              {/* Phone Number with Country Code */}
              <div className="form-field-group">
                <label htmlFor="phone">Phone Number</label>
                <div className="input-phone-combo">
                  <div className="country-code-pill">
                    <span className="country-flag">🇮🇳</span>
                    <span className="code-text">+91</span>
                  </div>
                  <div className="input-icon-wrap flex-1">
                    <Phone size={15} className="input-lead-icon" />
                    <input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      pattern="[0-9]{10}"
                      placeholder="Enter 10-digit mobile number"
                      value={phone}
                      onChange={e => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      maxLength={10}
                    />
                  </div>
                </div>
                {errors.phone && <small className="field-error-text">{errors.phone[0]}</small>}
              </div>

              {/* Status Switcher */}
              <div className="form-field-group">
                <label>
                  Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['active', 'inactive', 'blocked'] as UserStatus[]).map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`status-pill-btn ${status === val ? `active ${val}` : ''}`}
                      onClick={() => setStatus(val)}
                    >
                      <span className={`status-dot ${val}`} />
                      <span className="capitalize">{val ? val.charAt(0).toUpperCase() + val.slice(1) : ''}</span>
                    </button>
                  ))}
                </div>
                {errors.status && <small className="field-error-text">{errors.status[0]}</small>}
              </div>

              {/* SOS Key (CRM API Authentication Token) */}
              <div className="form-field-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="user_sos">
                    SOS Key <small className="text-muted" style={{ fontWeight: 400 }}>(CRM API Authentication)</small>
                  </label>
                  <button
                    type="button"
                    style={{
                      fontSize: '11px',
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary, #0284c7)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: 0,
                    }}
                    onClick={() => {
                      const rand = 'SOS_' + Array.from(crypto.getRandomValues(new Uint8Array(10)), b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
                      setSos(rand);
                    }}
                  >
                    <RefreshCw size={12} />
                    <span>Generate Random SOS</span>
                  </button>
                </div>
                <div className="input-icon-wrap">
                  <Key size={16} className="input-lead-icon" />
                  <input
                    id="user_sos"
                    type="text"
                    placeholder="Auto-generated on save if left blank (e.g. SOS_...)"
                    value={sos}
                    onChange={e => setSos(e.target.value.toUpperCase().trim())}
                    maxLength={64}
                    style={{ fontFamily: 'monospace', letterSpacing: '0.5px' }}
                  />
                </div>
                {errors.sos && <small className="field-error-text">{errors.sos[0]}</small>}
                <small className="text-muted" style={{ fontSize: '11px', display: 'block', marginTop: '4px' }}>
                  External CRM applications authenticate and fetch this client's messages via <code>/api/v1/get-messages?sos=...</code>
                </small>
              </div>
            </div>
          </div>

          {/* Card 2: Profile Image Upload with Live Preview & Dustbin Remove Icon */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <UploadCloud size={20} />
              </div>
              <div>
                <h2>Profile Image (Optional)</h2>
                <p>Upload a profile picture. JPG, PNG or WebP, up to 2 MB.</p>
              </div>
            </div>

            <div className="profile-upload-container">
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                id="profile_image"
                name="profile_image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden-file-input"
              />

              {!preview ? (
                /* Empty Upload Dropzone */
                <label htmlFor="profile_image" className="upload-dropzone">
                  <div className="dropzone-icon-circle">
                    <UploadCloud size={28} className="text-emerald-500" />
                  </div>
                  <strong className="dropzone-text">Upload Profile Image</strong>
                  <span className="dropzone-sub">Click to browse or drag and drop</span>
                  <small className="dropzone-hint">JPG, PNG, WebP (Max 2 MB)</small>
                </label>
              ) : (
                /* Selected Image Preview with Dustbin Remove Icon below it */
                <div className="preview-container-box">
                  <div className="preview-image-wrapper">
                    <img src={preview} alt="Selected Profile" className="preview-image" />
                  </div>

                  {/* DUSTBIN / TRASH ICON BUTTON RIGHT BELOW THE PREVIEW */}
                  <div className="preview-actions-row">
                    <button
                      type="button"
                      className="dustbin-remove-btn"
                      onClick={handleRemoveImage}
                      title="Remove selected image"
                    >
                      <Trash2 size={16} />
                      <span>Remove Photo</span>
                    </button>

                    <label htmlFor="profile_image" className="change-photo-btn">
                      <UploadCloud size={15} />
                      <span>Change Photo</span>
                    </label>
                  </div>
                </div>
              )}

              {errors.profile_image && (
                <small className="field-error-text mt-2 block">{errors.profile_image[0]}</small>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="user-form-actions-bar">
          <button type="button" className="upzet-btn-secondary" onClick={onBack} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="upzet-btn-primary" disabled={busy}>
            {busy ? (
              <>
                <span className="upzet-spinner-sm" />
                <span>{isEdit ? 'Saving Changes…' : 'Creating User…'}</span>
              </>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create User'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
