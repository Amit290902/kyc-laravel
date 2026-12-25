'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Mail,
  Phone,
  Calendar,
  MessageSquare,
  Clock,
  CheckCircle2,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  Tag,
  FileText,
  User as UserIcon,
  Shield,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import { formatDate } from '@/lib/format';
import type { ContactInquiry, ContactInquiryStatus } from '@/lib/types';

interface ContactInquiryShowViewProps {
  inquiry: ContactInquiry;
  onBack: () => void;
  onUpdated: (inquiry: ContactInquiry) => void;
  onDeleted: (inquiry: ContactInquiry) => void;
}

export default function ContactInquiryShowView({
  inquiry,
  onBack,
  onUpdated,
  onDeleted,
}: ContactInquiryShowViewProps) {
  const [currentInquiry, setCurrentInquiry] = useState<ContactInquiry>(inquiry);
  const [status, setStatus] = useState<ContactInquiryStatus>(inquiry.status);
  const [adminNotes, setAdminNotes] = useState<string>(inquiry.admin_notes ?? '');
  const [saving, setSaving] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  function cleanPhoneForWhatsApp(phone: string | null): string {
    if (!phone) return '';
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.length === 10) return `91${digits}`;
    return digits;
  }

  async function handleUpdateStatus() {
    setSaving(true);
    try {
      const res = await api<{ success: boolean; data: ContactInquiry; message?: string }>(
        `/contact-inquiries/${currentInquiry.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status,
            admin_notes: adminNotes.trim() || null,
          }),
        }
      );

      const updated = res.data;
      setCurrentInquiry(updated);
      onUpdated(updated);
      void toast(res.message || 'Inquiry updated successfully.');
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const ok = await confirmDelete(
      `Delete Inquiry from "${currentInquiry.name}"?`,
      'This will permanently delete this website inquiry record.'
    );
    if (!ok) return;

    try {
      await api(`/contact-inquiries/${currentInquiry.id}`, { method: 'DELETE' });
      void toast('Inquiry deleted successfully.');
      onDeleted(currentInquiry);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  }

  const waNumber = cleanPhoneForWhatsApp(currentInquiry.phone);

  return (
    <div className="upzet-user-form-page">
      {/* 1. TOP HEADER & BREADCRUMB */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">Inquiry: {currentInquiry.name}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to Inquiries"
            aria-label="Back to Inquiries"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Inquiries
            </button>
            <span className="crumb-sep">/</span>
            <strong>{currentInquiry.name}</strong>
          </div>
        </div>
      </div>

      {/* 2. MAIN DETAILS CARD */}
      <div className="upzet-card" style={{ maxWidth: '880px', margin: '0 auto', width: '100%', padding: '28px' }}>
        {/* Top Badges & ID */}
        <div className="dialog-top-bar" style={{ marginBottom: '20px' }}>
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">WEBSITE CONTACT INQUIRY</span>
            <span className={`status-pill ${currentInquiry.status}`}>
              <span className={`status-dot ${currentInquiry.status}`} />
              <span className="capitalize">{currentInquiry.status}</span>
            </span>
            <span
              style={{
                fontSize: '11.5px',
                color: 'var(--text-muted)',
                background: 'var(--border-color)',
                padding: '2px 8px',
                borderRadius: '6px',
                fontFamily: 'monospace',
              }}
            >
              #{currentInquiry.id}
            </span>
          </div>

          <small className="text-muted" style={{ fontSize: '12px' }}>
            Received: {formatDate(currentInquiry.created_at)}
          </small>
        </div>

        {/* Lead Profile Header */}
        <div className="user-show-profile" style={{ marginBottom: '24px' }}>
          <div className="show-avatar-large">
            <span className="show-avatar-initials">
              {currentInquiry.name ? currentInquiry.name.charAt(0).toUpperCase() : <UserIcon size={28} />}
            </span>
          </div>
          <h2 className="show-user-name" style={{ fontSize: '22px' }}>{currentInquiry.name}</h2>
          <span className="show-user-role">
            Website Lead • {currentInquiry.subject || 'General Website Inquiry'}
          </span>
        </div>

        {/* Client Contact Info */}
        <div className="user-show-details-list" style={{ marginBottom: '24px' }}>
          {/* Full Legal Name */}
          <div className="detail-row">
            <div className="detail-label">
              <UserIcon size={15} />
              <span>Full Legal Name</span>
            </div>
            <div className="detail-value-wrap">
              <strong>{currentInquiry.name}</strong>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(currentInquiry.name, 'Full Legal Name')}
                title="Copy Name"
              >
                {copiedKey === 'Full Legal Name' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Email Address */}
          <div className="detail-row">
            <div className="detail-label">
              <Mail size={15} />
              <span>Email Address</span>
            </div>
            <div className="detail-value-wrap">
              <a
                href={`mailto:${currentInquiry.email}`}
                style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 600 }}
              >
                {currentInquiry.email}
              </a>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(currentInquiry.email, 'Email Address')}
                title="Copy Email"
              >
                {copiedKey === 'Email Address' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Mobile Number */}
          <div className="detail-row">
            <div className="detail-label">
              <Phone size={15} />
              <span>Mobile Number</span>
            </div>
            <div className="detail-value-wrap">
              {currentInquiry.phone ? (
                <>
                  <a
                    href={`tel:${currentInquiry.phone}`}
                    style={{ color: 'var(--text-main)', textDecoration: 'none', fontWeight: 600 }}
                  >
                    {currentInquiry.phone}
                  </a>
                  {waNumber && (
                    <a
                      href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hello ${currentInquiry.name}, thank you for contacting Worth Market Research.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        background: '#10b981',
                        color: '#ffffff',
                        padding: '3px 9px',
                        borderRadius: '6px',
                        fontSize: '12px',
                        fontWeight: 600,
                        textDecoration: 'none',
                        marginLeft: '4px',
                      }}
                      title="Chat on WhatsApp"
                    >
                      <span>WhatsApp</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                  <button
                    type="button"
                    className="copy-icon-btn"
                    onClick={() => copyToClipboard(currentInquiry.phone!, 'Mobile Number')}
                    title="Copy Phone"
                  >
                    {copiedKey === 'Mobile Number' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  </button>
                </>
              ) : (
                <span className="text-muted">Not provided</span>
              )}
            </div>
          </div>

          {/* Subject */}
          <div className="detail-row">
            <div className="detail-label">
              <Tag size={15} />
              <span>Topic / Subject</span>
            </div>
            <div className="detail-value-wrap">
              <span>{currentInquiry.subject || 'General Website Inquiry'}</span>
            </div>
          </div>

          {/* Submission Date */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Received At</span>
            </div>
            <div className="detail-value-wrap">
              <span>{formatDate(currentInquiry.created_at)}</span>
            </div>
          </div>
        </div>

        {/* Inquiry Message Box ("How Can We Help You?") */}
        <div style={{ marginBottom: '28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquare size={16} className="text-teal-600" />
              <strong style={{ fontSize: '14px', color: 'var(--text-main)' }}>
                How Can We Help You? (Inquiry Message)
              </strong>
            </div>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => copyToClipboard(currentInquiry.message, 'Inquiry Message')}
              style={{ padding: '4px 10px', fontSize: '12px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              {copiedKey === 'Inquiry Message' ? (
                <>
                  <Check size={13} className="text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Message</span>
                </>
              )}
            </button>
          </div>

          <div
            style={{
              padding: '16px 18px',
              borderRadius: '10px',
              border: '1px solid var(--border-color)',
              background: 'var(--bg-app)',
              fontSize: '13.5px',
              lineHeight: '1.6',
              color: 'var(--text-main)',
              whiteSpace: 'pre-wrap',
            }}
          >
            {currentInquiry.message}
          </div>
        </div>

        {/* Lead Status & Admin Notes Card */}
        <div
          style={{
            padding: '20px',
            borderRadius: '12px',
            border: '1px solid var(--border-color)',
            background: 'var(--bg-card)',
            marginBottom: '28px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
            <Shield size={18} className="text-teal-600" />
            <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>
              Lead Management & Analyst Follow-Up
            </h3>
          </div>

          {/* Status Switcher */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-muted)' }}>
              Inquiry Status
            </label>
            <div className="status-toggle-row">
              {(['new', 'contacted', 'resolved', 'spam'] as const).map(s => (
                <button
                  key={s}
                  type="button"
                  className={`status-pill-btn ${status === s ? `active ${s === 'resolved' ? 'active' : s === 'contacted' ? 'pending' : s === 'spam' ? 'rejected' : 'verified'}` : ''}`}
                  onClick={() => setStatus(s)}
                  disabled={saving}
                  style={{ textTransform: 'capitalize' }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Admin Notes */}
          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="admin_notes" style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-muted)' }}>
              Internal Follow-Up Notes
            </label>
            <textarea
              id="admin_notes"
              rows={3}
              value={adminNotes}
              onChange={e => setAdminNotes(e.target.value)}
              placeholder="Record notes on client interaction, interested service package, assigned research analyst, or next call schedule..."
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid var(--border-color)',
                background: 'var(--bg-app)',
                fontSize: '13px',
                color: 'var(--text-main)',
                fontFamily: 'inherit',
                resize: 'vertical',
              }}
            />
          </div>

          {/* Save Status Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => void handleUpdateStatus()}
              disabled={saving}
            >
              <span>{saving ? 'Updating…' : 'Save Status & Notes'}</span>
            </button>
          </div>
        </div>

        {/* 3. FOOTER ACTIONS */}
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
            Back to Inquiries
          </button>
          <button
            type="button"
            className="action-icon-btn danger"
            onClick={() => void handleDelete()}
            title="Delete Inquiry"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
