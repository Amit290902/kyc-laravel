'use client';

import { useState } from 'react';
import { X, Copy, Check, Pencil, Trash2, ShieldCheck, Mail, Phone, Calendar, Hash, Key } from 'lucide-react';
import { formatDate, initials } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { User } from '@/lib/types';

interface UserShowDialogProps {
  user: User;
  onClose: () => void;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
}

export default function UserShowDialog({ user, onClose, onEdit, onDelete }: UserShowDialogProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="user-dialog-overlay" onClick={onClose}>
      <div className="user-show-card" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="dialog-top-bar">
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">CLIENT DETAILS</span>
            <span className={`status-pill ${user.status}`}>
              <span className={`status-dot ${user.status}`} />
              <span className="capitalize">{user.status ? user.status.charAt(0).toUpperCase() + user.status.slice(1) : ''}</span>
            </span>
          </div>
          <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Profile Header */}
        <div className="user-show-profile">
          <div
            className="show-avatar-large"
            style={{
              width: 76,
              height: 76,
              borderRadius: '50%',
              margin: '0 auto 12px',
              border: '2px solid var(--primary-teal)',
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'center',
              background: '#ecfdf5',
              flexShrink: 0,
            }}
          >
            {user.profile_image ? (
              <img
                src={`${user.profile_image}?v=${encodeURIComponent(user.updated_at)}`}
                alt={user.name}
                className="show-avatar-img"
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
              />
            ) : (
              <span className="show-avatar-initials">{initials(user.name)}</span>
            )}
          </div>
          <h2 className="show-user-name">{user.name}</h2>
          <span className="show-user-role">Registered Trading Client</span>
        </div>

        {/* Detail Items Grid */}
        <div className="user-show-details-list">
          {/* Email */}
          <div className="detail-row">
            <div className="detail-label">
              <Mail size={15} />
              <span>Email Address</span>
            </div>
            <div className="detail-value-wrap">
              <strong className="detail-value">{user.email}</strong>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(user.email, 'Email')}
                title="Copy email"
              >
                {copiedKey === 'Email' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Phone */}
          <div className="detail-row">
            <div className="detail-label">
              <Phone size={15} />
              <span>Phone Number</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{user.phone || 'Not provided'}</span>
            </div>
          </div>

          {/* Record ID */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Record ID</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{encodeSecureId(user.id)}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(encodeSecureId(user.id), 'Record ID')}
                title="Copy Record ID"
              >
                {copiedKey === 'Record ID' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Timestamps */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Created At</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{formatDate(user.created_at)}</span>
            </div>
          </div>

          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Last Updated</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{formatDate(user.updated_at)}</span>
            </div>
          </div>

          {user.deleted_at && (
            <div className="detail-row">
              <div className="detail-label text-danger">
                <Trash2 size={15} />
                <span>Deleted At</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value text-danger">{formatDate(user.deleted_at)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons Footer */}
        <div className="dialog-actions-footer">
          <button
            type="button"
            className="action-pill-btn danger"
            onClick={() => {
              onClose();
              onDelete(user);
            }}
          >
            <Trash2 size={15} />
            <span>Delete User</span>
          </button>

          <div className="flex-right-actions">
            <button type="button" className="upzet-btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => {
                onClose();
                onEdit(user);
              }}
            >
              <Pencil size={15} />
              <span>Edit User</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
