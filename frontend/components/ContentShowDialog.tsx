'use client';

import { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Pencil,
  Trash2,
  FolderTree,
  FileText,
  Hash,
  Globe,
  Layers,
  Lock,
  Calendar,
  Image as ImageIcon,
  Link as LinkIcon,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/lib/alerts';
import type { ContentItem } from '@/lib/types';

interface ContentShowDialogProps {
  content: ContentItem;
  onClose: () => void;
  onEdit: (item: ContentItem) => void;
  onDelete: (item: ContentItem) => void;
}

export default function ContentShowDialog({
  content,
  onClose,
  onEdit,
  onDelete,
}: ContentShowDialogProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="user-dialog-overlay" onClick={onClose}>
      <div className="user-show-card" onClick={e => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        {/* Top Header */}
        <div className="dialog-top-bar">
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">CONTENT ITEM</span>
            <span className={`status-pill ${content.status}`}>
              <span className={`status-dot ${content.status}`} />
              <span className="capitalize">{content.status ? content.status.charAt(0).toUpperCase() + content.status.slice(1) : ''}</span>
            </span>
            {content.is_protected && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  fontSize: '11px',
                  background: '#fef3c7',
                  color: '#b45309',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontWeight: 600,
                }}
              >
                <Lock size={11} /> Protected
              </span>
            )}
          </div>
          <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Header Profile */}
        <div className="user-show-profile">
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
          <h2 className="show-user-name">{content.label}</h2>
          <span className="show-user-role">
            {content.content_type_name ? `${content.content_type_name} Page` : 'Website Content'} • {content.section}
          </span>
        </div>

        {/* Details List */}
        <div className="user-show-details-list">
          {/* Key Code */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Section Key</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{content.key}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(content.key, 'Key')}
                title="Copy Key"
              >
                {copiedKey === 'Key' ? (
                  <Check size={14} className="text-emerald-500" />
                ) : (
                  <Copy size={14} />
                )}
              </button>
            </div>
          </div>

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

          {/* Section */}
          <div className="detail-row">
            <div className="detail-label">
              <Layers size={15} />
              <span>Section Group</span>
            </div>
            <div className="detail-value-wrap">
              <span>{content.section}</span>
            </div>
          </div>

          {/* Field Type */}
          <div className="detail-row">
            <div className="detail-label">
              <FileText size={15} />
              <span>Data Type</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-code uppercase">{content.type}</span>
            </div>
          </div>

          {/* Sort Order */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Sort Order</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-code">#{content.sort_order}</span>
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

        {/* Content Value Box */}
        <div style={{ marginTop: '16px', padding: '0 24px' }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '6px' }}>
            CONTENT VALUE
          </label>
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '8px',
              background: 'var(--bg-app)',
              border: '1px solid var(--border-color)',
              fontSize: '13px',
              maxHeight: '180px',
              overflowY: 'auto',
              wordBreak: 'break-word',
              lineHeight: '1.6',
            }}
          >
            {content.type === 'rich_text' ? (
              <div dangerouslySetInnerHTML={{ __html: content.value || '<span class="text-muted">Empty content</span>' }} />
            ) : content.type === 'url' ? (
              <a href={content.value || '#'} target="_blank" rel="noreferrer" style={{ color: '#0284c7', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <LinkIcon size={14} /> {content.value || '—'}
              </a>
            ) : content.type === 'image' && content.image_url ? (
              <div>
                <img
                  src={content.image_url}
                  alt={content.label}
                  style={{ maxWidth: '100%', maxHeight: '140px', borderRadius: '6px', objectFit: 'contain' }}
                />
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  {content.value || content.image_path}
                </div>
              </div>
            ) : (
              <span>{content.value || <span className="text-muted">Empty content</span>}</span>
            )}
          </div>
        </div>

        {/* Dialog Actions */}
        <div className="dialog-action-row" style={{ padding: '16px 24px' }}>
          <button type="button" className="upzet-btn-secondary" onClick={onClose}>
            Close
          </button>
          <div style={{ display: 'flex', gap: '8px' }}>
            {!content.is_protected && (
              <button
                type="button"
                className="upzet-btn-danger"
                onClick={() => {
                  onClose();
                  onDelete(content);
                }}
              >
                <Trash2 size={15} />
                <span>Delete</span>
              </button>
            )}
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => {
                onClose();
                onEdit(content);
              }}
            >
              <Pencil size={15} />
              <span>Edit Content</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
