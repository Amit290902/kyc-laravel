'use client';

import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  User as UserIcon,
  Mail,
  Phone,
  Calendar,
  Hash,
  Key,
  ShieldCheck,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
  ExternalLink,
  MapPin,
  Briefcase,
  AlertCircle,
  AlertTriangle,
  Check,
  X,
  Pencil,
  Copy,
  Maximize2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  PackageCheck,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import { formatDate, initials } from '@/lib/format';
import type { User, KycProfile } from '@/lib/types';

interface UserShowViewProps {
  user: User;
  onBack: () => void;
  onEdit: (user: User) => void;
  onRefresh: () => void;
  canEditUser?: boolean;
  canEditKyc?: boolean;
}

export default function UserShowView({
  user,
  onBack,
  onEdit,
  onRefresh,
  canEditUser = true,
  canEditKyc = true,
}: UserShowViewProps) {
  const [currentUser, setCurrentUser] = useState<User>(user);
  useEffect(() => {
    setCurrentUser(user);
  }, [user]);

  const [activeTab, setActiveTab] = useState<'profile' | 'kyc' | 'documents'>('profile');
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewModalDoc, setPreviewModalDoc] = useState<{
    title: string;
    url: string;
    type: string;
  } | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [copiedSos, setCopiedSos] = useState(false);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setPreviewModalDoc(null);
      }
    }
    if (previewModalDoc) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [previewModalDoc]);

  const kyc = currentUser.kyc;
  const kycStatus = (kyc?.verification_status || (currentUser.kyc_status ?? 'pending')).toLowerCase();

  async function handleAccept() {
    if (!kyc) {
      void toast('User does not have a KYC profile to accept.', 'error');
      return;
    }
    setBusy(true);
    try {
      await api(`/kyc-profiles/${kyc.id}/accept`, {
        method: 'POST',
        body: JSON.stringify({
          admin_remarks: 'Verified by administrator',
        }),
      });
      void toast('KYC successfully approved and verified!');
      setCurrentUser(prev => ({
        ...prev,
        status: 'active',
        kyc_status: 'verified',
        kyc: prev.kyc ? {
          ...prev.kyc,
          verification_status: 'verified',
          verified_at: new Date().toISOString(),
          admin_remarks: 'Verified by administrator',
        } : undefined,
      }));
      setRejecting(false);
      onRefresh();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleReject() {
    if (!kyc) {
      void toast('User does not have a KYC profile to reject.', 'error');
      return;
    }
    if (!rejectionReason.trim()) {
      void toast('Please specify a rejection reason.', 'error');
      return;
    }
    setBusy(true);
    try {
      await api(`/kyc-profiles/${kyc.id}/reject`, {
        method: 'POST',
        body: JSON.stringify({
          rejection_reason: rejectionReason.trim(),
          admin_remarks: adminRemarks.trim() || null,
        }),
      });
      void toast('KYC rejected with stated reason.');
      setCurrentUser(prev => ({
        ...prev,
        kyc_status: 'rejected',
        kyc: prev.kyc ? {
          ...prev.kyc,
          verification_status: 'rejected',
          rejection_reason: rejectionReason.trim(),
          admin_remarks: adminRemarks.trim() || prev.kyc.admin_remarks,
        } : undefined,
      }));
      setRejecting(false);
      onRefresh();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="user-show-page-wrapper">
      {/* Top Header Bar */}
      <div className="show-page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <button type="button" className="form-back-btn" onClick={onBack} title="Back to directory" aria-label="Back to directory">
            <ArrowLeft size={16} />
          </button>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
              {currentUser.name} <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted, #64748b)' }}>#{currentUser.id}</span>
            </h2>
            <span style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)' }}>Registered Client Profile & KYC Details</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className={`status-pill ${currentUser.status}`} style={{ textTransform: 'capitalize' }}>
            <span className={`status-dot ${currentUser.status}`} />
            {currentUser.status ? currentUser.status.charAt(0).toUpperCase() + currentUser.status.slice(1) : ''}
          </span>

          {kyc && (
            <span className={`status-pill ${kyc.verification_status}`} style={{ textTransform: 'capitalize' }}>
              <span className={`status-dot ${kyc.verification_status}`} />
              KYC {kyc.verification_status ? kyc.verification_status.charAt(0).toUpperCase() + kyc.verification_status.slice(1) : ''}
            </span>
          )}

          {canEditUser && (
            <button type="button" className="upzet-btn-primary" onClick={() => onEdit(currentUser)}>
              <Pencil size={15} />
              <span>Edit Client</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Left Profile Card, Right Tabbed Details */}
      <div className="user-show-grid">
        {/* Left Side: Summary Card */}
        <div className="upzet-card" style={{ padding: '24px', textAlign: 'center' }}>
          <div
            style={{
              width: '88px',
              height: '88px',
              borderRadius: '50%',
              margin: '0 auto 16px',
              border: '3px solid #0d9488',
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'center',
              background: '#f0fdfa',
              fontSize: '28px',
              fontWeight: 700,
              color: '#0d9488',
            }}
          >
            {currentUser.profile_image ? (
              <img
                src={currentUser.profile_image}
                alt={currentUser.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <span>{initials(currentUser.name)}</span>
            )}
          </div>

          <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 4px' }}>{currentUser.name}</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', margin: '0 0 16px' }}>Trading Client Account</p>

          <hr style={{ borderColor: 'var(--border-color, #e2e8f0)', margin: '16px 0' }} />

          <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={16} className="text-muted" />
              <span style={{ wordBreak: 'break-all' }}>{currentUser.email}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={16} className="text-muted" />
              <span>{currentUser.phone || 'No phone provided'}</span>
            </div>
            {currentUser.password && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Key size={16} className="text-muted" />
                <span
                  style={{ cursor: 'pointer', wordBreak: 'break-all' }}
                  title="Click to copy password"
                  onClick={() => {
                    navigator.clipboard.writeText(currentUser.password || '');
                    void toast('Password copied to clipboard');
                  }}
                >
                  {currentUser.password}
                </span>
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={16} className="text-muted" />
              <span>Member since {formatDate(currentUser.created_at)}</span>
            </div>
            {currentUser.sos && (
              <div
                style={{
                  marginTop: '6px',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  background: 'rgba(99, 102, 241, 0.08)',
                  border: '1px solid rgba(99, 102, 241, 0.2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                  <Key size={14} style={{ color: '#6366f1', flexShrink: 0 }} />
                  <div>
                    <small style={{ color: 'var(--text-muted)', fontSize: '10px', display: 'block', textTransform: 'uppercase', letterSpacing: '0.5px' }}>CRM SOS Key</small>
                    <code style={{ fontSize: '11px', fontWeight: 600, color: '#4f46e5', wordBreak: 'break-all' }}>{currentUser.sos}</code>
                  </div>
                </div>
                <button
                  type="button"
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: copiedSos ? '#10b981' : 'var(--text-muted)',
                    padding: '4px',
                    display: 'flex',
                    alignItems: 'center',
                  }}
                  title="Copy SOS Key"
                  onClick={() => {
                    navigator.clipboard.writeText(currentUser.sos || '');
                    setCopiedSos(true);
                    void toast('Copied SOS key to clipboard!');
                    setTimeout(() => setCopiedSos(false), 2000);
                  }}
                >
                  {copiedSos ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            )}
          </div>

          {/* KYC Status Box */}
          <div
            style={{
              marginTop: '24px',
              padding: '16px',
              borderRadius: '8px',
              background: kycStatus === 'verified' ? '#f0fdf4' : kycStatus === 'rejected' ? '#fef2f2' : '#fffbeb',
              border: `1px solid ${kycStatus === 'verified' ? '#bbf7d0' : kycStatus === 'rejected' ? '#fecaca' : '#fef08a'}`,
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
              {kycStatus === 'verified' ? (
                <>
                  <CheckCircle size={18} className="text-emerald-600" />
                  <span style={{ color: '#15803d' }}>KYC Verified</span>
                </>
              ) : kycStatus === 'rejected' ? (
                <>
                  <XCircle size={18} className="text-rose-600" />
                  <span style={{ color: '#b91c1c' }}>KYC Rejected</span>
                </>
              ) : (
                <>
                  <Clock size={18} className="text-amber-600" />
                  <span style={{ color: '#b45309' }}>KYC Under Review</span>
                </>
              )}
            </div>

            {kyc?.verified_at && (
              <small style={{ display: 'block', color: '#15803d' }}>Approved: {formatDate(kyc.verified_at)}</small>
            )}

            {kyc?.rejection_reason && (
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#b91c1c', background: '#fee2e2', padding: '6px 8px', borderRadius: '4px' }}>
                <strong>Rejection Reason:</strong> {kyc.rejection_reason}
              </div>
            )}

            {kyc?.admin_remarks && (
              <div style={{ marginTop: '6px', fontSize: '12px', color: '#475569' }}>
                <strong>Remarks:</strong> {kyc.admin_remarks}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Tabbed Details & Verification Action */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Navigation Pills */}
          <div
            style={{
              display: 'flex',
              gap: '10px',
              borderBottom: '2px solid var(--border-color, #e2e8f0)',
              paddingBottom: '12px',
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: activeTab === 'profile' ? 700 : 500,
                backgroundColor: activeTab === 'profile' ? '#0d9488' : 'var(--bg-card, #f8fafc)',
                color: activeTab === 'profile' ? '#ffffff' : 'var(--text-muted, #475569)',
                border: activeTab === 'profile' ? '1px solid #0d9488' : '1px solid var(--border-color, #cbd5e1)',
                boxShadow: activeTab === 'profile' ? '0 3px 8px rgba(13, 148, 136, 0.28)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <UserIcon size={16} />
              <span>Personal & Identity</span>
              {activeTab === 'profile' && (
                <span
                  style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#ffffff',
                    display: 'inline-block',
                  }}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('documents')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: activeTab === 'documents' ? 700 : 500,
                backgroundColor: activeTab === 'documents' ? '#0d9488' : 'var(--bg-card, #f8fafc)',
                color: activeTab === 'documents' ? '#ffffff' : 'var(--text-muted, #475569)',
                border: activeTab === 'documents' ? '1px solid #0d9488' : '1px solid var(--border-color, #cbd5e1)',
                boxShadow: activeTab === 'documents' ? '0 3px 8px rgba(13, 148, 136, 0.28)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <FileText size={16} />
              <span>KYC Documents & Uploads</span>
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 7px',
                  borderRadius: '12px',
                  fontWeight: 700,
                  backgroundColor: activeTab === 'documents' ? 'rgba(255, 255, 255, 0.28)' : 'var(--border-color, #e2e8f0)',
                  color: activeTab === 'documents' ? '#ffffff' : 'var(--text-muted, #475569)',
                }}
              >
                {[kyc?.pan_document_url, kyc?.pan_back_url, kyc?.aadhaar_front_url, kyc?.aadhaar_back_url].filter(Boolean).length}/4
              </span>
            </button>
          </div>

          {/* Tab 1: Personal & Identity */}
          {activeTab === 'profile' && (
            <div className="upzet-card" style={{ padding: '24px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} className="text-teal-600" />
                <span>Identity & Regulatory Credentials</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>PAN Card Number</small>
                  <p style={{ fontWeight: 600, fontSize: '15px', fontFamily: 'monospace' }}>{kyc?.pan_number || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Aadhaar Number</small>
                  <p style={{ fontWeight: 600, fontSize: '15px', fontFamily: 'monospace' }}>
                    {kyc?.aadhaar_number || kyc?.aadhaar_last_four || 'Not provided'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Date of Birth</small>
                  <p style={{ fontWeight: 600 }}>{kyc?.date_of_birth ? formatDate(kyc.date_of_birth) : 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Gender & Marital Status</small>
                  <p style={{ fontWeight: 600 }}>
                    {kyc?.gender || '—'} / {kyc?.marital_status || '—'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Father / Spouse Name</small>
                  <p style={{ fontWeight: 600 }}>{kyc?.father_name || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Mother Name</small>
                  <p style={{ fontWeight: 600 }}>{kyc?.mother_name || 'Not provided'}</p>
                </div>
              </div>

              <hr style={{ borderColor: 'var(--border-color, #e2e8f0)', margin: '20px 0' }} />

              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={18} className="text-teal-600" />
                <span>Address Information</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Residential Address</small>
                  <p style={{ fontWeight: 600 }}>
                    {kyc?.address || 'Not provided'}
                    {kyc?.address_line2 ? `, ${kyc.address_line2}` : ''}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>City & State</small>
                  <p style={{ fontWeight: 600 }}>
                    {kyc?.city || '—'}, {kyc?.state || '—'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Pincode & Country</small>
                  <p style={{ fontWeight: 600 }}>
                    {kyc?.pincode || '—'} ({kyc?.country || 'India'})
                  </p>
                </div>
              </div>

              <hr style={{ borderColor: 'var(--border-color, #e2e8f0)', margin: '20px 0' }} />

              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Briefcase size={18} className="text-teal-600" />
                <span>Financial & Risk Profiling</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Occupation</small>
                  <p style={{ fontWeight: 600 }}>{kyc?.occupation || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Annual Income Range</small>
                  <p style={{ fontWeight: 600 }}>{kyc?.income_range || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Trading Experience</small>
                  <p style={{ fontWeight: 600 }}>{kyc?.experience || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Politically Exposed Person (PEP)</small>
                  <p style={{ fontWeight: 600 }}>{kyc?.is_pep ? 'Yes' : 'No'}</p>
                </div>
              </div>

              <hr style={{ borderColor: 'var(--border-color, #e2e8f0)', margin: '20px 0' }} />

              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} className="text-teal-600" />
                <span>SEBI Regulatory Undertaking &amp; Audit Trail</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Statutory Declaration Status</small>
                  <p style={{ fontWeight: 600, color: '#15803d' }}>
                    {kyc?.declaration_accepted !== false ? '✓ Signed & Acknowledged Online' : 'Pending Declaration'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Submission Timestamp</small>
                  <p style={{ fontWeight: 600 }}>
                    {kyc?.declaration_accepted_at ? formatDate(kyc.declaration_accepted_at) : (kyc?.created_at ? formatDate(kyc.created_at) : '—')}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Submitter IP Address</small>
                  <p style={{ fontWeight: 600, fontFamily: 'monospace' }}>{kyc?.ip_address || '—'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Device / User Agent</small>
                  <p style={{ fontWeight: 500, fontSize: '12px', color: 'var(--text-muted, #64748b)', wordBreak: 'break-all' }}>
                    {kyc?.user_agent || 'Web Client'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: KYC Documents */}
          {activeTab === 'documents' && (
            <div className="upzet-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={18} className="text-teal-600" />
                  <span>Uploaded KYC Verification Documents</span>
                </h4>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Click document preview or fullscreen icon to inspect
                </span>
              </div>

              {/* 2x2 Grid: Row 1 (PAN Front, PAN Back) & Row 2 (Aadhaar Front, Aadhaar Back) */}
              <div className="kyc-docs-grid">
                {[
                  {
                    key: 'pan_front',
                    title: 'PAN Card (Front)',
                    url: kyc?.pan_document_url,
                    tag: 'Primary Identity Proof',
                  },
                  {
                    key: 'pan_back',
                    title: 'PAN Card (Back)',
                    url: kyc?.pan_back_url,
                    tag: 'Primary Identity Proof',
                  },
                  {
                    key: 'aadhaar_front',
                    title: 'Aadhaar Card (Front)',
                    url: kyc?.aadhaar_front_url,
                    tag: 'Address / UID Proof',
                  },
                  {
                    key: 'aadhaar_back',
                    title: 'Aadhaar Card (Back)',
                    url: kyc?.aadhaar_back_url,
                    tag: 'Address / UID Proof',
                  },
                ].map((doc) => (
                  <div
                    key={doc.key}
                    style={{
                      border: '1px solid var(--border-color, #e2e8f0)',
                      borderRadius: '10px',
                      padding: '14px',
                      background: 'var(--card-bg, #ffffff)',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    {/* Top Row: Title + Fullscreen Option on Top-Right Corner */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <h5 style={{ fontWeight: 600, fontSize: '13.5px', margin: 0, color: 'var(--text-main, #0f172a)' }}>
                          {doc.title}
                        </h5>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted, #64748b)' }}>{doc.tag}</span>
                      </div>

                      {doc.url ? (
                        <button
                          type="button"
                          title="View Fullscreen"
                          onClick={() => {
                            setPreviewModalDoc({ title: doc.title, url: doc.url!, type: doc.key });
                            setZoomScale(1);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '4px 8px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            background: 'var(--bg-app, #f8fafc)',
                            color: 'var(--primary-teal, #0d9488)',
                            fontSize: '11.5px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = '#0d9488';
                            e.currentTarget.style.color = '#ffffff';
                            e.currentTarget.style.borderColor = '#0d9488';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'var(--bg-app, #f8fafc)';
                            e.currentTarget.style.color = 'var(--primary-teal, #0d9488)';
                            e.currentTarget.style.borderColor = 'var(--border-color, #cbd5e1)';
                          }}
                        >
                          <Maximize2 size={13} />
                          <span>Fullscreen</span>
                        </button>
                      ) : (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            color: 'var(--text-muted, #94a3b8)',
                            background: 'var(--bg-app, #f1f5f9)',
                            padding: '2px 7px',
                            borderRadius: '4px',
                          }}
                        >
                          Not Uploaded
                        </span>
                      )}
                    </div>

                    {/* Small Preview Box */}
                    {doc.url ? (
                      <div
                        onClick={() => {
                          setPreviewModalDoc({ title: doc.title, url: doc.url!, type: doc.key });
                          setZoomScale(1);
                        }}
                        style={{
                          position: 'relative',
                          height: '145px',
                          borderRadius: '8px',
                          overflow: 'hidden',
                          border: '1px solid #e2e8f0',
                          background: '#0f172a',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {doc.url.toLowerCase().endsWith('.pdf') ? (
                          <div style={{ textAlign: 'center', color: '#94a3b8', padding: '12px' }}>
                            <FileText size={34} style={{ margin: '0 auto 6px', color: '#0d9488' }} />
                            <div style={{ fontSize: '12px', fontWeight: 600, color: '#f8fafc' }}>PDF Document</div>
                            <div style={{ fontSize: '11px', color: '#94a3b8' }}>Click for fullscreen preview</div>
                          </div>
                        ) : (
                          <img
                            src={doc.url}
                            alt={doc.title}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                          />
                        )}

                        {/* Hover Overlay Hint */}
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            backgroundColor: 'rgba(15, 23, 42, 0.45)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px',
                            color: '#ffffff',
                            fontSize: '12px',
                            fontWeight: 600,
                            opacity: 0,
                            transition: 'opacity 0.2s ease',
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.opacity = '1';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.opacity = '0';
                          }}
                        >
                          <Maximize2 size={15} />
                          <span>Click to Expand</span>
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          height: '145px',
                          borderRadius: '8px',
                          border: '1.5px dashed var(--border-color, #cbd5e1)',
                          background: 'var(--bg-app, #f8fafc)',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px',
                          color: 'var(--text-muted, #94a3b8)',
                        }}
                      >
                        <FileText size={26} style={{ strokeWidth: 1.5 }} />
                        <span style={{ fontSize: '12px', fontWeight: 500 }}>No document uploaded</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* KYC Accept / Reject Action Section - Only shown when KYC status is pending and user has kyc.edit permission */}
          {canEditKyc && kyc && kycStatus === 'pending' && (
            <div className="upzet-card" style={{ padding: '24px', background: 'var(--card-bg, #ffffff)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldCheck size={18} className="text-teal-600" />
                  <span>KYC Verification Action Desk</span>
                </h4>
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    background: '#fef3c7',
                    color: '#92400e',
                  }}
                >
                  Action Required
                </span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', margin: '0 0 16px', lineHeight: 1.5 }}>
                Review documents against SEBI compliance standards. You may approve the onboarding application or reject with a documented rationale.
              </p>

              {!rejecting && (
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="upzet-btn-primary"
                    style={{
                      background: '#059669',
                      borderColor: '#059669',
                      color: '#ffffff',
                      padding: '10px 20px',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 2px 4px rgba(5, 150, 105, 0.2)',
                    }}
                    onClick={handleAccept}
                    disabled={busy}
                  >
                    {busy ? <span className="upzet-spinner-xs" /> : <Check size={16} />}
                    <span>{busy ? 'Accepting KYC…' : 'Accept Application'}</span>
                  </button>
                  <button
                    type="button"
                    className="upzet-btn-secondary"
                    style={{
                      color: '#dc2626',
                      borderColor: '#fca5a5',
                      background: '#ffffff',
                      padding: '10px 20px',
                      fontSize: '13.5px',
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                    }}
                    onClick={() => setRejecting(true)}
                    disabled={busy}
                  >
                    <X size={16} />
                    <span>Reject Application</span>
                  </button>
                </div>
              )}

              {/* Reject Box */}
              {rejecting && (
                <div
                  className="kyc-action-reject-box"
                  style={{
                    borderRadius: '12px',
                    padding: '22px 24px',
                    boxShadow: '0 4px 16px -2px rgba(225, 29, 72, 0.08), 0 2px 6px -1px rgba(0, 0, 0, 0.03)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '10px',
                          background: 'rgba(239, 68, 68, 0.12)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#ef4444',
                          flexShrink: 0,
                        }}
                      >
                        <AlertTriangle size={20} />
                      </div>
                      <div>
                        <h5 style={{ fontWeight: 700, fontSize: '15.5px', margin: 0, color: 'var(--text-main, #0f172a)' }}>
                          Reject KYC Application
                        </h5>
                        <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--text-muted, #64748b)' }}>
                          Specify the compliance reason for rejection. This rationale will be saved in the client&apos;s audit record.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRejecting(false)}
                      style={{
                        background: 'rgba(0, 0, 0, 0.04)',
                        border: 'none',
                        color: 'var(--text-muted, #64748b)',
                        cursor: 'pointer',
                        padding: '6px',
                        borderRadius: '6px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease',
                      }}
                      title="Cancel"
                      aria-label="Cancel"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Quick Reason Templates */}
                  <div style={{ marginBottom: '16px' }}>
                    <span style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-main, #334155)', marginBottom: '8px' }}>
                      Quick Reason Templates (Click to fill):
                    </span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {[
                        'PAN / Aadhaar document image is blurry or unreadable.',
                        'Name provided does not match official UIDAI / NSDL records.',
                        'Address proof document is invalid or older than 3 months.',
                        'Date of birth mismatch between application and ID document.',
                        'Incomplete document submission (back side of Aadhaar missing).',
                      ].map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`kyc-preset-chip ${rejectionReason === preset ? 'active' : ''}`}
                          onClick={() => setRejectionReason(preset)}
                          title="Click to apply this reason"
                        >
                          <span style={{ fontSize: '12px', opacity: rejectionReason === preset ? 1 : 0.7 }}>
                            {rejectionReason === preset ? '✓' : '•'}
                          </span>
                          <span>{preset}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Textarea */}
                  <div style={{ marginBottom: '16px' }}>
                    <label
                      htmlFor="rejection-reason-textarea"
                      style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-main, #1e293b)', marginBottom: '6px' }}
                    >
                      Rejection Reason <span style={{ color: '#e11d48' }}>*</span>
                    </label>
                    <textarea
                      id="rejection-reason-textarea"
                      className="kyc-reject-textarea"
                      rows={3}
                      placeholder="Type or select a reason above (e.g. Aadhaar image unreadable, PAN mismatch with tax records)..."
                      value={rejectionReason}
                      onChange={e => setRejectionReason(e.target.value)}
                      style={{
                        display: 'block',
                        width: '100%',
                        minHeight: '85px',
                        padding: '10px 14px',
                        fontSize: '13.5px',
                        lineHeight: '1.5',
                        borderRadius: '8px',
                        outline: 'none',
                        boxSizing: 'border-box',
                        resize: 'vertical',
                        fontFamily: 'inherit',
                      }}
                      required
                    />
                  </div>

                  {/* Internal Remarks */}
                  <div style={{ marginBottom: '18px' }}>
                    <label
                      htmlFor="kyc-rejection-remarks-input"
                      style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-main, #1e293b)', marginBottom: '6px' }}
                    >
                      Internal Remarks <span style={{ fontSize: '11.5px', fontWeight: 400, color: 'var(--text-muted, #64748b)' }}>(Optional - for audit log)</span>
                    </label>
                    <input
                      id="kyc-rejection-remarks-input"
                      type="text"
                      className="kyc-reject-input"
                      value={adminRemarks}
                      onChange={e => setAdminRemarks(e.target.value)}
                      placeholder="Internal compliance notes for audit trail…"
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '9px 12px',
                        fontSize: '13px',
                        borderRadius: '8px',
                        outline: 'none',
                        boxSizing: 'border-box',
                        fontFamily: 'inherit',
                      }}
                    />
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
                    <button
                      type="button"
                      className="upzet-btn-secondary"
                      onClick={() => setRejecting(false)}
                      disabled={busy}
                      style={{ padding: '8px 18px', fontSize: '13px' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="upzet-btn-primary"
                      style={{
                        background: '#059669',
                        borderColor: '#059669',
                        color: '#ffffff',
                        padding: '8px 20px',
                        fontSize: '13.5px',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        borderRadius: '8px',
                        boxShadow: '0 4px 10px rgba(5, 150, 105, 0.25)',
                        cursor: busy || !rejectionReason.trim() ? 'not-allowed' : 'pointer',
                        opacity: busy || !rejectionReason.trim() ? 0.7 : 1,
                      }}
                      onClick={handleReject}
                      disabled={busy || !rejectionReason.trim()}
                    >
                      {busy && <span className="upzet-spinner-xs" />}
                      <span>{busy ? 'Rejecting Application…' : 'Confirm Rejection'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* In-App KYC Document Lightbox Modal */}
      {previewModalDoc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewModalDoc(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99999,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="kyc-modal-dialog"
            style={{
              backgroundColor: 'var(--bg-card, #ffffff)',
              borderRadius: '12px',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.4)',
              width: '100%',
              maxWidth: '820px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border-color, #e2e8f0)',
              animation: 'modalFadeIn 0.15s ease-out',
            }}
          >
            {/* Modal Header */}
            <div
              className="kyc-modal-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 20px',
                borderBottom: '1px solid var(--border-color, #e2e8f0)',
                background: 'var(--bg-card-hover, #f8fafc)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '32px',
                    height: '32px',
                    borderRadius: '8px',
                    background: '#0d9488',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <FileText size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-main, #0f172a)' }}>
                    {previewModalDoc.title}
                  </h3>
                  <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)' }}>
                    Applicant: {currentUser.name} (Client #{currentUser.id})
                  </span>
                </div>
              </div>

              {/* Controls: Download, Zoom & Close Icon */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Prominent Luxury Download Button */}
                <button
                  type="button"
                  title="Download Document / PDF"
                  onClick={() => {
                    const downloadUrl = previewModalDoc.url.includes('?') ? `${previewModalDoc.url}&download=1` : `${previewModalDoc.url}?download=1`;
                    window.open(downloadUrl, '_blank');
                    toast(`Downloading ${previewModalDoc.title}...`);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    boxShadow: '0 3px 10px rgba(16, 185, 129, 0.35)',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: 'none',
                    letterSpacing: '0.3px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Download size={14} />
                  <span>Download Document</span>
                </button>

                <button
                  type="button"
                  title="Zoom Out"
                  className="kyc-modal-btn"
                  onClick={() => setZoomScale((prev) => Math.max(0.5, Number((prev - 0.25).toFixed(2))))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '30px',
                    height: '30px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    background: 'var(--bg-card, #ffffff)',
                    color: 'var(--text-main, #334155)',
                    cursor: 'pointer',
                  }}
                >
                  <ZoomOut size={15} />
                </button>
                <span style={{ fontSize: '11.5px', fontWeight: 600, minWidth: '40px', textAlign: 'center', color: 'var(--text-muted, #475569)' }}>
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  title="Zoom In"
                  className="kyc-modal-btn"
                  onClick={() => setZoomScale((prev) => Math.min(3, Number((prev + 0.25).toFixed(2))))}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '30px',
                    height: '30px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    background: 'var(--bg-card, #ffffff)',
                    color: 'var(--text-main, #334155)',
                    cursor: 'pointer',
                  }}
                >
                  <ZoomIn size={15} />
                </button>
                <button
                  type="button"
                  title="Reset Zoom"
                  className="kyc-modal-btn"
                  onClick={() => setZoomScale(1)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '30px',
                    height: '30px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    background: 'var(--bg-card, #ffffff)',
                    color: 'var(--text-main, #334155)',
                    cursor: 'pointer',
                  }}
                >
                  <RotateCcw size={14} />
                </button>

                <div style={{ width: '1px', height: '18px', background: 'var(--border-color, #cbd5e1)', margin: '0 4px' }} />

                {/* Prominent Cross Icon to close */}
                <button
                  type="button"
                  title="Close Modal (Esc)"
                  className="kyc-modal-btn"
                  onClick={() => setPreviewModalDoc(null)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '32px',
                    height: '32px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    background: 'var(--bg-card, #ffffff)',
                    color: 'var(--text-muted, #475569)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = '#ef4444';
                    e.currentTarget.style.borderColor = '#fca5a5';
                    e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'var(--text-muted, #475569)';
                    e.currentTarget.style.borderColor = 'var(--border-color, #cbd5e1)';
                    e.currentTarget.style.backgroundColor = 'var(--bg-card, #ffffff)';
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body: Document Display */}
            <div
              style={{
                padding: '20px',
                background: '#0f172a',
                overflow: 'auto',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '360px',
                maxHeight: 'calc(88vh - 75px)',
              }}
            >
              {previewModalDoc.url.toLowerCase().split('?')[0].endsWith('.pdf') || previewModalDoc.url.includes('agreement-pdf') || previewModalDoc.url.includes('/pdf') ? (
                <iframe
                  src={previewModalDoc.url}
                  title={previewModalDoc.title}
                  style={{
                    width: '100%',
                    height: '580px',
                    border: 'none',
                    borderRadius: '8px',
                    background: '#ffffff',
                  }}
                />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                  <img
                    src={previewModalDoc.url}
                    alt={previewModalDoc.title}
                    style={{
                      maxWidth: '100%',
                      maxHeight: 'calc(88vh - 120px)',
                      objectFit: 'contain',
                      borderRadius: '6px',
                      transform: `scale(${zoomScale})`,
                      transformOrigin: 'center center',
                      transition: 'transform 0.15s ease',
                      boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
