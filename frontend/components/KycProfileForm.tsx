'use client';

import { useState, useEffect, type FormEvent } from 'react';
import {
  ArrowLeft,
  FileCheck2,
  User as UserIcon,
  CreditCard,
  Hash,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, KycProfile, KycVerificationStatus, KycUserSummary } from '@/lib/types';

interface KycProfileFormProps {
  profile: KycProfile | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function KycProfileForm({ profile, onBack, onSaved }: KycProfileFormProps) {
  const isEdit = !!profile;

  // Form states
  const [userId, setUserId] = useState<number | ''>(profile?.user_id ?? '');
  const [panNumber, setPanNumber] = useState(profile?.pan_number ?? '');
  const [aadhaarNumber, setAadhaarNumber] = useState(profile?.aadhaar_number ?? profile?.aadhaar_last_four ?? '');
  const [dob, setDob] = useState(profile?.date_of_birth ?? '');
  const [fatherName, setFatherName] = useState(profile?.father_name ?? '');
  const [address, setAddress] = useState(profile?.address ?? '');
  const [city, setCity] = useState(profile?.city ?? '');
  const [state, setState] = useState(profile?.state ?? '');
  const [pincode, setPincode] = useState(profile?.pincode ?? '');
  const [verificationStatus, setVerificationStatus] = useState<KycVerificationStatus>(
    profile?.verification_status ?? 'pending'
  );
  const [rejectionReason, setRejectionReason] = useState(profile?.rejection_reason ?? '');

  // Eligible Users for dropdown
  const [users, setUsers] = useState<KycUserSummary[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Fetch eligible users
  useEffect(() => {
    let active = true;
    async function fetchUsers() {
      setLoadingUsers(true);
      try {
        const query = profile ? `?current_profile=${profile.uuid}` : '';
        const res = await api<ApiResult<KycUserSummary[]>>(`/kyc-profiles/eligible-users${query}`);
        if (active) {
          setUsers(res.data);
          if (profile?.user && !res.data.some(u => u.id === profile.user_id)) {
            setUsers([profile.user, ...res.data]);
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

  // Handle PAN input formatting
  function handlePanChange(val: string) {
    const cleaned = val.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    setPanNumber(cleaned);
  }

  // Handle Aadhaar number (12 digits)
  function handleAadhaarChange(val: string) {
    const cleaned = val.replace(/[^0-9]/g, '').slice(0, 12);
    setAadhaarNumber(cleaned);
  }

  // Form submission
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    if (!userId) {
      setErrors({ user_id: ['Please select a client account for this KYC profile.'] });
      setBusy(false);
      return;
    }

    if (panNumber.trim() && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panNumber.trim().toUpperCase())) {
      setErrors({ pan_number: ['The PAN number format must be 5 letters, 4 digits, and 1 letter (e.g. ABCDE1234F).'] });
      setBusy(false);
      return;
    }

    if (aadhaarNumber.trim() && !/^\d{12}$/.test(aadhaarNumber.trim())) {
      setErrors({ aadhaar_number: ['The Aadhaar number must be exactly 12 digits.'] });
      setBusy(false);
      return;
    }

    if (fatherName.trim() && !/^[A-Za-z\s]+$/.test(fatherName.trim())) {
      setErrors({ father_name: ["Father's / Guardian's name must contain only letters and spaces (no special characters or numbers)."] });
      setBusy(false);
      return;
    }

    if (verificationStatus === 'rejected' && !rejectionReason.trim()) {
      setErrors({ rejection_reason: ['Please provide a reason for rejecting this KYC profile.'] });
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

    const payload = {
      user_id: Number(userId),
      pan_number: panNumber.trim() || null,
      aadhaar_number: aadhaarNumber.trim() || null,
      aadhaar_last_four: aadhaarNumber.trim() ? aadhaarNumber.trim().slice(-4) : null,
      date_of_birth: dob || null,
      father_name: fatherName.trim() || null,
      address: address.trim() || null,
      city: city.trim() || null,
      state: state.trim() || null,
      pincode: pincode.trim() || null,
      verification_status: verificationStatus,
      rejection_reason: verificationStatus === 'rejected' ? rejectionReason.trim() : null,
    };

    try {
      const endpoint = isEdit ? `/kyc-profiles/${profile.uuid}` : '/kyc-profiles';
      const result = await api<ApiResult<KycProfile>>(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      void toast(result.message || (isEdit ? 'KYC profile updated successfully.' : 'KYC profile created successfully.'));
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
        <h1 className="user-form-title">{isEdit ? 'Edit KYC Profile' : 'Add New KYC Profile'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to KYC Profiles"
            aria-label="Back to KYC Profiles"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              KYC Verification
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit KYC Profile' : 'Add New KYC Profile'}</strong>
          </div>
        </div>
      </div>

      {/* Main Centered Form Container */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        <div className="user-form-left">
          {/* Card 1: KYC Profile Information (Matching User Information format) */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <FileCheck2 size={20} />
              </div>
              <div>
                <h2>KYC Information</h2>
                <p>
                  {isEdit
                    ? 'Update client identification details and verification status.'
                    : 'Fill in the details to create a new client KYC profile.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Select Client */}
              <div className="form-field-group">
                <label htmlFor="user_id">
                  Select Client <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <UserIcon size={16} className="input-lead-icon" />
                  <select
                    id="user_id"
                    value={userId}
                    onChange={e => setUserId(e.target.value ? Number(e.target.value) : '')}
                    disabled={isEdit || loadingUsers}
                    required
                    className="upzet-select-full"
                  >
                    <option value="">
                      {loadingUsers ? 'Loading eligible clients…' : '— Choose Client Account —'}
                    </option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>
                {errors.user_id && <small className="field-error-text">{errors.user_id[0]}</small>}
                {isEdit && <small className="text-muted">Client account cannot be changed after creation.</small>}
              </div>

              {/* Status Switcher (Exact same pill button design as UserForm) */}
              <div className="form-field-group">
                <label>
                  Verification Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['pending', 'verified', 'rejected'] as KycVerificationStatus[]).map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`status-pill-btn ${verificationStatus === val ? `active ${val}` : ''}`}
                      onClick={() => setVerificationStatus(val)}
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

              {/* PAN Number */}
              <div className="form-field-group">
                <label htmlFor="pan_number">PAN Number</label>
                <div className="input-icon-wrap">
                  <CreditCard size={16} className="input-lead-icon" />
                  <input
                    id="pan_number"
                    type="text"
                    placeholder="Enter PAN (e.g. ABCDE1234F)"
                    value={panNumber}
                    onChange={e => handlePanChange(e.target.value)}
                    maxLength={10}
                    style={{ textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}
                  />
                </div>
                {errors.pan_number && <small className="field-error-text">{errors.pan_number[0]}</small>}
              </div>

              {/* Aadhaar Card Number */}
              <div className="form-field-group">
                <label htmlFor="aadhaar_number">Aadhaar Card Number (UIDAI)</label>
                <div className="input-icon-wrap">
                  <Hash size={16} className="input-lead-icon" />
                  <input
                    id="aadhaar_number"
                    type="text"
                    placeholder="Enter 12-digit Aadhaar number"
                    value={aadhaarNumber}
                    onChange={e => handleAadhaarChange(e.target.value)}
                    maxLength={12}
                    style={{ letterSpacing: '1px', fontWeight: 600 }}
                  />
                </div>
                {errors.aadhaar_number && (
                  <small className="field-error-text">{errors.aadhaar_number[0]}</small>
                )}
                {errors.aadhaar_last_four && (
                  <small className="field-error-text">{errors.aadhaar_last_four[0]}</small>
                )}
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
                {errors.date_of_birth && (
                  <small className="field-error-text">{errors.date_of_birth[0]}</small>
                )}
              </div>

              {/* Father's Name */}
              <div className="form-field-group">
                <label htmlFor="father_name">Father&apos;s / Guardian&apos;s Name</label>
                <div className="input-icon-wrap">
                  <UserIcon size={16} className="input-lead-icon" />
                  <input
                    id="father_name"
                    type="text"
                    placeholder="Enter father or guardian name"
                    value={fatherName}
                    onChange={e => setFatherName(e.target.value.replace(/[^A-Za-z\s]/g, ''))}
                    maxLength={120}
                  />
                </div>
                {errors.father_name && <small className="field-error-text">{errors.father_name[0]}</small>}
              </div>

              {/* Conditional Rejection Reason (Full Width) */}
              {verificationStatus === 'rejected' && (
                <div className="form-field-group full-span">
                  <label htmlFor="rejection_reason">
                    Rejection Reason <span className="text-danger">*</span>
                  </label>
                  <textarea
                    id="rejection_reason"
                    rows={3}
                    className="upzet-textarea"
                    placeholder="Specify why this KYC verification was rejected (e.g. invalid document, blurry photo, name mismatch)…"
                    value={rejectionReason}
                    onChange={e => setRejectionReason(e.target.value)}
                    maxLength={500}
                    required
                  />
                  {errors.rejection_reason && (
                    <small className="field-error-text">{errors.rejection_reason[0]}</small>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Card 2: Residential Address */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <MapPin size={20} />
              </div>
              <div>
                <h2>Residential Address</h2>
                <p>Permanent or correspondence address matching the government ID.</p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Street Address (Full Width) */}
              <div className="form-field-group full-span">
                <label htmlFor="address">Full Address / Street</label>
                <textarea
                  id="address"
                  rows={2}
                  className="upzet-textarea"
                  placeholder="Flat/House No., Building, Street / Area…"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  maxLength={500}
                />
                {errors.address && <small className="field-error-text">{errors.address[0]}</small>}
              </div>

              {/* City */}
              <div className="form-field-group">
                <label htmlFor="city">City</label>
                <div className="input-icon-wrap">
                  <MapPin size={16} className="input-lead-icon" />
                  <input
                    id="city"
                    type="text"
                    placeholder="Enter city"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    maxLength={100}
                  />
                </div>
                {errors.city && <small className="field-error-text">{errors.city[0]}</small>}
              </div>

              {/* State */}
              <div className="form-field-group">
                <label htmlFor="state">State</label>
                <input
                  id="state"
                  type="text"
                  placeholder="Enter state"
                  value={state}
                  onChange={e => setState(e.target.value)}
                  maxLength={100}
                />
                {errors.state && <small className="field-error-text">{errors.state[0]}</small>}
              </div>

              {/* Pincode */}
              <div className="form-field-group">
                <label htmlFor="pincode">PIN / Postal Code</label>
                <div className="input-icon-wrap">
                  <Hash size={16} className="input-lead-icon" />
                  <input
                    id="pincode"
                    type="text"
                    placeholder="e.g. 400001"
                    value={pincode}
                    onChange={e => setPincode(e.target.value)}
                    maxLength={12}
                  />
                </div>
                {errors.pincode && <small className="field-error-text">{errors.pincode[0]}</small>}
              </div>

              {/* Verified Timestamp Info */}
              {profile?.verified_at && (
                <div className="form-field-group">
                  <label>Verification Timestamp</label>
                  <div className="input-icon-wrap">
                    <Clock size={16} className="input-lead-icon text-emerald-500" />
                    <input
                      type="text"
                      disabled
                      value={new Date(profile.verified_at).toLocaleString()}
                      className="text-emerald-500 font-semibold"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar (Matching UserForm exactly) */}
        <div className="user-form-actions-bar">
          <button type="button" className="upzet-btn-secondary" onClick={onBack} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="upzet-btn-primary" disabled={busy}>
            {busy ? (
              <>
                <span className="upzet-spinner-sm" />
                <span>{isEdit ? 'Saving Changes…' : 'Creating Profile…'}</span>
              </>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create KYC Profile'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
