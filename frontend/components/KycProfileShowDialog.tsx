'use client';

import { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Pencil,
  Trash2,
  FileCheck2,
  User as UserIcon,
  CreditCard,
  Hash,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { formatDate, formatDob } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { KycProfile } from '@/lib/types';

interface KycProfileShowDialogProps {
  profile: KycProfile;
  onClose: () => void;
  onEdit: (profile: KycProfile) => void;
  onDelete: (profile: KycProfile) => void;
}

export default function KycProfileShowDialog({
  profile,
  onClose,
  onEdit,
  onDelete,
}: KycProfileShowDialogProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  const user = profile.user;

  return (
    <div className="user-dialog-overlay" onClick={onClose}>
      <div className="user-show-card" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="dialog-top-bar">
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">KYC PROFILE RECORD</span>
            <span className={`status-pill ${profile.verification_status}`}>
              <span className={`status-dot ${profile.verification_status}`} />
              <span className="capitalize">{profile.verification_status ? profile.verification_status.charAt(0).toUpperCase() + profile.verification_status.slice(1) : ''}</span>
            </span>
          </div>
          <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Profile Header */}
        <div className="user-show-profile">
          <div className="show-avatar-large">
            <span className="show-avatar-initials">
              <FileCheck2 size={28} />
            </span>
          </div>
          <h2 className="show-user-name">{user?.name || `Client #${profile.user_id}`}</h2>
          <span className="show-user-role">{user?.email || 'Registered Trading Client'}</span>
        </div>

        {/* Detail Items Grid */}
        <div className="user-show-details-list">
          {/* PAN Number */}
          <div className="detail-row">
            <div className="detail-label">
              <CreditCard size={15} />
              <span>PAN Number</span>
            </div>
            <div className="detail-value-wrap">
              <strong className="detail-value font-mono">
                {profile.pan_number || 'Not provided'}
              </strong>
              {profile.pan_number && (
                <button
                  type="button"
                  className="copy-icon-btn"
                  onClick={() => copyToClipboard(profile.pan_number!, 'PAN Number')}
                  title="Copy PAN"
                >
                  {copiedKey === 'PAN Number' ? (
                    <Check size={14} className="text-emerald-500" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Aadhaar Number */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Aadhaar Number</span>
            </div>
            <div className="detail-value-wrap">
              <strong className="detail-value font-mono">
                {profile.aadhaar_number || profile.aadhaar_last_four || 'Not provided'}
              </strong>
              {(profile.aadhaar_number || profile.aadhaar_last_four) && (
                <button
                  type="button"
                  className="copy-icon-btn"
                  onClick={() => copyToClipboard((profile.aadhaar_number || profile.aadhaar_last_four)!, 'Aadhaar Number')}
                  title="Copy Aadhaar"
                >
                  {copiedKey === 'Aadhaar Number' ? (
                    <Check size={14} className="text-emerald-500" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Date of Birth */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Date of Birth</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{formatDob(profile.date_of_birth)}</span>
            </div>
          </div>

          {/* Father's Name */}
          <div className="detail-row">
            <div className="detail-label">
              <UserIcon size={15} />
              <span>Father&apos;s Name</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{profile.father_name || 'Not provided'}</span>
            </div>
          </div>

          {/* Residential Address */}
          <div className="detail-row">
            <div className="detail-label">
              <MapPin size={15} />
              <span>Address</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">
                {profile.address || '—'}
                {profile.city && `, ${profile.city}`}
                {profile.state && `, ${profile.state}`}
                {profile.pincode && ` - ${profile.pincode}`}
              </span>
            </div>
          </div>

          {/* Verification Audit */}
          <div className="detail-row">
            <div className="detail-label">
              {profile.verification_status === 'verified' ? (
                <CheckCircle2 size={15} className="text-emerald-500" />
              ) : profile.verification_status === 'rejected' ? (
                <XCircle size={15} className="text-red-500" />
              ) : (
                <Clock size={15} className="text-amber-500" />
              )}
              <span>Status & Audit</span>
            </div>
            <div className="detail-value-wrap">
              <span className={`upzet-badge ${profile.verification_status}`}>
                <span className={`status-dot ${profile.verification_status}`} />
                <span className="capitalize">{profile.verification_status ? profile.verification_status.charAt(0).toUpperCase() + profile.verification_status.slice(1) : ''}</span>
              </span>
              {profile.verified_at && (
                <small className="text-muted ml-2">at {formatDate(profile.verified_at)}</small>
              )}
            </div>
          </div>

          {/* Rejection Reason if rejected */}
          {profile.verification_status === 'rejected' && profile.rejection_reason && (
            <div className="detail-row alert-row">
              <div className="detail-label text-danger">
                <AlertTriangle size={15} />
                <span>Rejection Reason</span>
              </div>
              <div className="detail-value-wrap">
                <span className="text-danger font-medium">{profile.rejection_reason}</span>
              </div>
            </div>
          )}

          {/* Secure Record ID */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Record ID</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{encodeSecureId(profile.id)}</code>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="dialog-actions-row">
          <button
            type="button"
            className="upzet-btn-primary"
            onClick={() => onEdit(profile)}
          >
            <Pencil size={15} />
            <span>Edit Profile</span>
          </button>
          <button
            type="button"
            className="upzet-btn-danger"
            onClick={() => onDelete(profile)}
          >
            <Trash2 size={15} />
            <span>Delete Record</span>
          </button>
        </div>
      </div>
    </div>
  );
}
