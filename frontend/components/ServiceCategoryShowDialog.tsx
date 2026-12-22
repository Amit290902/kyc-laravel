'use client';

import { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Pencil,
  Trash2,
  FolderKanban,
  FileText,
  SlidersHorizontal,
  Hash,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { ServiceCategory } from '@/lib/types';

interface ServiceCategoryShowDialogProps {
  category: ServiceCategory;
  onClose: () => void;
  onEdit: (category: ServiceCategory) => void;
  onDelete: (category: ServiceCategory) => void;
}

export default function ServiceCategoryShowDialog({
  category,
  onClose,
  onEdit,
  onDelete,
}: ServiceCategoryShowDialogProps) {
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
            <span className="dialog-eyebrow">SERVICE CATEGORY</span>
            <span className={`status-pill ${category.status}`}>
              <span className={`status-dot ${category.status}`} />
              <span className="capitalize">{category.status ? category.status.charAt(0).toUpperCase() + category.status.slice(1) : ''}</span>
            </span>
          </div>
          <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Profile / Banner Header */}
        <div className="user-show-profile">
          <div className="show-avatar-large">
            {category.image ? (
              <img
                src={`${category.image}?v=${encodeURIComponent(category.updated_at)}`}
                alt={category.name}
                className="show-avatar-img"
              />
            ) : (
              <span className="show-avatar-initials">
                <FolderKanban size={28} />
              </span>
            )}
          </div>
          <h2 className="show-user-name">{category.name}</h2>
          <span className="show-user-role">
            {category.services_count !== undefined
              ? `${category.services_count} active services linked`
              : 'Trading Service Category'}
          </span>
        </div>

        {/* Detail Rows */}
        <div className="user-show-details-list">
          {/* Slug URL */}
          <div className="detail-row">
            <div className="detail-label">
              <FolderKanban size={15} />
              <span>Slug URL</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{category.slug}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(category.slug, 'Slug')}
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

          {/* Status */}
          <div className="detail-row">
            <div className="detail-label">
              {category.status === 'active' ? (
                <CheckCircle2 size={15} className="text-emerald-500" />
              ) : (
                <XCircle size={15} className="text-amber-500" />
              )}
              <span>Status</span>
            </div>
            <div className="detail-value-wrap">
              <span className={`upzet-badge ${category.status}`}>
                <span className={`status-dot ${category.status}`} />
                <span className="capitalize">{category.status ? category.status.charAt(0).toUpperCase() + category.status.slice(1) : ''}</span>
              </span>
            </div>
          </div>

          {/* Sort Order */}
          <div className="detail-row">
            <div className="detail-label">
              <SlidersHorizontal size={15} />
              <span>Sort Order</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{category.sort_order}</span>
            </div>
          </div>

          {/* Description */}
          {category.description && (
            <div className="detail-row">
              <div className="detail-label">
                <FileText size={15} />
                <span>Description</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value">{category.description}</span>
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
              <code className="detail-code font-mono">{encodeSecureId(category.id)}</code>
            </div>
          </div>

          {/* Created At */}
          <div className="detail-row">
            <div className="detail-label">
              <span>Created Date</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{formatDate(category.created_at)}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="dialog-actions-row">
          <button
            type="button"
            className="upzet-btn-primary"
            onClick={() => onEdit(category)}
          >
            <Pencil size={15} />
            <span>Edit Category</span>
          </button>
          <button
            type="button"
            className="upzet-btn-danger"
            onClick={() => onDelete(category)}
          >
            <Trash2 size={15} />
            <span>Delete Category</span>
          </button>
        </div>
      </div>
    </div>
  );
}
