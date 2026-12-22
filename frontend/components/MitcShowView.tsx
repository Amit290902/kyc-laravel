'use client';

import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Pencil,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  FileText,
  User as UserIcon,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Check,
  AlertTriangle,
  FileCheck2,
  Trash2,
  Copy,
  Download,
  ExternalLink,
} from 'lucide-react';
import { api as defaultApi, errorMessage as defaultErrorMessage } from '@/lib/api';
import { toast as defaultToast } from '@/lib/alerts';
import type { MitcProfile } from '@/lib/types';

export type { MitcProfile };

interface MitcShowViewProps {
  profile: MitcProfile;
  onBack: () => void;
  onEdit: (profile: MitcProfile) => void;
  onRefresh?: () => void;
  onDelete?: (profile: MitcProfile) => void;
  api?: typeof defaultApi;
  toast?: typeof defaultToast;
  errorMessage?: typeof defaultErrorMessage;
}

export default function MitcShowView({
  profile: initialProfile,
  onBack,
  onEdit,
  onRefresh = () => {},
  onDelete,
  api = defaultApi,
  toast = defaultToast,
  errorMessage = defaultErrorMessage,
}: MitcShowViewProps) {
  const [profile, setProfile] = useState<MitcProfile>(initialProfile);
  const [activeTab, setActiveTab] = useState<'profile' | 'documents' | 'consent'>('profile');
  const [rejecting, setRejecting] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [busy, setBusy] = useState(false);

  // Fullscreen Document Lightbox Modal State
  const [previewModalDoc, setPreviewModalDoc] = useState<{ title: string; url: string; type: string } | null>(null);
  const [zoomScale, setZoomScale] = useState(1);

  useEffect(() => {
    setProfile(initialProfile);
  }, [initialProfile]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && previewModalDoc) {
        setPreviewModalDoc(null);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewModalDoc]);

  function formatDate(d?: string | null) {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return d;
    }
  }

  function formatDateTime(d?: string | null) {
    if (!d) return '—';
    try {
      return new Date(d).toLocaleString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return d;
    }
  }

  // Quick Direct Accept ("accept seedhe ho jayega")
  async function handleAccept() {
    setBusy(true);
    try {
      const res = await api<{ success: boolean; data: MitcProfile; message?: string }>(
        `/mitc-profiles/${profile.id}/accept`,
        {
          method: 'POST',
          body: JSON.stringify({ admin_remarks: adminRemarks.trim() || null }),
        }
      );
      toast(res.message || 'MITC agreement accepted and verified successfully.');
      setProfile((prev) => ({
        ...prev,
        verification_status: 'verified',
        verified_at: new Date().toISOString(),
        rejection_reason: null,
      }));
      setRejecting(false);
      onRefresh();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  // Reject with Reasons ("reject mai wohi same UI aayegi jo apni kyc mai aati hai reason daalne ki and submit ok")
  async function handleReject() {
    if (!rejectionReason.trim()) {
      toast('Please specify a rejection reason.', 'error');
      return;
    }
    setBusy(true);
    try {
      const res = await api<{ success: boolean; data: MitcProfile; message?: string }>(
        `/mitc-profiles/${profile.id}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({
            rejection_reason: rejectionReason.trim(),
            admin_remarks: adminRemarks.trim() || null,
          }),
        }
      );
      toast(res.message || 'MITC agreement rejected with stated reason.');
      setProfile((prev) => ({
        ...prev,
        verification_status: 'rejected',
        verified_at: null,
        rejection_reason: rejectionReason.trim(),
      }));
      setRejecting(false);
      onRefresh();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  }

  const vStatus = profile.verification_status;

  return (
    <div className="user-show-page-wrapper">
      {/* Top Header Bar */}
      <div
        className="show-page-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to directory"
            aria-label="Back to directory"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
              {profile.full_name}{' '}
              <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted, #64748b)' }}>
                #MITC-{String(profile.id).padStart(6, '0')}
              </span>
            </h2>
            <span style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)' }}>
              Most Important Terms and Conditions (MITC) Profile &amp; Compliance Details
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className={`status-pill ${vStatus}`} style={{ textTransform: 'capitalize' }}>
            <span className={`status-dot ${vStatus}`} />
            MITC {vStatus ? vStatus.charAt(0).toUpperCase() + vStatus.slice(1) : ''}
          </span>

          <button type="button" className="upzet-btn-primary" onClick={() => onEdit(profile)}>
            <Pencil size={15} />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Main Responsive Grid: Left Profile Card, Right Tabbed Details */}
      <div className="user-show-grid">
        {/* Left Side: Summary Card */}
        <div className="upzet-card" style={{ padding: '24px', textAlign: 'center' }}>
          <div
            style={{
              width: '88px',
              height: '88px',
              borderRadius: '50%',
              margin: '0 auto 16px',
              border: '3px solid #0284c7',
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'center',
              background: '#f0f9ff',
              fontSize: '28px',
              fontWeight: 700,
              color: '#0284c7',
            }}
          >
            {profile.full_name ? profile.full_name.charAt(0).toUpperCase() : 'M'}
          </div>

          <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 4px', color: 'var(--text-main, #0f172a)' }}>
            {profile.full_name}
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', margin: '0 0 16px' }}>
            {profile.email || 'No email registered'}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', textAlign: 'left', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted, #64748b)' }}>Mobile Phone</span>
              <strong style={{ color: 'var(--text-main, #0f172a)' }}>{profile.mobile || '—'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted, #64748b)' }}>PAN Number</span>
              <strong style={{ fontFamily: 'monospace', color: 'var(--text-main, #0f172a)' }}>
                {profile.pan_number || '—'}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--text-muted, #64748b)' }}>Client Record</span>
              <strong style={{ color: 'var(--text-main, #0f172a)' }}>
                {profile.user ? `Linked (ID #${profile.user.id})` : 'Guest / Web sub'}
              </strong>
            </div>
          </div>

          {/* Status Box */}
          <div
            style={{
              marginTop: '24px',
              padding: '16px',
              borderRadius: '8px',
              background: vStatus === 'verified' ? '#f0fdf4' : vStatus === 'rejected' ? '#fef2f2' : '#fffbeb',
              border: `1px solid ${vStatus === 'verified' ? '#bbf7d0' : vStatus === 'rejected' ? '#fecaca' : '#fef08a'}`,
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>
              {vStatus === 'verified' ? (
                <>
                  <CheckCircle size={18} className="text-emerald-600" />
                  <span style={{ color: '#15803d' }}>MITC Verified &amp; Accepted</span>
                </>
              ) : vStatus === 'rejected' ? (
                <>
                  <XCircle size={18} className="text-rose-600" />
                  <span style={{ color: '#b91c1c' }}>MITC Rejected</span>
                </>
              ) : (
                <>
                  <Clock size={18} className="text-amber-600" />
                  <span style={{ color: '#b45309' }}>MITC Under Compliance Review</span>
                </>
              )}
            </div>

            {profile.verified_at && (
              <small style={{ display: 'block', color: '#15803d' }}>
                Approved: {formatDateTime(profile.verified_at)}
              </small>
            )}

            {profile.rejection_reason && (
              <div style={{ marginTop: '8px', fontSize: '12px', color: '#b91c1c', background: '#fee2e2', padding: '6px 8px', borderRadius: '4px' }}>
                <strong>Rejection Reason:</strong> {profile.rejection_reason}
              </div>
            )}

            {profile.admin_remarks && (
              <div style={{ marginTop: '6px', fontSize: '12px', color: '#475569' }}>
                <strong>Remarks:</strong> {profile.admin_remarks}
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
                backgroundColor: activeTab === 'profile' ? '#0284c7' : 'var(--bg-card, #f8fafc)',
                color: activeTab === 'profile' ? '#ffffff' : 'var(--text-muted, #475569)',
                border: activeTab === 'profile' ? '1px solid #0284c7' : '1px solid var(--border-color, #cbd5e1)',
                boxShadow: activeTab === 'profile' ? '0 3px 8px rgba(2, 132, 199, 0.28)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <UserIcon size={16} />
              <span>Applicant &amp; Identity</span>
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
                backgroundColor: activeTab === 'documents' ? '#0284c7' : 'var(--bg-card, #f8fafc)',
                color: activeTab === 'documents' ? '#ffffff' : 'var(--text-muted, #475569)',
                border: activeTab === 'documents' ? '1px solid #0284c7' : '1px solid var(--border-color, #cbd5e1)',
                boxShadow: activeTab === 'documents' ? '0 3px 8px rgba(2, 132, 199, 0.28)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <FileText size={16} />
              <span>Agreement &amp; Signature Documents</span>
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
                {[profile.agreement_url, profile.signature_url].filter(Boolean).length}/2
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('consent')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: activeTab === 'consent' ? 700 : 500,
                backgroundColor: activeTab === 'consent' ? '#0284c7' : 'var(--bg-card, #f8fafc)',
                color: activeTab === 'consent' ? '#ffffff' : 'var(--text-muted, #475569)',
                border: activeTab === 'consent' ? '1px solid #0284c7' : '1px solid var(--border-color, #cbd5e1)',
                boxShadow: activeTab === 'consent' ? '0 3px 8px rgba(2, 132, 199, 0.28)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <ShieldCheck size={16} />
              <span>Consent &amp; Audit Trail</span>
            </button>
          </div>

          {/* Tab 1: Applicant & Identity */}
          {activeTab === 'profile' && (
            <div className="upzet-card" style={{ padding: '24px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} className="text-teal-600" />
                <span>Identity &amp; Account Information</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Full Legal Name</small>
                  <p style={{ fontWeight: 600, fontSize: '15px' }}>{profile.full_name || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>PAN Card Number</small>
                  <p style={{ fontWeight: 600, fontSize: '15px', fontFamily: 'monospace' }}>
                    {profile.pan_number || 'Not provided'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Father&apos;s Name</small>
                  <p style={{ fontWeight: 600 }}>{profile.father_name || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Date of Birth</small>
                  <p style={{ fontWeight: 600 }}>{profile.date_of_birth ? formatDate(profile.date_of_birth) : 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Mobile Phone</small>
                  <p style={{ fontWeight: 600 }}>{profile.mobile || '—'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Email Address</small>
                  <p style={{ fontWeight: 600 }}>{profile.email || '—'}</p>
                </div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Residential Address</small>
                  <p style={{ fontWeight: 600 }}>{profile.address || 'Not provided'}</p>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Agreement & Signature Documents */}
          {activeTab === 'documents' && (
            <div className="upzet-card" style={{ padding: '24px' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '18px',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <h4 style={{ fontSize: '16px', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={18} className="text-teal-600" />
                  <span>MITC Agreement &amp; Signature Documents</span>
                </h4>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Click document preview or fullscreen icon to inspect
                </span>
              </div>

              {/* 2-Card Grid: Agreement Document & Signature Image */}
              <div className="kyc-docs-grid">
                {[
                  {
                    key: 'agreement',
                    title: 'MITC Compliance Agreement (PDF)',
                    url: profile.agreement_pdf_url || `/api/admin/mitc-profiles/${profile.uuid || profile.id}/agreement-pdf`,
                    tag: 'Statutory Executed Agreement',
                  },
                  {
                    key: 'signature',
                    title: 'Client Signature Specimen',
                    url: profile.signature_url,
                    tag: 'Authorized Signature Proof',
                  },
                ].map((doc) => {
                  const isAgreement = doc.key === 'agreement';
                  const agreementBaseUrl = isAgreement
                    ? (doc.url && doc.url.includes('/agreement-pdf')
                        ? doc.url
                        : `/api/admin/mitc-profiles/${profile.uuid || profile.id}/agreement-pdf`)
                    : (doc.url || '');

                  const agreementPreviewUrl = isAgreement
                    ? (agreementBaseUrl.includes('?') ? `${agreementBaseUrl}&preview=1` : `${agreementBaseUrl}?preview=1`)
                    : '';
                  const agreementDownloadUrl = isAgreement
                    ? (agreementBaseUrl.includes('?') ? `${agreementBaseUrl}&download=1` : `${agreementBaseUrl}?download=1`)
                    : '';

                  return (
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
                      {/* Top Row: Title + Action Options on Top-Right Corner */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <h5 style={{ fontWeight: 600, fontSize: '13.5px', margin: 0, color: 'var(--text-main, #0f172a)' }}>
                            {doc.title}
                          </h5>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted, #64748b)' }}>{doc.tag}</span>
                        </div>

                        {doc.url ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              title={isAgreement ? "View MITC Agreement in new tab" : "View Document in Modal"}
                              onClick={() => {
                                if (isAgreement) {
                                  window.open(agreementPreviewUrl, '_blank');
                                } else {
                                  setPreviewModalDoc({ title: doc.title, url: doc.url!, type: doc.key });
                                  setZoomScale(1);
                                }
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                border: '1px solid var(--border-color, #cbd5e1)',
                                background: 'var(--bg-app, #f8fafc)',
                                color: 'var(--primary-teal, #0d9488)',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <Maximize2 size={13} />
                              <span>View Document</span>
                            </button>

                            <a
                              href={isAgreement ? agreementDownloadUrl : (doc.url!.includes('?') ? `${doc.url}&download=1` : `${doc.url}?download=1`)}
                              download={isAgreement ? `MITC_Agreement_${(profile.full_name || 'Client').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf` : undefined}
                              title={`Download ${doc.title}`}
                              onClick={() => {
                                defaultToast(isAgreement ? 'Downloading MITC Agreement PDF...' : `Downloading ${doc.title}...`, 'success');
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '4px 10px',
                                borderRadius: '6px',
                                border: '1px solid rgba(16, 185, 129, 0.4)',
                                background: 'rgba(16, 185, 129, 0.08)',
                                color: '#059669',
                                fontSize: '11.5px',
                                fontWeight: 600,
                                cursor: 'pointer',
                                textDecoration: 'none',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <Download size={13} />
                              <span>Download</span>
                            </a>
                          </div>
                        ) : (
                          <span style={{ fontSize: '11px', color: '#94a3b8', fontStyle: 'italic' }}>Not uploaded</span>
                        )}
                      </div>

                      {/* Document Preview Box */}
                      {doc.url ? (
                        <div
                          onClick={() => {
                            if (isAgreement) {
                              window.open(agreementPreviewUrl, '_blank');
                            } else {
                              setPreviewModalDoc({ title: doc.title, url: doc.url!, type: doc.key });
                              setZoomScale(1);
                            }
                          }}
                          style={{
                            height: '180px',
                            borderRadius: '8px',
                            background: '#f8fafc',
                            border: '1px dashed var(--border-color, #cbd5e1)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            overflow: 'hidden',
                            position: 'relative',
                          }}
                        >
                          {isAgreement || doc.url.toLowerCase().split('?')[0].endsWith('.pdf') ? (
                            <div style={{ textAlign: 'center', color: '#dc2626' }}>
                              <FileText size={44} style={{ margin: '0 auto 6px', display: 'block' }} />
                              <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>PDF Document</span>
                              <small style={{ display: 'block', color: '#64748b', fontSize: '11px' }}>
                                {isAgreement ? 'Click to view document' : 'Click to view modal'}
                              </small>
                            </div>
                          ) : (
                            <img
                              src={doc.url}
                              alt={doc.title}
                              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                            />
                          )}
                        </div>
                      ) : (
                        <div
                          style={{
                            height: '140px',
                            borderRadius: '8px',
                            background: 'rgba(0,0,0,0.02)',
                            border: '1px dashed var(--border-color, #cbd5e1)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#94a3b8',
                            gap: '6px',
                          }}
                        >
                          <FileCheck2 size={28} />
                          <span style={{ fontSize: '12px' }}>No document file attached</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* Tab 3: Consent & Audit Trail */}
          {activeTab === 'consent' && (
            <div className="upzet-card" style={{ padding: '24px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} className="text-teal-600" />
                <span>Statutory Consent &amp; Audit Trail</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Agreement Preview Accepted</small>
                  <p style={{ fontWeight: 600, color: profile.agreement_preview_accepted ? '#15803d' : '#b45309' }}>
                    {profile.agreement_preview_accepted ? '✓ Confirmed & Accepted Online' : 'Pending / Not Recorded'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Privacy Policy Accepted</small>
                  <p style={{ fontWeight: 600, color: profile.privacy_policy_accepted ? '#15803d' : '#b45309' }}>
                    {profile.privacy_policy_accepted ? '✓ Confirmed & Accepted Online' : 'Pending / Not Recorded'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Submission Timestamp</small>
                  <p style={{ fontWeight: 600 }}>{formatDateTime(profile.declaration_accepted_at || profile.created_at)}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Submitter IP Address</small>
                  <p style={{ fontWeight: 600, fontFamily: 'monospace' }}>{profile.ip_address || '—'}</p>
                </div>
                <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Device / User Agent</small>
                  <p style={{ fontWeight: 500, fontSize: '12px', color: 'var(--text-muted, #64748b)', wordBreak: 'break-all' }}>
                    {profile.user_agent || 'Web Client'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Action Desk: Direct Accept & Reject UI */}
          <div className="upzet-card" style={{ padding: '24px' }}>
            <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileCheck2 size={18} className="text-primary-teal" />
              <span>Compliance Verification Action Desk</span>
            </h4>

            {/* Default Action Buttons (When not actively rejecting) */}
            {!rejecting && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                {vStatus !== 'verified' ? (
                  <>
                    <button
                      type="button"
                      className="upzet-btn-primary"
                      style={{
                        background: '#059669',
                        borderColor: '#059669',
                        padding: '10px 20px',
                        fontSize: '13.5px',
                        fontWeight: 600,
                      }}
                      onClick={handleAccept}
                      disabled={busy}
                    >
                      <Check size={16} />
                      <span>{busy ? 'Verifying Agreement…' : 'Accept MITC Agreement'}</span>
                    </button>

                    <button
                      type="button"
                      style={{
                        background: '#ef4444',
                        borderColor: '#ef4444',
                        color: '#ffffff',
                        border: '1px solid #ef4444',
                        borderRadius: '6px',
                        padding: '10px 20px',
                        fontSize: '13.5px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                      onClick={() => {
                        setRejecting(true);
                        setRejectionReason(profile.rejection_reason || '');
                      }}
                      disabled={busy}
                    >
                      <X size={16} />
                      <span>Reject MITC Agreement</span>
                    </button>
                  </>
                ) : (
                  <span style={{ fontSize: '13px', color: '#15803d', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle size={16} />
                    MITC Agreement is fully verified and approved.
                  </span>
                )}
              </div>
            )}

            {/* Reject Box: Same UI as KYC with Presets & Reason textarea */}
            {rejecting && (
              <div
                className="kyc-action-reject-box"
                style={{
                  marginTop: '16px',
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
                        Reject MITC Agreement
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
                      'Signature file is blurry or does not match official bank records.',
                      'PAN details do not match the linked Demat account records.',
                      'Agreement document uploaded is incomplete or pages missing.',
                      'Client signature specimen missing or invalid document format.',
                      'Applicant contact information could not be verified by compliance desk.',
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
                    placeholder="Type or select a reason above (e.g. Signature specimen blurry or PAN mismatch)..."
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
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
                    htmlFor="rejection-remarks-input"
                    style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--text-main, #1e293b)', marginBottom: '6px' }}
                  >
                    Internal Remarks <span style={{ fontSize: '11.5px', fontWeight: 400, color: 'var(--text-muted, #64748b)' }}>(Optional - for audit log)</span>
                  </label>
                  <input
                    id="rejection-remarks-input"
                    type="text"
                    className="kyc-reject-input"
                    value={adminRemarks}
                    onChange={(e) => setAdminRemarks(e.target.value)}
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
                      cursor: busy || !rejectionReason.trim() ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      borderRadius: '8px',
                      boxShadow: '0 4px 10px rgba(5, 150, 105, 0.25)',
                      opacity: busy || !rejectionReason.trim() ? 0.7 : 1,
                    }}
                    onClick={handleReject}
                    disabled={busy || !rejectionReason.trim()}
                  >
                    {busy && <span className="upzet-spinner-xs" />}
                    <span>{busy ? 'Processing…' : 'Confirm Rejection'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Lightbox Modal */}
      {previewModalDoc && (
        <div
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
              maxWidth: '840px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border-color, #e2e8f0)',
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
                    background: '#0284c7',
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
                    Applicant: {profile.full_name} (#MITC-{String(profile.id).padStart(6, '0')})
                  </span>
                </div>
              </div>

              {/* Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Prominent Luxury Download Button */}
                <button
                  type="button"
                  title="Download Document / PDF"
                  onClick={() => {
                    const downloadUrl = previewModalDoc.url.includes('?') ? `${previewModalDoc.url}&download=1` : `${previewModalDoc.url}?download=1`;
                    window.open(downloadUrl, '_blank');
                    defaultToast(`Downloading ${previewModalDoc.title}...`, 'success');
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
                  }}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body */}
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
