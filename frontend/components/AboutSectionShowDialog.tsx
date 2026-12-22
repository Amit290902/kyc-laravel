'use client';

import { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Pencil,
  Trash2,
  BookOpen,
  Calendar,
  Hash,
  Key,
  Tag,
  Layers,
  FileText,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { AboutSection } from '@/lib/types';

interface AboutSectionShowDialogProps {
  aboutSection: AboutSection;
  onClose: () => void;
  onEdit: (section: AboutSection) => void;
  onDelete: (section: AboutSection) => void;
}

export default function AboutSectionShowDialog({ aboutSection, onClose, onEdit, onDelete }: AboutSectionShowDialogProps) {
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
            <span className="dialog-eyebrow">ABOUT SECTION DETAILS</span>
            <span className={`status-pill ${aboutSection.status}`}>
              <span className={`status-dot ${aboutSection.status}`} />
              <span className="capitalize">{aboutSection.status ? aboutSection.status.charAt(0).toUpperCase() + aboutSection.status.slice(1) : ''}</span>
            </span>
          </div>
          <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Section Header */}
        <div className="user-show-profile">
          <div
            className="show-avatar-large"
            style={{
              width: 76,
              height: 76,
              borderRadius: 12,
              margin: '0 auto 12px',
              border: '2px solid var(--primary-teal)',
              overflow: 'hidden',
              display: 'grid',
              placeItems: 'center',
              background: '#ecfdf5',
              flexShrink: 0,
            }}
          >
            {aboutSection.image ? (
              <img
                src={`${aboutSection.image}?v=${encodeURIComponent(aboutSection.updated_at)}`}
                alt={aboutSection.title}
                className="show-avatar-img"
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 10, display: 'block' }}
              />
            ) : (
              <span className="show-avatar-initials">
                <BookOpen size={32} />
              </span>
            )}
          </div>
          <h2 className="show-user-name">{aboutSection.title}</h2>
          <span className="show-user-role">
            Type: {aboutSection.section_type || 'General'}
          </span>
        </div>

        {/* Detail Items Grid */}
        <div className="user-show-details-list">
          {/* Slug */}
          <div className="detail-row">
            <div className="detail-label">
              <Tag size={15} />
              <span>Slug</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code">/{aboutSection.slug}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(aboutSection.slug, 'Slug')}
                title="Copy slug"
              >
                {copiedKey === 'Slug' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Section Type */}
          <div className="detail-row">
            <div className="detail-label">
              <Layers size={15} />
              <span>Category / Type</span>
            </div>
            <div className="detail-value-wrap">
              <span className="badge-pill-soft blue">{aboutSection.section_type || 'general'}</span>
            </div>
          </div>

          {/* Sort Order */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Sort Order</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-code font-semibold">{aboutSection.sort_order ?? 0}</span>
            </div>
          </div>

          {/* Content */}
          {aboutSection.content && (
            <div className="detail-row" style={{ alignItems: 'flex-start' }}>
              <div className="detail-label" style={{ paddingTop: 4 }}>
                <FileText size={15} />
                <span>Content</span>
              </div>
              <div className="detail-value-wrap" style={{ maxWidth: '65%', textAlign: 'right' }}>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--text-main)', whiteSpace: 'pre-wrap' }}>
                  {aboutSection.content}
                </p>
              </div>
            </div>
          )}

          {/* Created At */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Created</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value text-muted">{formatDate(aboutSection.created_at)}</span>
            </div>
          </div>

          {/* Secure Record ID */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Record ID</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{encodeSecureId(aboutSection.id)}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(encodeSecureId(aboutSection.id), 'Record ID')}
                title="Copy Record ID"
              >
                {copiedKey === 'Record ID' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="dialog-footer-actions">
          <button
            type="button"
            className="dialog-btn-action edit"
            onClick={() => {
              onClose();
              onEdit(aboutSection);
            }}
          >
            <Pencil size={15} />
            <span>Edit Section</span>
          </button>
          <button
            type="button"
            className="dialog-btn-action delete"
            onClick={() => {
              onClose();
              onDelete(aboutSection);
            }}
          >
            <Trash2 size={15} />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
