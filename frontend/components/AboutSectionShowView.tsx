'use client';

import { useState } from 'react';
import {
  ArrowLeft,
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

interface AboutSectionShowViewProps {
  aboutSection: AboutSection;
  onBack: () => void;
  onEdit: (section: AboutSection) => void;
  onDelete: (section: AboutSection) => void;
}

export default function AboutSectionShowView({
  aboutSection,
  onBack,
  onEdit,
  onDelete,
}: AboutSectionShowViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">About Section: {aboutSection.title}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to About Sections"
            aria-label="Back to About Sections"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              About Sections
            </button>
            <span className="crumb-sep">/</span>
            <strong>{aboutSection.title}</strong>
          </div>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="upzet-card" style={{ maxWidth: '840px', margin: '0 auto', width: '100%', padding: '28px' }}>
        {/* Top Badges */}
        <div className="dialog-top-bar" style={{ marginBottom: '16px' }}>
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">ABOUT SECTION DETAILS</span>
            <span className={`status-pill ${aboutSection.status}`}>
              <span className={`status-dot ${aboutSection.status}`} />
              <span className="capitalize">{aboutSection.status ? aboutSection.status.charAt(0).toUpperCase() + aboutSection.status.slice(1) : ''}</span>
            </span>
          </div>
        </div>

        {/* Section Header */}
        <div className="user-show-profile" style={{ marginBottom: '24px' }}>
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
          <h2 className="show-user-name" style={{ fontSize: '20px' }}>{aboutSection.title}</h2>
          <span className="show-user-role">
            Type: {aboutSection.section_type || 'General'}
          </span>
        </div>

        {/* Detail Items Grid */}
        <div className="user-show-details-list" style={{ marginBottom: '28px' }}>
          {/* Slug */}
          <div className="detail-row">
            <div className="detail-label">
              <Tag size={15} />
              <span>Slug</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">/{aboutSection.slug}</code>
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
        <div
          className="dialog-actions-row"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '18px',
          }}
        >
          <button type="button" className="upzet-btn-secondary" onClick={onBack}>
            Back to List
          </button>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => onEdit(aboutSection)}
            >
              <Pencil size={15} />
              <span>Edit Section</span>
            </button>
            <button
              type="button"
              className="action-icon-btn danger"
              onClick={() => onDelete(aboutSection)}
              title="Delete Section"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
