'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  User as UserIcon,
  Mail,
  Phone,
  Calendar,
  Hash,
  ShieldCheck,
  FileText,
  MapPin,
  Briefcase,
  CheckCircle,
  XCircle,
  Clock,
  Maximize2,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  Video,
} from 'lucide-react';
import { formatDate, formatDob, initials } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { KycProfile } from '@/lib/types';

interface KycProfileShowViewProps {
  profile: KycProfile;
  onBack: () => void;
  onEdit: (profile: KycProfile) => void;
  onDelete: (profile: KycProfile) => void;
  canEdit?: boolean;
  canDelete?: boolean;
}

export default function KycProfileShowView({
  profile,
  onBack,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = true,
}: KycProfileShowViewProps) {
  const [activeTab, setActiveTab] = useState<'profile' | 'documents'>('profile');
  const [previewModalDoc, setPreviewModalDoc] = useState<{ title: string; url: string; type: string } | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);

  const user = profile.user;
  const displayName = profile.full_name || user?.name || `Client #${profile.user_id}`;
  const kycStatus = profile.verification_status || 'pending';
  const digioStatus = String((profile as any).digio_status || '').toLowerCase();
  const digioRequestId = (profile as any).digio_request_id as string | undefined;
  const digioVerifiedAt = (profile as any).digio_verified_at as string | undefined;
  const isDigioVerified =
    kycStatus === 'verified' &&
    (digioStatus === 'completed' ||
      digioStatus === 'approved' ||
      digioStatus === 'success' ||
      Boolean(digioVerifiedAt));

  const panFrontUrl = profile.pan_document_url;
  const aadhaarFrontUrl = profile.aadhaar_front_url || profile.aadhaar_front_image_url;
  const aadhaarBackUrl = profile.aadhaar_back_url || profile.aadhaar_back_image_url;
  const signatureUrl = (profile as any).signature_url || (profile as any).signature_image_url || null;
  const videoUrl = (profile as any).video_url || null;
  const uploadedCount = [videoUrl].filter(Boolean).length;

  const renderMediaCard = (doc: { key: string; title: string; url: string | null | undefined; tag: string }) => (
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <div style={{ fontSize: '13.5px', fontWeight: 600 }}>{doc.title}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted, #64748b)' }}>{doc.tag}</div>
        </div>
        {doc.url ? (
          <span
            style={{
              fontSize: '11px',
              fontWeight: 600,
              color: 'var(--primary-indigo, #4F46E5)',
              background: '#eef2ff',
              padding: '2px 7px',
              borderRadius: '4px',
            }}
          >
            Available
          </span>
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

      {doc.url ? (
        doc.key === 'digio_video' ? (
          <div
            style={{
              position: 'relative',
              height: '200px',
              borderRadius: '8px',
              overflow: 'hidden',
              border: '1px solid #e2e8f0',
              background: '#0f172a',
            }}
          >
            <video
              src={doc.url}
              controls
              playsInline
              preload="metadata"
              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          </div>
        ) : (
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
                <FileText size={34} style={{ margin: '0 auto 6px', color: 'var(--primary-indigo, #4F46E5)' }} />
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#f8fafc' }}>PDF Document</div>
                <div style={{ fontSize: '11px', color: '#94a3b8' }}>Click for fullscreen preview</div>
              </div>
            ) : (
              <img
                src={doc.url}
                alt={doc.title}
                style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.94 }}
              />
            )}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                opacity: 0,
                transition: 'opacity 0.2s',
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
        )
      ) : (
        <div
          style={{
            height: doc.key === 'digio_video' ? '200px' : '145px',
            borderRadius: '8px',
            border: '1px dashed var(--border-color, #cbd5e1)',
            background: 'var(--bg-app, #f8fafc)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted, #94a3b8)',
            fontSize: '12px',
            gap: '6px',
          }}
        >
          {doc.key === 'digio_video' ? <Video size={24} style={{ opacity: 0.4 }} /> : <FileText size={24} style={{ opacity: 0.4 }} />}
          <span>{doc.key === 'digio_video' ? 'No video recording attached' : 'No document attached'}</span>
        </div>
      )}
    </div>
  );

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
            title="Back to KYC Profiles"
            aria-label="Back to KYC Profiles"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
              {displayName}{' '}
              <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-muted, #64748b)' }}>
                #{encodeSecureId(profile.id)}
              </span>
            </h2>
            <span style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)' }}>
              KYC Profile &amp; Verification Details
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span className={`status-pill ${kycStatus}`} style={{ textTransform: 'capitalize' }}>
            <span className={`status-dot ${kycStatus}`} />
            KYC {kycStatus.charAt(0).toUpperCase() + kycStatus.slice(1)}
          </span>

          {canEdit && (
            <button type="button" className="upzet-btn-primary" onClick={() => onEdit(profile)}>
              <Pencil size={15} />
              <span>Edit Profile</span>
            </button>
          )}

          {canDelete && (
            <button
              type="button"
              className="action-icon-btn danger"
              onClick={() => onDelete(profile)}
              title="Delete Record"
            >
              <Trash2 size={16} />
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
              border: '3px solid var(--primary-indigo, #4F46E5)',
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'center',
              background: '#eef2ff',
              fontSize: '28px',
              fontWeight: 700,
              color: 'var(--primary-indigo, #4F46E5)',
            }}
          >
            <span>{initials(displayName)}</span>
          </div>

          <h3 style={{ fontSize: '18px', fontWeight: 700, margin: '0 0 4px' }}>{displayName}</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', margin: '0 0 16px' }}>
            Trading Client KYC Profile
          </p>

          <hr style={{ borderColor: 'var(--border-color, #e2e8f0)', margin: '16px 0' }} />

          <div style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={16} className="text-muted" />
              <span style={{ wordBreak: 'break-all' }}>{user?.email || 'No email provided'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Phone size={16} className="text-muted" />
              <span>{user?.phone || 'No phone provided'}</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Hash size={16} className="text-muted" />
              <code style={{ fontSize: '12px' }}>{encodeSecureId(profile.id)}</code>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={16} className="text-muted" />
              <span>Submitted {profile.created_at ? formatDate(profile.created_at) : '—'}</span>
            </div>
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
                  <span style={{ color: '#15803d' }}>
                    {(profile as any).is_kvl_verified ? 'KYC Verified (CVL KRA)' : isDigioVerified ? 'KYC Verified (Approved via Digio)' : 'KYC Verified'}
                  </span>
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

            {profile.verified_at && (
              <small style={{ display: 'block', color: '#15803d' }}>Approved: {formatDate(profile.verified_at)}</small>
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

        {/* Right Side: Tabbed Details */}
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
                backgroundColor: activeTab === 'profile' ? 'var(--primary-indigo, #4F46E5)' : 'var(--bg-card, #f8fafc)',
                color: activeTab === 'profile' ? '#ffffff' : 'var(--text-muted, #475569)',
                border: activeTab === 'profile' ? '1px solid var(--primary-indigo, #4F46E5)' : '1px solid var(--border-color, #cbd5e1)',
                boxShadow: activeTab === 'profile' ? '0 3px 8px rgba(79, 70, 229, 0.28)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <UserIcon size={16} />
              <span>Personal &amp; Identity</span>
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
                backgroundColor: activeTab === 'documents' ? 'var(--primary-indigo, #4F46E5)' : 'var(--bg-card, #f8fafc)',
                color: activeTab === 'documents' ? '#ffffff' : 'var(--text-muted, #475569)',
                border: activeTab === 'documents' ? '1px solid var(--primary-indigo, #4F46E5)' : '1px solid var(--border-color, #cbd5e1)',
                boxShadow: activeTab === 'documents' ? '0 3px 8px rgba(79, 70, 229, 0.28)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <FileText size={16} />
              <span>KYC Documents &amp; Uploads</span>
            </button>

            {/* Selfie & Video Verification is intentionally disabled for the client release.
            <button
              type="button"
              onClick={() => setActiveTab('verification')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: '8px',
                fontSize: '13.5px',
                fontWeight: activeTab === 'verification' ? 700 : 500,
                backgroundColor: activeTab === 'verification' ? '#0d9488' : 'var(--bg-card, #f8fafc)',
                color: activeTab === 'verification' ? '#ffffff' : 'var(--text-muted, #475569)',
                border: activeTab === 'verification' ? '1px solid #0d9488' : '1px solid var(--border-color, #cbd5e1)',
                boxShadow: activeTab === 'verification' ? '0 3px 8px rgba(13, 148, 136, 0.28)' : 'none',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
            >
              <Video size={16} />
              <span>Selfie &amp; Video</span>
              <span
                style={{
                  fontSize: '11px',
                  padding: '2px 7px',
                  borderRadius: '12px',
                  fontWeight: 700,
                  backgroundColor: activeTab === 'verification' ? 'rgba(255, 255, 255, 0.28)' : 'var(--border-color, #e2e8f0)',
                  color: activeTab === 'verification' ? '#ffffff' : 'var(--text-muted, #475569)',
                }}
              >
                {verificationCount}/2
              </span>
            </button>
            */}
          </div>

          {/* Tab 1: Personal & Identity */}
          {activeTab === 'profile' && (
            <div className="upzet-card" style={{ padding: '24px' }}>
              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} style={{ color: 'var(--primary-indigo, #4F46E5)' }} />
                <span>Identity &amp; Regulatory Credentials</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>PAN Card Number</small>
                  <p style={{ fontWeight: 600, fontSize: '15px', fontFamily: 'monospace' }}>{profile.pan_number || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Aadhaar Number</small>
                  <p style={{ fontWeight: 600, fontSize: '15px', fontFamily: 'monospace' }}>
                    {profile.aadhaar_number || profile.aadhaar_last_four || 'Not provided'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Date of Birth</small>
                  <p style={{ fontWeight: 600 }}>{profile.date_of_birth ? formatDob(profile.date_of_birth) : 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Gender &amp; Marital Status</small>
                  <p style={{ fontWeight: 600 }}>
                    {profile.gender || '—'} / {profile.marital_status || '—'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Father / Spouse Name</small>
                  <p style={{ fontWeight: 600 }}>{profile.father_name || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Mother Name</small>
                  <p style={{ fontWeight: 600 }}>{profile.mother_name || 'Not provided'}</p>
                </div>
              </div>

              <hr style={{ borderColor: 'var(--border-color, #e2e8f0)', margin: '20px 0' }} />

              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MapPin size={18} style={{ color: 'var(--primary-indigo, #4F46E5)' }} />
                <span>Address Information</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item" style={{ gridColumn: 'span 2' }}>
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Residential Address</small>
                  <p style={{ fontWeight: 600 }}>
                    {profile.address || 'Not provided'}
                    {profile.address_line2 ? `, ${profile.address_line2}` : ''}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>City &amp; State</small>
                  <p style={{ fontWeight: 600 }}>
                    {profile.city || '—'}, {profile.state || '—'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Pincode &amp; Country</small>
                  <p style={{ fontWeight: 600 }}>
                    {profile.pincode || '—'} ({profile.country || 'India'})
                  </p>
                </div>
              </div>

              <hr style={{ borderColor: 'var(--border-color, #e2e8f0)', margin: '20px 0' }} />

              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Briefcase size={18} style={{ color: 'var(--primary-indigo, #4F46E5)' }} />
                <span>Financial &amp; Risk Profiling</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Occupation</small>
                  <p style={{ fontWeight: 600 }}>{profile.occupation || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Annual Income Range</small>
                  <p style={{ fontWeight: 600 }}>{profile.income_range || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Trading Experience</small>
                  <p style={{ fontWeight: 600 }}>{profile.experience || 'Not provided'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Politically Exposed Person (PEP)</small>
                  <p style={{ fontWeight: 600 }}>{profile.is_pep ? 'Yes' : 'No'}</p>
                </div>
              </div>

              <hr style={{ borderColor: 'var(--border-color, #e2e8f0)', margin: '20px 0' }} />

              <h4 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={18} style={{ color: 'var(--primary-indigo, #4F46E5)' }} />
                <span>SEBI Regulatory Undertaking &amp; Audit Trail</span>
              </h4>

              <div className="user-detail-2col-grid">
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Statutory Declaration Status</small>
                  <p style={{ fontWeight: 600, color: '#15803d', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {profile.declaration_accepted !== false ? (
                      <>
                        <CheckCircle size={15} />
                        <span>Signed &amp; Acknowledged Online</span>
                      </>
                    ) : (
                      'Pending Declaration'
                    )}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Submission Timestamp</small>
                  <p style={{ fontWeight: 600 }}>
                    {profile.declaration_accepted_at
                      ? formatDate(profile.declaration_accepted_at)
                      : profile.created_at
                        ? formatDate(profile.created_at)
                        : '—'}
                  </p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>CVL KRA &amp; Video Verification</small>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: (profile as any).is_kvl_verified ? '#dcfce7' : '#fef3c7', color: (profile as any).is_kvl_verified ? '#15803d' : '#b45309' }}>
                      CVL KRA: {(profile as any).is_kvl_verified ? 'Verified' : 'Pending'}
                    </span>
                    <span style={{ fontSize: '12px', fontWeight: 700, padding: '3px 10px', borderRadius: '999px', background: (profile as any).is_video_verified ? '#dcfce7' : '#fef3c7', color: (profile as any).is_video_verified ? '#15803d' : '#b45309' }}>
                      Video KYC: {(profile as any).is_video_verified ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Submitter IP Address</small>
                  <p style={{ fontWeight: 600, fontFamily: 'monospace' }}>{profile.ip_address || '—'}</p>
                </div>
                <div className="detail-item">
                  <small style={{ color: 'var(--text-muted, #64748b)' }}>Device / User Agent</small>
                  <p style={{ fontWeight: 500, fontSize: '12px', color: 'var(--text-muted, #64748b)', wordBreak: 'break-all' }}>
                    {profile.user_agent || 'Web Client'}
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
                <FileText size={18} style={{ color: 'var(--primary-indigo, #4F46E5)' }} />
                  <span>Uploaded KYC Verification Documents</span>
                </h4>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Click document preview or fullscreen icon to inspect
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{ width: '100%', maxWidth: '480px' }}>
                  {[
                    {
                      key: 'digio_video',
                      title: 'Video KYC Verification',
                      url: videoUrl,
                      tag: (profile as any).is_video_verified ? 'Video Verified' : 'Pending Video Recording',
                    },
                  ].map(renderMediaCard)}
                </div>
              </div>
            </div>
          )}

          {/* Selfie & Video Verification remains disabled for this release.
          {activeTab === 'verification' && (
            <div className="upzet-card" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '18px', flexWrap: 'wrap', gap: '10px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: 600, margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Video size={18} className="text-teal-600" />
                  <span>Digio Selfie &amp; Video KYC</span>
                </h4>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  Live identity photo &amp; recorded video verification
                </span>
              </div>

              <div className="kyc-docs-grid">
                {[
                  {
                    key: 'aadhaar_photo',
                    title: 'Digio Photo / Selfie',
                    url: aadhaarPhotoUrl,
                    tag: 'Verified Identity Photo',
                  },
                  {
                    key: 'digio_video',
                    title: 'Video KYC Verification',
                    url: videoUrl,
                    tag: 'Digio Video Recording',
                  },
                ].map(renderMediaCard)}
              </div>
            </div>
          )}
          */}
        </div>
      </div>

      {/* Fullscreen Document Preview Modal */}
      {previewModalDoc && (
        <div
          onClick={() => setPreviewModalDoc(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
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
                    background: 'var(--primary-indigo, #4F46E5)',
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
                    Applicant: {displayName} (Client #{profile.user_id})
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  title="Download Document / PDF"
                  onClick={() => {
                    const downloadUrl = previewModalDoc.url.includes('?') ? `${previewModalDoc.url}&download=1` : `${previewModalDoc.url}?download=1`;
                    window.open(downloadUrl, '_blank');
                    void toast(`Downloading ${previewModalDoc.title}...`);
                  }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '6px 14px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, var(--primary-indigo, #4F46E5) 0%, var(--primary-hover, #4338CA) 100%)',
                    boxShadow: '0 3px 10px rgba(79, 70, 229, 0.35)',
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
              {previewModalDoc.url.toLowerCase().split('?')[0].endsWith('.pdf') ? (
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
