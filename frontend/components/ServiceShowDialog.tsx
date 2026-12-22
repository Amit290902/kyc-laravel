'use client';

import { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Pencil,
  Trash2,
  Briefcase,
  FolderKanban,
  CreditCard,
  Clock,
  Sparkles,
  FileText,
  Hash,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { Service } from '@/lib/types';

interface ServiceShowDialogProps {
  service: Service;
  onClose: () => void;
  onEdit: (service: Service) => void;
  onDelete: (service: Service) => void;
}

export default function ServiceShowDialog({
  service,
  onClose,
  onEdit,
  onDelete,
}: ServiceShowDialogProps) {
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
        {/* Top Header */}
        <div className="dialog-top-bar">
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">TRADING SERVICE</span>
            <span className={`status-pill ${service.status}`}>
              <span className={`status-dot ${service.status}`} />
              <span className="capitalize">{service.status ? service.status.charAt(0).toUpperCase() + service.status.slice(1) : ''}</span>
            </span>
          </div>
          <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Profile Header */}
        <div className="user-show-profile">
          <div className="show-avatar-large">
            {service.image ? (
              <img
                src={`${service.image}?v=${encodeURIComponent(service.updated_at)}`}
                alt={service.name}
                className="show-avatar-img"
              />
            ) : (
              <span className="show-avatar-initials">
                <Briefcase size={28} />
              </span>
            )}
          </div>
          <h2 className="show-user-name">{service.name}</h2>
          <span className="show-user-role">
            {service.category?.name ? `${service.category.name}` : 'Uncategorized Service'}
          </span>
        </div>

        {/* Detail Items List */}
        <div className="user-show-details-list">
          {/* Price & Duration */}
          <div className="detail-row">
            <div className="detail-label">
              <CreditCard size={15} />
              <span>Pricing</span>
            </div>
            <div className="detail-value-wrap">
              <strong className="detail-value font-semibold text-emerald-500" style={{ fontSize: '15px' }}>
                {service.price !== null ? `₹${service.price.toLocaleString()}` : 'Free / Not set'}
              </strong>
              {service.duration && (
                <small className="text-muted ml-2">/ {service.duration}</small>
              )}
            </div>
          </div>

          {/* Slug URL */}
          <div className="detail-row">
            <div className="detail-label">
              <FolderKanban size={15} />
              <span>Slug</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{service.slug}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(service.slug, 'Slug')}
                title="Copy slug"
              >
                {copiedKey === 'Slug' ? (
                  <Check size={14} className="text-emerald-500" />
                ) : (
                  <Copy size={14} />
                )}
              </button>
            </div>
          </div>

          {/* Short Tagline */}
          {service.short_description && (
            <div className="detail-row">
              <div className="detail-label">
                <FileText size={15} />
                <span>Summary</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value">{service.short_description}</span>
              </div>
            </div>
          )}

          {/* Features Checklist */}
          {service.features && service.features.length > 0 && (
            <div className="detail-row" style={{ alignItems: 'flex-start' }}>
              <div className="detail-label" style={{ marginTop: '2px' }}>
                <Sparkles size={15} />
                <span>Features</span>
              </div>
              <div className="detail-value-wrap" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '5px' }}>
                {service.features.map((feat, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}>
                    <Check size={13} className="text-emerald-500" style={{ flexShrink: 0 }} />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Detailed Description */}
          {service.description && (
            <div className="detail-row" style={{ alignItems: 'flex-start' }}>
              <div className="detail-label" style={{ marginTop: '2px' }}>
                <FileText size={15} />
                <span>Description</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value" style={{ whiteSpace: 'pre-line', fontSize: '12px', lineHeight: 1.6 }}>
                  {service.description}
                </span>
              </div>
            </div>
          )}

          {/* Status & Sort Order */}
          <div className="detail-row">
            <div className="detail-label">
              {service.status === 'active' ? (
                <CheckCircle2 size={15} className="text-emerald-500" />
              ) : (
                <XCircle size={15} className="text-amber-500" />
              )}
              <span>Status</span>
            </div>
            <div className="detail-value-wrap">
              <span className={`upzet-badge ${service.status}`}>
                <span className={`status-dot ${service.status}`} />
                <span className="capitalize">{service.status ? service.status.charAt(0).toUpperCase() + service.status.slice(1) : ''}</span>
              </span>
              <small className="text-muted ml-3">Sort Order: {service.sort_order}</small>
            </div>
          </div>

          {/* Secure Record ID */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Record ID</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{encodeSecureId(service.id)}</code>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="dialog-actions-row">
          <button
            type="button"
            className="upzet-btn-primary"
            onClick={() => onEdit(service)}
          >
            <Pencil size={15} />
            <span>Edit Service</span>
          </button>
          <button
            type="button"
            className="upzet-btn-danger"
            onClick={() => onDelete(service)}
          >
            <Trash2 size={15} />
            <span>Delete Service</span>
          </button>
        </div>
      </div>
    </div>
  );
}
