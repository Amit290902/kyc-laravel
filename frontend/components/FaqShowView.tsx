'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Calendar,
  HelpCircle,
  ListOrdered,
  Clock,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import { formatDate } from '@/lib/format';
import type { Faq } from '@/lib/types';

interface FaqShowViewProps {
  faq: Faq;
  onBack: () => void;
  onEdit: (faq: Faq) => void;
  onDelete: (faq: Faq) => void;
}

export default function FaqShowView({
  faq,
  onBack,
  onEdit,
  onDelete,
}: FaqShowViewProps) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    const confirmed = await confirmDelete(
      'Delete FAQ?',
      `Are you sure you want to permanently delete this FAQ: "${faq.question}"?`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await api(`/faqs/${faq.id}`, { method: 'DELETE' });
      void toast('FAQ deleted successfully.');
      onDelete(faq);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isActive = faq.status === 'active';

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">FAQ Details</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to FAQs"
            aria-label="Back to FAQs"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              FAQs
            </button>
            <span className="crumb-sep">/</span>
            <strong>#{faq.order} Priority</strong>
          </div>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="upzet-card" style={{ maxWidth: '880px', margin: '0 auto', width: '100%', padding: '28px' }}>
        {/* Profile / Banner Header */}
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
            className="user-avatar-lg"
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: '#eff6ff',
              color: '#2563eb',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '14px',
            }}
          >
            <HelpCircle size={32} />
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 10px 0', lineHeight: 1.4 }}>
            {faq.question}
          </h2>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}>
            <span className="badge-pill-soft blue font-mono" style={{ fontWeight: 700 }}>
              Display Priority: #{faq.order}
            </span>
            <span className={`status-pill ${isActive ? 'active' : 'inactive'}`}>
              <span className={`status-dot ${isActive ? 'active' : 'inactive'}`} />
              <span className="capitalize">{isActive ? 'Active' : 'Inactive'}</span>
            </span>
          </div>
        </div>

        <hr style={{ border: 0, borderTop: '1px solid var(--border-color)', margin: '20px 0' }} />

        {/* Info Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div style={{ padding: '12px', borderRadius: '8px', background: 'var(--bg-card-secondary, #f8fafc)', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '12px', marginBottom: '4px' }}>
              <ListOrdered size={14} />
              <span>Display Order</span>
            </div>
            <strong style={{ fontSize: '15px' }}>#{faq.order} (Ascending)</strong>
          </div>

          <div style={{ padding: '12px', borderRadius: '8px', background: 'var(--bg-card-secondary, #f8fafc)', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '12px', marginBottom: '4px' }}>
              <Calendar size={14} />
              <span>Created At</span>
            </div>
            <strong style={{ fontSize: '15px' }}>{faq.created_at ? formatDate(faq.created_at) : '—'}</strong>
          </div>

          <div style={{ padding: '12px', borderRadius: '8px', background: 'var(--bg-card-secondary, #f8fafc)', border: '1px solid var(--border-color)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '12px', marginBottom: '4px' }}>
              <Clock size={14} />
              <span>Last Updated</span>
            </div>
            <strong style={{ fontSize: '15px' }}>{faq.updated_at ? formatDate(faq.updated_at) : '—'}</strong>
          </div>
        </div>

        {/* Answer Content */}
        <div style={{ marginBottom: '28px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '8px', color: 'var(--text-main)' }}>
            Full Answer
          </h3>
          <div
            style={{
              padding: '16px',
              borderRadius: '8px',
              background: 'var(--bg-card-secondary, #f8fafc)',
              border: '1px solid var(--border-color)',
              lineHeight: 1.7,
              fontSize: '14px',
              color: 'var(--text-main)',
              whiteSpace: 'pre-wrap',
            }}
          >
            {faq.answer}
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={onBack}
          >
            Back to Directory
          </button>
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={() => onEdit(faq)}
          >
            <Pencil size={15} />
            <span>Edit FAQ</span>
          </button>
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={() => void handleDelete()}
            disabled={deleting}
            style={{ color: '#ef4444' }}
          >
            <Trash2 size={15} />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
