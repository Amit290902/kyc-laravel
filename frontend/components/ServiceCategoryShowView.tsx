'use client';

import { useState } from 'react';
import {
  ArrowLeft,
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
  Calendar,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { ServiceCategory } from '@/lib/types';

interface ServiceCategoryShowViewProps {
  category: ServiceCategory;
  onBack: () => void;
  onEdit: (category: ServiceCategory) => void;
  onDelete: (category: ServiceCategory) => void;
}

export default function ServiceCategoryShowView({
  category,
  onBack,
  onEdit,
  onDelete,
}: ServiceCategoryShowViewProps) {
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
        <h1 className="user-form-title">Category: {category.name}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to Service Categories"
            aria-label="Back to Service Categories"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Service Categories
            </button>
            <span className="crumb-sep">/</span>
            <strong>{category.name}</strong>
          </div>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="upzet-card" style={{ maxWidth: '840px', margin: '0 auto', width: '100%', padding: '28px' }}>
        {/* Top Badges */}
        <div className="dialog-top-bar" style={{ marginBottom: '16px' }}>
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">SERVICE CATEGORY</span>
            <span className={`status-pill ${category.status}`}>
              <span className={`status-dot ${category.status}`} />
              <span className="capitalize">{category.status ? category.status.charAt(0).toUpperCase() + category.status.slice(1) : ''}</span>
            </span>
          </div>
        </div>

        {/* Profile / Banner Header */}
        <div className="user-show-profile" style={{ marginBottom: '24px' }}>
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
          <h2 className="show-user-name" style={{ fontSize: '20px' }}>{category.name}</h2>
          <span className="show-user-role">
            {category.services_count !== undefined
              ? `${category.services_count} active services linked`
              : 'Trading Service Category'}
          </span>
        </div>

        {/* Detail Rows */}
        <div className="user-show-details-list" style={{ marginBottom: '28px' }}>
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
              <strong className="detail-value">{category.sort_order}</strong>
            </div>
          </div>

          {/* Description */}
          {category.description && (
            <div className="detail-row" style={{ alignItems: 'flex-start' }}>
              <div className="detail-label" style={{ marginTop: '2px' }}>
                <FileText size={15} />
                <span>Description</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value" style={{ whiteSpace: 'pre-line', fontSize: '12.5px', lineHeight: 1.6 }}>
                  {category.description}
                </span>
              </div>
            </div>
          )}

          {/* Created At */}
          {category.created_at && (
            <div className="detail-row">
              <div className="detail-label">
                <Calendar size={15} />
                <span>Created At</span>
              </div>
              <div className="detail-value-wrap">
                <span>{formatDate(category.created_at)}</span>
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
              onClick={() => onEdit(category)}
            >
              <Pencil size={15} />
              <span>Edit Category</span>
            </button>
            <button
              type="button"
              className="action-icon-btn danger"
              onClick={() => onDelete(category)}
              title="Delete Category"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
