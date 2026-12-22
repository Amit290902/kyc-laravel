'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Calendar,
  Tag,
  FileText,
  CheckCircle2,
  XCircle,
  Shield,
  Clock,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import { formatDate } from '@/lib/format';
import type { LegalPage } from '@/lib/types';

interface LegalPageShowViewProps {
  legalPage: LegalPage;
  onBack: () => void;
  onEdit: (page: LegalPage) => void;
  onDelete: (page: LegalPage) => void;
}

export default function LegalPageShowView({
  legalPage,
  onBack,
  onEdit,
  onDelete,
}: LegalPageShowViewProps) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    const confirmed = await confirmDelete(
      'Delete Legal Page?',
      `Are you sure you want to permanently delete "${legalPage.title}"?`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await api(`/legal-pages/${legalPage.id}`, { method: 'DELETE' });
      void toast('Legal page deleted successfully.');
      onDelete(legalPage);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isActive = legalPage.status === 'active' || legalPage.status === 'published';

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">Legal Page: {legalPage.title}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to Legal Pages"
            aria-label="Back to Legal Pages"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Legal Pages
            </button>
            <span className="crumb-sep">/</span>
            <strong>{legalPage.title}</strong>
          </div>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="upzet-card" style={{ maxWidth: '880px', margin: '0 auto', width: '100%', padding: '28px' }}>
        {/* Profile / Banner Header (Icon perfectly centered, no top badge bar) */}
        <div
          className="user-show-profile"
          style={{
            marginBottom: '24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            width: '100%',
          }}
        >
          <div
            className="show-avatar-large"
            style={{
              width: '76px',
              height: '76px',
              borderRadius: '50%',
              margin: '0 auto 12px',
              border: '2px solid var(--primary-teal, #10b981)',
              background: '#ecfdf5',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span
              className="show-avatar-initials"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 0,
                color: '#059669',
              }}
            >
              <Shield size={32} />
            </span>
          </div>
          <h2 className="show-user-name" style={{ fontSize: '20px', margin: '0 0 6px 0', textAlign: 'center' }}>
            {legalPage.title}
          </h2>
          <span className="show-user-role" style={{ textAlign: 'center' }}>
            Document Version: {legalPage.version || '1.0'} &bull; Effective: {legalPage.effective_date ? formatDate(legalPage.effective_date) : 'Immediate'}
          </span>
        </div>

        {/* Detail Items List */}
        <div className="user-show-details-list" style={{ marginBottom: '28px' }}>
          {/* Policy Type / Classification */}
          <div className="detail-row">
            <div className="detail-label">
              <Tag size={15} />
              <span>Policy Type</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value font-medium">
                {legalPage.page_type === 'none' ? 'None / Uncategorized' : (legalPage.page_type || 'General Legal Policy')}
              </span>
            </div>
          </div>

          {/* Document Version */}
          <div className="detail-row">
            <div className="detail-label">
              <Shield size={15} />
              <span>Version</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{legalPage.version || '1.0'}</span>
            </div>
          </div>

          {/* Effective Date */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Effective Date</span>
            </div>
            <div className="detail-value-wrap">
              <span>{legalPage.effective_date ? formatDate(legalPage.effective_date) : 'Immediate / Not specified'}</span>
            </div>
          </div>

          {/* Legal Terms / Body Content */}
          <div className="detail-row" style={{ alignItems: 'flex-start' }}>
            <div className="detail-label" style={{ marginTop: '2px' }}>
              <FileText size={15} />
              <span>Policy Terms</span>
            </div>
            <div className="detail-value-wrap" style={{ display: 'block', width: '100%' }}>
              <div
                className="prose show-rendered-html"
                style={{
                  background: 'var(--bg-app)',
                  padding: '18px 20px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '14px',
                  lineHeight: 1.8,
                  maxHeight: '480px',
                  overflowY: 'auto',
                  color: 'var(--text-main)',
                }}
                dangerouslySetInnerHTML={{ __html: legalPage.content }}
              />
            </div>
          </div>

          {/* Status */}
          <div className="detail-row">
            <div className="detail-label">
              {isActive ? (
                <CheckCircle2 size={15} className="text-emerald-500" />
              ) : (
                <XCircle size={15} className="text-amber-500" />
              )}
              <span>Status</span>
            </div>
            <div className="detail-value-wrap">
              <span className={`upzet-badge ${isActive ? 'active' : 'inactive'}`}>
                <span className={`status-dot ${isActive ? 'active' : 'inactive'}`} />
                <span>{isActive ? 'Active / Published' : 'Inactive / Draft'}</span>
              </span>
            </div>
          </div>

          {/* Last Updated */}
          <div className="detail-row">
            <div className="detail-label">
              <Clock size={15} />
              <span>Last Updated</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value font-medium">
                {legalPage.updated_at ? formatDate(legalPage.updated_at) : (legalPage.created_at ? formatDate(legalPage.created_at) : '—')}
              </span>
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
              onClick={() => onEdit(legalPage)}
            >
              <Pencil size={15} />
              <span>Edit Page</span>
            </button>
            <button
              type="button"
              className="action-icon-btn danger"
              onClick={handleDelete}
              title="Delete Legal Page"
              disabled={deleting}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
