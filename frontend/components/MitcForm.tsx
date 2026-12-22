'use client';

import { useState, useEffect, useRef, type FormEvent } from 'react';
import {
  ArrowLeft,
  FileCheck2,
  User as UserIcon,
  CreditCard,
  Calendar,
  MapPin,
  Clock,
  Phone,
  Mail,
  Upload,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  X,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, MitcProfile, MitcVerificationStatus, KycUserSummary } from '@/lib/types';

const REJECT_PRESETS = [
  'Signature specimen blurry / illegible',
  'PAN card mismatch / invalid PAN details',
  'Applicant name mismatch with official records',
  'Incomplete or inaccurate residential address',
  'Declaration terms conflict / incomplete',
];

interface MitcFormProps {
  profile: MitcProfile | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function MitcForm({ profile, onBack, onSaved }: MitcFormProps) {
  const isEdit = !!profile;

  // Form states
  const [userId, setUserId] = useState<number | ''>(profile?.user_id ?? '');
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [fatherName, setFatherName] = useState(profile?.father_name ?? '');
  const [dob, setDob] = useState(profile?.date_of_birth ? profile.date_of_birth.slice(0, 10) : '');
  const [mobile, setMobile] = useState(profile?.mobile ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [panNumber, setPanNumber] = useState(profile?.pan_number ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [verificationStatus, setVerificationStatus] = useState<MitcVerificationStatus>(
    profile?.verification_status ?? 'pending'
  );
  const [rejectionReason, setRejectionReason] = useState(profile?.rejection_reason ?? '');
  const [adminRemarks, setAdminRemarks] = useState(profile?.admin_remarks ?? '');

  // Rejection Modal State
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [tempReason, setTempReason] = useState(profile?.rejection_reason ?? '');
  const [tempRemarks, setTempRemarks] = useState(profile?.admin_remarks ?? '');
  const [modalError, setModalError] = useState('');

  // Digital Signature file
  const [signatureFile, setSignatureFile] = useState<File | null>(null);
  const [signaturePreviewUrl, setSignaturePreviewUrl] = useState<string | null>(null);
  const [removeSignature, setRemoveSignature] = useState(false);

  const signatureInputRef = useRef<HTMLInputElement>(null);

  // Eligible Users for dropdown
  const [users, setUsers] = useState<KycUserSummary[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Synchronize form states when profile prop changes
  useEffect(() => {
    if (profile) {
      setUserId(profile.user_id ?? '');
      setFullName(profile.full_name ?? '');
      setFatherName(profile.father_name ?? '');
      setDob(profile.date_of_birth ? profile.date_of_birth.slice(0, 10) : '');
      setMobile(profile.mobile ?? '');
      setEmail(profile.email ?? '');
      setPanNumber(profile.pan_number ?? '');
      setAddress(profile.address ?? '');
      setVerificationStatus(profile.verification_status ?? 'pending');
      setRejectionReason(profile.rejection_reason ?? '');
      setAdminRemarks(profile.admin_remarks ?? '');
      setRemoveSignature(false);
      setSignatureFile(null);
    } else {
      setUserId('');
      setFullName('');
      setFatherName('');
      setDob('');
      setMobile('');
      setEmail('');
      setPanNumber('');
      setAddress('');
      setVerificationStatus('pending');
      setRejectionReason('');
      setAdminRemarks('');
      setRemoveSignature(false);
      setSignatureFile(null);
    }
  }, [profile]);

  // Fetch eligible users
  useEffect(() => {
    let active = true;
    async function fetchUsers() {
      setLoadingUsers(true);
      try {
        const res = await api<ApiResult<KycUserSummary[]>>('/mitc-profiles/eligible-users');
        if (active) {
          setUsers(res.data);
          if (profile?.user && !res.data.some(u => u.id === profile.user_id)) {
            setUsers([
              {
                id: profile.user.id,
                uuid: profile.user.uuid,
                name: profile.user.name,
                email: profile.user.email,
                phone: profile.user.phone ?? null,
                status: 'active',
              },
              ...res.data,
            ]);
          }
        }
      } catch (err) {
        if (active) {
          void toast(errorMessage(err), 'error');
        }
      } finally {
        if (active) {
          setLoadingUsers(false);
        }
      }
    }
    void fetchUsers();
    return () => {
      active = false;
    };
  }, [profile]);

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      if (signaturePreviewUrl && signaturePreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(signaturePreviewUrl);
      }
    };
  }, [signaturePreviewUrl]);

  // When client changes from dropdown, prefill details if empty
  function handleSelectClient(selectedId: number | '') {
    setUserId(selectedId);
    if (selectedId) {
      const selected = users.find(u => u.id === selectedId);
      if (selected) {
        if (!fullName) setFullName(selected.name);
        if (!email) setEmail(selected.email);
        if (!mobile && selected.phone) setMobile(selected.phone);
      }
    }
  }

  // Handle PAN input formatting
  function handlePanChange(val: string) {
    const cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    setPanNumber(cleaned);
  }

  // Handle Signature file selection
  function handleSignatureChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      void toast('Signature image must be less than 5MB.', 'error');
      return;
    }

    setSignatureFile(file);
    setRemoveSignature(false);

    if (file.type.startsWith('image/')) {
      const url = URL.createObjectURL(file);
      setSignaturePreviewUrl(url);
    } else {
      setSignaturePreviewUrl(null);
    }
  }

  // Form submission
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    if (!fullName.trim()) {
      setErrors({ full_name: ['Full name is required.'] });
      setBusy(false);
      return;
    }

    if (mobile.trim() && !/^\d{10}$/.test(mobile.trim())) {
      setErrors({ mobile: ['Please enter a valid 10-digit mobile number.'] });
      setBusy(false);
      return;
    }

    if (verificationStatus === 'rejected' && !rejectionReason.trim()) {
      setErrors({ rejection_reason: ['Please provide a reason for rejecting this MITC agreement.'] });
      setBusy(false);
      return;
    }

    if (dob) {
      const birth = new Date(dob);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      if (age < 18) {
        setErrors({ date_of_birth: ['Client must be at least 18 years old.'] });
        setBusy(false);
        return;
      }
    }

    const formData = new FormData();
    if (userId) formData.append('user_id', String(userId));
    formData.append('full_name', fullName.trim());
    if (fatherName.trim()) formData.append('father_name', fatherName.trim());
    if (dob) formData.append('date_of_birth', dob);
    if (mobile.trim()) formData.append('mobile', mobile.trim());
    if (email.trim()) formData.append('email', email.trim().toLowerCase());
    if (panNumber.trim()) formData.append('pan_number', panNumber.trim().toUpperCase());
    if (address.trim()) formData.append('address', address.trim());
    formData.append('verification_status', verificationStatus);
    if (verificationStatus === 'rejected' && rejectionReason.trim()) {
      formData.append('rejection_reason', rejectionReason.trim());
    }
    if (adminRemarks.trim()) {
      formData.append('admin_remarks', adminRemarks.trim());
    }
    if (profile?.agreement) {
      formData.append('agreement', profile.agreement);
    }


    // Signature upload
    if (signatureFile) {
      formData.append('signature_image', signatureFile);
    } else if (removeSignature) {
      formData.append('remove_signature', '1');
    }

    // For editing, use POST with _method = PUT to allow FormData upload in Laravel
    if (isEdit) {
      formData.append('_method', 'PUT');
    }

    try {
      const endpoint = isEdit ? `/mitc-profiles/${profile.id}` : '/mitc-profiles';
      const result = await api<ApiResult<MitcProfile>>(endpoint, {
        method: 'POST',
        body: formData,
      });

      void toast(result.message || (isEdit ? 'MITC profile updated successfully.' : 'MITC profile created successfully.'));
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
        <h1 className="user-form-title">{isEdit ? 'Edit MITC Profile' : 'Add New MITC Profile'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to MITC Profiles"
            aria-label="Back to MITC Profiles"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              MITC Management
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit MITC Profile' : 'Add New MITC Profile'}</strong>
          </div>
        </div>
      </div>

      {/* Main Form Container */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        <div className="user-form-left">
          {/* Card 1: Client & Status */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <FileCheck2 size={20} />
              </div>
              <div>
                <h2>MITC Profile & Status</h2>
                <p>
                  {isEdit
                    ? 'Update client details and agreement verification status.'
                    : 'Create a new MITC profile record for client compliance.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Select Client */}
              <div className="form-field-group">
                <label htmlFor="user_id">Link Registered Client (Optional)</label>
                <div className="input-icon-wrap">
                  <UserIcon size={16} className="input-lead-icon" />
                  <select
                    id="user_id"
                    value={userId}
                    onChange={e => handleSelectClient(e.target.value ? Number(e.target.value) : '')}
                    disabled={loadingUsers}
                    className="upzet-select-full"
                  >
                    <option value="">
                      {loadingUsers ? 'Loading clients…' : '— Select Client Account (Optional) —'}
                    </option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
                {errors.user_id && <small className="field-error-text">{errors.user_id[0]}</small>}
              </div>

              {/* Status Switcher */}
              <div className="form-field-group">
                <label>
                  Verification Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['pending', 'verified', 'rejected'] as MitcVerificationStatus[]).map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`status-pill-btn ${verificationStatus === val ? `active ${val}` : ''}`}
                      onClick={() => {
                        if (val === 'rejected') {
                          setTempReason(rejectionReason || '');
                          setTempRemarks(adminRemarks || '');
                          setModalError('');
                          setRejectModalOpen(true);
                        } else {
                          setVerificationStatus(val);
                          setRejectionReason('');
                        }
                      }}
                    >
                      <span className={`status-dot ${val}`} />
                      <span className="capitalize">{val ? val.charAt(0).toUpperCase() + val.slice(1) : ''}</span>
                    </button>
                  ))}
                </div>
                {errors.verification_status && (
                  <small className="field-error-text">{errors.verification_status[0]}</small>
                )}
              </div>

              {/* Full Name */}
              <div className="form-field-group">
                <label htmlFor="full_name">
                  Full Name (as per PAN) <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <UserIcon size={16} className="input-lead-icon" />
                  <input
                    id="full_name"
                    type="text"
                    placeholder="Enter applicant full name"
                    value={fullName}
                    onChange={e => setFullName(e.target.value)}
                    required
                    maxLength={150}
                  />
                </div>
                {errors.full_name && <small className="field-error-text">{errors.full_name[0]}</small>}
              </div>

              {/* Father Name */}
              <div className="form-field-group">
                <label htmlFor="father_name">Father&apos;s / Guardian&apos;s Name</label>
                <div className="input-icon-wrap">
                  <UserIcon size={16} className="input-lead-icon" />
                  <input
                    id="father_name"
                    type="text"
                    placeholder="Enter father / guardian name"
                    value={fatherName}
                    onChange={e => setFatherName(e.target.value)}
                    maxLength={150}
                  />
                </div>
                {errors.father_name && <small className="field-error-text">{errors.father_name[0]}</small>}
              </div>

              {/* Date of Birth */}
              <div className="form-field-group">
                <label htmlFor="date_of_birth">Date of Birth</label>
                <div className="input-icon-wrap">
                  <Calendar size={16} className="input-lead-icon" />
                  <input
                    id="date_of_birth"
                    type="date"
                    value={dob}
                    onChange={e => setDob(e.target.value)}
                    max={new Date(new Date().setFullYear(new Date().getFullYear() - 18)).toISOString().split('T')[0]}
                  />
                </div>
                {errors.date_of_birth && <small className="field-error-text">{errors.date_of_birth[0]}</small>}
              </div>

              {/* PAN Number */}
              <div className="form-field-group">
                <label htmlFor="pan_number">PAN Number</label>
                <div className="input-icon-wrap">
                  <CreditCard size={16} className="input-lead-icon" />
                  <input
                    id="pan_number"
                    type="text"
                    placeholder="e.g. ABCDE1234F"
                    value={panNumber}
                    onChange={e => handlePanChange(e.target.value)}
                    maxLength={10}
                    style={{ textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}
                  />
                </div>
                {errors.pan_number && <small className="field-error-text">{errors.pan_number[0]}</small>}
              </div>

              {/* Mobile */}
              <div className="form-field-group">
                <label htmlFor="mobile">Mobile Number</label>
                <div className="input-icon-wrap">
                  <Phone size={16} className="input-lead-icon" />
                  <input
                    id="mobile"
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]{10}"
                    placeholder="Enter 10-digit mobile number"
                    value={mobile}
                    onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    maxLength={10}
                  />
                </div>
                {errors.mobile && <small className="field-error-text">{errors.mobile[0]}</small>}
              </div>

              {/* Email */}
              <div className="form-field-group">
                <label htmlFor="email">Email Address</label>
                <div className="input-icon-wrap">
                  <Mail size={16} className="input-lead-icon" />
                  <input
                    id="email"
                    type="email"
                    placeholder="e.g. client@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    maxLength={150}
                  />
                </div>
                {errors.email && <small className="field-error-text">{errors.email[0]}</small>}
              </div>

              {/* Rejection Reason (shown if rejected) */}
              {verificationStatus === 'rejected' && (
                <div className="form-field-group full-span">
                  <div
                    style={{
                      background: 'rgba(239, 68, 68, 0.08)',
                      border: '1px solid rgba(239, 68, 68, 0.25)',
                      borderRadius: '10px',
                      padding: '16px',
                      marginBottom: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <AlertTriangle size={18} style={{ color: '#ef4444' }} />
                        <span style={{ fontWeight: 700, fontSize: '13.5px', color: '#ef4444' }}>
                          Rejection Reason (SEBI Regulatory Record) <span className="text-danger">*</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        className="upzet-btn-secondary"
                        onClick={() => {
                          setTempReason(rejectionReason || '');
                          setTempRemarks(adminRemarks || '');
                          setModalError('');
                          setRejectModalOpen(true);
                        }}
                        style={{
                          fontSize: '12px',
                          padding: '4px 12px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <AlertTriangle size={13} style={{ color: '#ef4444' }} />
                        <span>Change Rejection Reason</span>
                      </button>
                    </div>
                    <textarea
                      id="rejection_reason"
                      rows={3}
                      className="upzet-textarea"
                      placeholder="State reason why this agreement verification was rejected…"
                      value={rejectionReason}
                      onChange={e => setRejectionReason(e.target.value)}
                      maxLength={500}
                      required
                    />
                    {errors.rejection_reason && (
                      <small className="field-error-text">{errors.rejection_reason[0]}</small>
                    )}
                  </div>
                </div>
              )}

              {/* Admin Remarks */}
              <div className="form-field-group full-span">
                <label htmlFor="admin_remarks">Admin Compliance Remarks</label>
                <textarea
                  id="admin_remarks"
                  rows={2}
                  className="upzet-textarea"
                  placeholder="Optional internal remarks or compliance notes…"
                  value={adminRemarks}
                  onChange={e => setAdminRemarks(e.target.value)}
                  maxLength={500}
                />
              </div>
            </div>
          </div>

          {/* Card 2: Address */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <MapPin size={20} />
              </div>
              <div>
                <h2>Residential Address</h2>
                <p>Applicant&apos;s registered address as declared in the MITC agreement.</p>
              </div>
            </div>

            <div className="form-fields-grid">
              <div className="form-field-group full-span">
                <label htmlFor="address">Full Residential Address</label>
                <textarea
                  id="address"
                  rows={3}
                  className="upzet-textarea"
                  placeholder="Flat/House No., Building, Street, City, State, PIN…"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  maxLength={500}
                />
                {errors.address && <small className="field-error-text">{errors.address[0]}</small>}
              </div>
            </div>
          </div>

          {/* Card: Digital Signature Upload */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge purple">
                <FileText size={20} />
              </div>
              <div>
                <h2>Client Digital Signature</h2>
                <p>Upload applicant&apos;s digital signature on a clean white background.</p>
              </div>
            </div>

            <div className="mitc-upload-grid" style={{ gridTemplateColumns: '1fr', maxWidth: '480px', margin: '0 auto', width: '100%' }}>
              {/* Digital Signature Upload Card */}
              <div className="mitc-upload-card">
                <input
                  type="file"
                  ref={signatureInputRef}
                  id="signature_image"
                  accept=".jpg,.jpeg,.png,.webp"
                  style={{ display: 'none' }}
                  onChange={handleSignatureChange}
                />

                {signatureFile ? (
                  /* File selected state */
                  <div className="mitc-file-attached">
                    <div className="mitc-file-badge">✓ File Attached</div>
                    <div className="mitc-file-thumb">
                      {signaturePreviewUrl ? (
                        <img src={signaturePreviewUrl} alt="Signature Preview" className="mitc-thumb-img" />
                      ) : (
                        <ImageIcon size={32} className="mitc-thumb-icon text-purple-500" />
                      )}
                    </div>
                    <div className="mitc-file-info">
                      <span className="mitc-file-label">Digital Signature</span>
                      <span className="mitc-file-name" title={signatureFile.name}>{signatureFile.name}</span>
                      <span className="mitc-file-size">{(signatureFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                    </div>
                    <div className="mitc-file-actions">
                      <button type="button" className="mitc-btn-change" onClick={() => signatureInputRef.current?.click()}>Change</button>
                      <button type="button" className="mitc-btn-remove" onClick={() => { setSignatureFile(null); setSignaturePreviewUrl(null); setRemoveSignature(true); if (signatureInputRef.current) signatureInputRef.current.value = ''; }}>Remove</button>
                    </div>
                  </div>
                ) : !removeSignature && profile?.has_signature && profile.signature_url ? (
                  /* Existing signature on server */
                  <div className="mitc-file-attached">
                    <div className="mitc-file-badge">✓ File Attached</div>
                    <div className="mitc-file-thumb">
                      <img src={profile.signature_url} alt="Current Signature" className="mitc-thumb-img" />
                    </div>
                    <div className="mitc-file-info">
                      <span className="mitc-file-label">Digital Signature</span>
                      <span className="mitc-file-name">Current Signature on File</span>
                      <span className="mitc-file-size" style={{ color: 'var(--color-emerald-600, #059669)' }}>Uploaded</span>
                    </div>
                    <div className="mitc-file-actions">
                      <button type="button" className="mitc-btn-change" onClick={() => signatureInputRef.current?.click()}>Replace</button>
                      <button type="button" className="mitc-btn-remove" onClick={() => { setSignatureFile(null); setSignaturePreviewUrl(null); setRemoveSignature(true); if (signatureInputRef.current) signatureInputRef.current.value = ''; }}>Remove</button>
                    </div>
                  </div>
                ) : (
                  /* Empty state */
                  <label htmlFor="signature_image" className="mitc-upload-label">
                    <div className="mitc-upload-icon">
                      <Upload size={28} />
                    </div>
                    <span className="mitc-upload-title">Digital Signature Image</span>
                    <span className="mitc-upload-sub">Clear signature on white background</span>
                    <span className="mitc-upload-btn">Choose File</span>
                    <span className="mitc-upload-hint">JPG, PNG, WEBP (Max 5MB)</span>
                  </label>
                )}
                {errors.signature_image && (
                  <small className="field-error-text">{errors.signature_image[0]}</small>
                )}
              </div>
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
                <span>Submitting…</span>
              </>
            ) : (
              <span>Submit</span>
            )}
          </button>
        </div>
      </form>

      {/* MITC REJECTION REASON MODAL (Exact KYC / MITC matching design) */}
      {rejectModalOpen && (
        <div
          className="upzet-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={e => {
            if (e.target === e.currentTarget) {
              setRejectModalOpen(false);
            }
          }}
        >
          <div
            className="upzet-card"
            style={{
              maxWidth: '560px',
              width: '100%',
              borderRadius: '14px',
              padding: '24px',
              background: 'var(--bg-card, #1e293b)',
              color: 'var(--text-main, #f8fafc)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '10px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ef4444',
                    flexShrink: 0,
                  }}
                >
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: 'var(--text-main, #f8fafc)' }}>
                    Reject MITC Agreement
                  </h4>
                  <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--text-muted, #94a3b8)' }}>
                    {fullName || 'Applicant'} • PAN: <strong style={{ color: '#f8fafc' }}>{panNumber || 'N/A'}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted, #94a3b8)',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '6px',
                }}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Error banner if any */}
            {modalError && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#fca5a5',
                  fontSize: '12.5px',
                  marginBottom: '16px',
                }}
              >
                {modalError}
              </div>
            )}

            {/* Quick Reason Templates */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted, #94a3b8)', marginBottom: '8px' }}>
                Quick Reason Templates (Click to fill):
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {REJECT_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`kyc-preset-chip ${tempReason === preset ? 'active' : ''}`}
                    onClick={() => {
                      setTempReason(preset);
                      setModalError('');
                    }}
                    style={{
                      background: tempReason === preset ? '#e11d48' : 'rgba(239, 68, 68, 0.12)',
                      border: tempReason === preset ? '1px solid #be123c' : '1px solid rgba(239, 68, 68, 0.3)',
                      color: tempReason === preset ? '#ffffff' : '#fca5a5',
                      borderRadius: '20px',
                      padding: '5px 12px',
                      fontSize: '11.5px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                    }}
                  >
                    <span>{tempReason === preset ? '✓' : '•'}</span>
                    <span>{preset}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Rejection Reason textarea (Required) */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-main, #f8fafc)', marginBottom: '6px' }}>
                Rejection Reason <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                rows={3}
                className="upzet-input kyc-reject-textarea"
                placeholder="State specific compliance reason for client notification…"
                value={tempReason}
                onChange={e => {
                  setTempReason(e.target.value);
                  if (modalError) setModalError('');
                }}
                style={{
                  width: '100%',
                  background: 'var(--bg-app, #0f172a)',
                  borderColor: modalError ? '#ef4444' : 'var(--border-color, #334155)',
                  color: 'inherit',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  fontSize: '13px',
                  resize: 'vertical',
                }}
              />
            </div>

            {/* Admin Remarks (Optional) */}
            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted, #94a3b8)', marginBottom: '6px' }}>
                Internal Admin Remarks <span style={{ fontSize: '11px', fontWeight: 400 }}>(Optional, internal only)</span>
              </label>
              <input
                type="text"
                className="upzet-input kyc-reject-input"
                placeholder="e.g., Contacted client on call; advised re-signing"
                value={tempRemarks}
                onChange={e => setTempRemarks(e.target.value)}
                style={{
                  width: '100%',
                  background: 'var(--bg-app, #0f172a)',
                  borderColor: 'var(--border-color, #334155)',
                  color: 'inherit',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  fontSize: '13px',
                }}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={() => setRejectModalOpen(false)}
                style={{ padding: '8px 16px', fontSize: '13px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="upzet-btn-primary"
                onClick={() => {
                  if (!tempReason.trim()) {
                    setModalError('Please specify a rejection reason.');
                    return;
                  }
                  setVerificationStatus('rejected');
                  setRejectionReason(tempReason.trim());
                  if (tempRemarks.trim()) {
                    setAdminRemarks(tempRemarks.trim());
                  }
                  setRejectModalOpen(false);
                  void toast('Rejection reason applied to MITC agreement.', 'success');
                }}
                style={{
                  background: '#ef4444',
                  borderColor: '#ef4444',
                  padding: '8px 18px',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <X size={15} />
                <span>Confirm Rejection</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
