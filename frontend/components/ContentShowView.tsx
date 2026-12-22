'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  FolderTree,
  Layers,
  Calendar,
  FileText,
  AlignLeft,
  Sparkles,
  MousePointerClick,
  Link as LinkIcon,
  Image as ImageIcon,
  Check,
  Copy,
  Lock,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/lib/alerts';
import type { ContentItem } from '@/lib/types';

interface ContentShowViewProps {
  content: ContentItem;
  onBack: () => void;
  onEdit: (item: ContentItem) => void;
  onDelete: (item: ContentItem) => void;
}

export default function ContentShowView({
  content,
  onBack,
  onEdit,
  onDelete,
}: ContentShowViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  const typeLabels: Record<string, string> = {
    text: 'Single Line Text',
    textarea: 'Multi-line Text',
    rich_text: 'Rich Text (HTML / WYSIWYG)',
    button_text: 'Button Label',
    url: 'Link / URL',
    image: 'Image Asset',
  };

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">Content: {content.label}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to Website Content"
            aria-label="Back to Website Content"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Website Content
            </button>
            <span className="crumb-sep">/</span>
            <strong>{content.label}</strong>
          </div>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="upzet-card" style={{ maxWidth: '840px', margin: '0 auto', width: '100%', padding: '28px' }}>
        {/* Top Badges */}
        <div className="dialog-top-bar" style={{ marginBottom: '16px' }}>
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">WEBSITE CONTENT RECORD</span>
            <span className={`status-pill ${content.status}`}>
              <span className={`status-dot ${content.status}`} />
              <span className="capitalize">{content.status ? content.status.charAt(0).toUpperCase() + content.status.slice(1) : ''}</span>
            </span>
            {content.is_protected && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11px',
                  background: '#fef3c7',
                  color: '#b45309',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontWeight: 600,
                }}
              >
                <Lock size={11} /> Protected Content
              </span>
            )}
          </div>
        </div>

        {/* Profile / Hero info */}
        <div className="user-show-profile" style={{ marginBottom: '24px' }}>
          <div className="show-avatar-large">
            {content.image_url ? (
              <img
                src={content.image_url}
                alt={content.label}
                className="show-avatar-img"
              />
            ) : (
              <span className="show-avatar-initials">
                <FileText size={28} />
              </span>
            )}
          </div>
          <h2 className="show-user-name" style={{ fontSize: '20px' }}>{content.label}</h2>
          <span className="show-user-role">
            {content.content_type_name ? `${content.content_type_name} Page` : 'Website Content'} • {content.section}
          </span>
        </div>

        {/* Details List */}
        <div className="user-show-details-list" style={{ marginBottom: '28px' }}>
          {/* Parent Content Type */}
          <div className="detail-row">
            <div className="detail-label">
              <FolderTree size={15} />
              <span>Parent Page</span>
            </div>
            <div className="detail-value-wrap">
              <strong>{content.content_type_name || '—'}</strong>
              {content.content_type_slug && (
                <code className="detail-code font-mono" style={{ marginLeft: '6px' }}>
                  /{content.content_type_slug}
                </code>
              )}
            </div>
          </div>

          {/* Section Group */}
          <div className="detail-row">
            <div className="detail-label">
              <Layers size={15} />
              <span>Section Group</span>
            </div>
            <div className="detail-value-wrap">
              <span style={{ fontWeight: 600 }}>{content.section}</span>
            </div>
          </div>

          {/* Data Type */}
          <div className="detail-row">
            <div className="detail-label">
              <AlignLeft size={15} />
              <span>Field Data Type</span>
            </div>
            <div className="detail-value-wrap">
              <span
                style={{
                  fontSize: '12px',
                  background: 'var(--border-color)',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  fontWeight: 600,
                }}
              >
                {typeLabels[content.type] || content.type}
              </span>
            </div>
          </div>

          {/* Content Value */}
          <div className="detail-row" style={{ alignItems: 'flex-start' }}>
            <div className="detail-label" style={{ paddingTop: '4px' }}>
              <FileText size={15} />
              <span>Content Value</span>
            </div>
            <div className="detail-value-wrap" style={{ flexDirection: 'column', alignItems: 'flex-start', width: '100%' }}>
              <div
                style={{
                  width: '100%',
                  marginTop: '4px',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-app)',
                  fontSize: '13px',
                  maxHeight: '260px',
                  overflowY: 'auto',
                  lineHeight: '1.6',
                }}
              >
                {content.type === 'rich_text' ? (
                  <div dangerouslySetInnerHTML={{ __html: content.value || '<span class="text-muted">Empty content</span>' }} />
                ) : content.type === 'button_text' ? (
                  <span className="upzet-btn-primary" style={{ display: 'inline-flex', padding: '4px 12px', fontSize: '12px' }}>
                    <MousePointerClick size={13} style={{ marginRight: '6px' }} />
                    {content.value || 'Button Text'}
                  </span>
                ) : content.type === 'url' ? (
                  <a
                    href={content.value || '#'}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <LinkIcon size={14} /> {content.value || 'https://...'}
                  </a>
                ) : (
                  <span>{content.value || <span className="text-muted">No content provided</span>}</span>
                )}
              </div>
              {content.value && content.type !== 'rich_text' && (
                <button
                  type="button"
                  className="copy-icon-btn"
                  onClick={() => copyToClipboard(content.value!, 'Content Value')}
                  title="Copy Content"
                  style={{ marginTop: '4px', alignSelf: 'flex-end' }}
                >
                  {copiedKey === 'Content Value' ? (
                    <Check size={14} className="text-emerald-500" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Attached Image if any */}
          {content.image_url && (
            <div className="detail-row" style={{ alignItems: 'flex-start' }}>
              <div className="detail-label" style={{ paddingTop: '4px' }}>
                <ImageIcon size={15} />
                <span>Attached Image</span>
              </div>
              <div className="detail-value-wrap">
                <a
                  href={content.image_url}
                  target="_blank"
                  rel="noreferrer"
                  title="View full-size image"
                  style={{ display: 'block' }}
                >
                  <img
                    src={content.image_url}
                    alt={content.label}
                    style={{
                      maxHeight: '140px',
                      maxWidth: '280px',
                      borderRadius: '8px',
                      objectFit: 'cover',
                      border: '1px solid var(--border-color)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
                    }}
                  />
                </a>
              </div>
            </div>
          )}

          {/* Sort Order */}
          <div className="detail-row">
            <div className="detail-label">
              <Sparkles size={15} />
              <span>Display Sort Order</span>
            </div>
            <div className="detail-value-wrap">
              <strong>{content.sort_order}</strong>
            </div>
          </div>

          {/* Created At */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Created At</span>
            </div>
            <div className="detail-value-wrap">
              <span>{content.created_at ? formatDate(content.created_at) : '—'}</span>
            </div>
          </div>

          {/* Updated At */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Last Modified</span>
            </div>
            <div className="detail-value-wrap">
              <span>{formatDate(content.updated_at)}</span>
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
              onClick={() => onEdit(content)}
            >
              <Pencil size={15} />
              <span>Edit Content</span>
            </button>
            <button
              type="button"
              className="action-icon-btn danger"
              onClick={() => onDelete(content)}
              title="Delete Content"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
