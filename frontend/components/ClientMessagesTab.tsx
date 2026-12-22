'use client';

import React, { useMemo, useState } from 'react';
import {
  XCircle,
  Lock,
  FileCheck2,
  ArrowUpRight,
  TrendingUp,
  ChevronDown,
  Filter,
  Search,
  X,
  Mail,
  Clock,
  AlertTriangle,
  AlertCircle,
  PhoneCall,
} from 'lucide-react';
import ClientPendingReviewCard from './ClientPendingReviewCard';
import { clientApi } from '@/lib/clientApi';
import type {
  ClientMessageCard,
  ClientMessageItem,
  ClientTab,
  ClientExpiredAlert,
  ClientServiceAccess,
} from '@/lib/types';

interface ClientMessagesTabProps {
  isKycApproved: boolean;
  isKycPending: boolean;
  isKycRejected: boolean;
  messageCards: ClientMessageCard[];
  messagesList: ClientMessageItem[];
  setMessagesList: React.Dispatch<React.SetStateAction<ClientMessageItem[]>>;
  navigateTab: (tab: ClientTab) => void;
  isExpired?: boolean;
  expiredAlert?: ClientExpiredAlert | null;
  serviceAccess?: ClientServiceAccess | null;
}

export function formatCardDate(rawDate?: string | null): string {
  if (!rawDate) return '—';
  const trimmed = String(rawDate).trim();
  if (trimmed.includes('•') || /^[A-Za-z]{3}\s+\d{1,2}/.test(trimmed)) {
    return trimmed;
  }
  try {
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      const day = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      return `${day} • ${time}`;
    }
  } catch {}
  return trimmed;
}

export default function ClientMessagesTab({
  isKycApproved,
  isKycPending,
  isKycRejected,
  messageCards,
  messagesList,
  setMessagesList,
  navigateTab,
  isExpired = false,
  expiredAlert = null,
  serviceAccess = null,
}: ClientMessagesTabProps) {
  const [messageSearchQuery, setMessageSearchQuery] = useState('');
  const [selectedMessage, setSelectedMessage] = useState<ClientMessageItem | null>(null);
  const [entriesPerPage, setEntriesPerPage] = useState<number>(50);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [filterOpen, setFilterOpen] = useState<boolean>(false);
  const [messageStatusFilter, setMessageStatusFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [messageDateSort, setMessageDateSort] = useState<'newest' | 'oldest'>('newest');

  const filteredMessages = useMemo(() => {
    let result = [...messagesList];

    if (messageSearchQuery.trim()) {
      const q = messageSearchQuery.toLowerCase().trim();
      result = result.filter(msg =>
        msg.subject.toLowerCase().includes(q) ||
        msg.preview.toLowerCase().includes(q) ||
        msg.sender.toLowerCase().includes(q)
      );
    }

    if (messageStatusFilter === 'unread') {
      result = result.filter(msg => msg.is_unread);
    } else if (messageStatusFilter === 'read') {
      result = result.filter(msg => !msg.is_unread);
    }

    if (messageDateSort === 'oldest') {
      result.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    } else {
      result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }

    return result;
  }, [messagesList, messageSearchQuery, messageStatusFilter, messageDateSort]);

  const totalEntries = filteredMessages.length;
  const totalPages = Math.max(1, Math.ceil(totalEntries / entriesPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginatedMessages = useMemo(() => {
    const start = (safeCurrentPage - 1) * entriesPerPage;
    return filteredMessages.slice(start, start + entriesPerPage);
  }, [filteredMessages, safeCurrentPage, entriesPerPage]);

  const handleEntriesPerPageChange = (val: number) => {
    setEntriesPerPage(val);
    setCurrentPage(1);
  };

  if (isKycPending) {
    return <ClientPendingReviewCard />;
  }

  if (!isKycApproved) {
    return (
      <div className="upzet-users-view">
        <div
          className="upzet-card"
          style={{
            maxWidth: '820px',
            margin: '30px auto',
            padding: '48px 36px',
            textAlign: 'center',
            border: isKycRejected ? '1px solid #fecaca' : '1px solid #fde68a',
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: isKycRejected ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)',
              color: isKycRejected ? '#dc2626' : '#d97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 22px',
            }}
          >
            {isKycRejected ? <XCircle size={38} /> : <Lock size={38} />}
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
            {isKycRejected ? 'Messages Locked — Action Required' : 'Your Document Verification is Under Review'}
          </h2>

          <p
            style={{
              fontSize: '14px',
              color: 'var(--text-muted)',
              lineHeight: 1.65,
              maxWidth: '580px',
              margin: '0 auto 28px',
            }}
          >
            {isKycRejected
              ? 'Advisory recommendations and communication feeds are locked because your KYC was rejected. Please resubmit your verification documents to unlock.'
              : 'Advisory bulletins, market recommendations, and direct communication feeds are locked while your identity documents are undergoing compliance review.'}
          </p>

          <button
            type="button"
            className="upzet-btn-primary"
            onClick={() => navigateTab('kyc')}
            style={{ padding: '12px 28px', fontSize: '14px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
          >
            <FileCheck2 size={16} />
            <span>{isKycRejected ? 'Fix & Resubmit KYC' : 'View KYC Status'}</span>
          </button>
        </div>
      </div>
    );
  }

  // TASK 4: If all client services have expired, hide message section & show centered Service Expired card
  if (isExpired) {
    return (
      <div className="upzet-users-view">
        <div
          className="upzet-card"
          style={{
            maxWidth: '820px',
            margin: '30px auto',
            padding: '48px 36px',
            textAlign: 'center',
            border: '1px solid #fecaca',
            background: 'var(--bg-card, #ffffff)',
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: 'rgba(239, 68, 68, 0.12)',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 22px',
            }}
          >
            <Clock size={38} />
          </div>

          <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
            Service Subscription Expired
          </h2>

          <p
            style={{
              fontSize: '14px',
              color: 'var(--text-muted)',
              lineHeight: 1.65,
              maxWidth: '580px',
              margin: '0 auto 24px',
            }}
          >
            {expiredAlert?.message || 'Your advisory services have expired. Real-time recommendation feeds are paused. Please contact our research advisory desk to renew your subscription and reactivate access.'}
          </p>

          {expiredAlert?.services && expiredAlert.services.length > 0 && (
            <div style={{ maxWidth: '520px', margin: '0 auto 26px', textAlign: 'left', background: 'var(--bg-app)', padding: '14px 18px', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '8px' }}>
                Expired Services:
              </span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {expiredAlert.services.map((svc: any, idx: number) => (
                  <div key={svc.id ?? idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>{svc.name}</span>
                    <span style={{ fontSize: '12px', color: '#dc2626', fontWeight: 600 }}>{svc.expiryDate ? `Expired on ${svc.expiryDate}` : 'Expired'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => navigateTab('dashboard')}
              style={{ padding: '12px 28px', fontSize: '14px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <ArrowUpRight size={16} />
              <span>Contact Advisory Desk to Renew</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="upzet-users-view">
      {/* TASK 2 Case 2: Clean, subtle warning banner when partial service expiry exists */}
      {expiredAlert && !isExpired && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#991b1b',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '14px',
            boxShadow: '0 1px 3px rgba(239, 68, 68, 0.05)',
          }}
        >
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              color: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              marginTop: '2px',
            }}
          >
            <AlertCircle size={20} />
          </div>
          <div style={{ flex: 1 }}>
            <strong style={{ fontSize: '14px', color: '#991b1b', display: 'block', marginBottom: '4px' }}>
              Service Expiry Notice
            </strong>
            <p style={{ margin: 0, fontSize: '13px', color: '#7f1d1d', lineHeight: 1.5 }}>
              {expiredAlert.message}
            </p>
            {expiredAlert.services && expiredAlert.services.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
                {expiredAlert.services.map((svc: any, idx: number) => (
                  <span
                    key={svc.id ?? idx}
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '6px',
                      background: '#ffffff',
                      color: '#b91c1c',
                      border: '1px solid #fca5a5',
                    }}
                  >
                    {svc.name} {svc.expiryDate ? `(Expired ${svc.expiryDate})` : ''}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 1 ROW WITH 4 METRIC CARDS */}
      <div className="upzet-metrics-row">
        {/* Card 1: Total Bulletins */}
        <div className="upzet-metric-card">
          <div className="metric-gauge-wrapper">
            <svg className="radial-progress" viewBox="0 0 36 36">
              <path
                className="circle-bg"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="circle-fill teal"
                strokeDasharray="100, 100"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <text x="18" y="20.35" className="gauge-text">
                {messageCards[0]?.value ?? messagesList.length ?? 4}
              </text>
            </svg>
          </div>
          <div className="metric-info">
            <span className="metric-label">{messageCards[0]?.title ?? 'All Messages'}</span>
            <strong className="metric-value">{messageCards[0]?.value ?? messagesList.length ?? 4} Broadcasts</strong>
            <div className="metric-delta positive">
              <ArrowUpRight size={13} />
              <span>{messageCards[0]?.subtitle ?? 'Real-time Feeds'}</span>
            </div>
          </div>
        </div>

        {/* Card 2: Research Advisory Signals */}
        <div className="upzet-metric-card">
          <div className="metric-gauge-wrapper">
            <svg className="radial-progress" viewBox="0 0 36 36">
              <path
                className="circle-bg"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="circle-fill teal"
                strokeDasharray="60, 100"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <text x="18" y="20.35" className="gauge-text">
                {messageCards[1]?.value ?? 2}
              </text>
            </svg>
          </div>
          <div className="metric-info">
            <span className="metric-label">{messageCards[1]?.title ?? 'Research Advisory'}</span>
            <strong className="metric-value">{messageCards[1]?.value ?? 2} Signals</strong>
            <div className="metric-delta positive">
              <ArrowUpRight size={13} />
              <span>{messageCards[1]?.subtitle ?? 'Live Target Levels'}</span>
            </div>
          </div>
        </div>

        {/* Card 3: Compliance & KYC Alerts */}
        <div className="upzet-metric-card">
          <div className="metric-icon-circle blue">
            <FileCheck2 size={24} />
          </div>
          <div className="metric-info">
            <span className="metric-label">{messageCards[2]?.title ?? 'KYC & Regulatory'}</span>
            <strong className="metric-value">{messageCards[2]?.value ?? 1} Notices</strong>
            <div className="metric-delta positive">
              <ArrowUpRight size={13} />
              <span>{messageCards[2]?.subtitle ?? 'SEBI Mandates'}</span>
            </div>
          </div>
        </div>

        {/* Card 4: Market Bulletins */}
        <div className="upzet-metric-card">
          <div className="metric-icon-circle green">
            <TrendingUp size={24} />
          </div>
          <div className="metric-info">
            <span className="metric-label">{messageCards[3]?.title ?? 'Market Bulletins'}</span>
            <strong className="metric-value">{messageCards[3]?.value ?? 1} Updates</strong>
            <div className="metric-delta positive">
              <ArrowUpRight size={13} />
              <span>{messageCards[3]?.subtitle ?? 'Desk Updates'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Messages Table Card */}
      <div className="upzet-card client-messages-panel-card" style={{ padding: '24px' }}>
        {/* Top Control Bar */}
        <div className="client-messages-toolbar">
          <div className="client-messages-entries">
            <label>
              <span>Show</span>
              <div className="select-wrapper">
                <select
                  value={entriesPerPage}
                  onChange={e => handleEntriesPerPageChange(Number(e.target.value))}
                >
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
                <ChevronDown size={14} className="select-arrow" />
              </div>
              <span>entries</span>
            </label>
          </div>

          <div className="client-messages-actions">
            <button
              type="button"
              className={`btn-messages-filter ${filterOpen ? 'active' : ''}`}
              onClick={() => setFilterOpen(o => !o)}
              title="Filter Messages"
            >
              <Filter size={15} />
              <span>Filter</span>
              {(messageStatusFilter !== 'all' || messageSearchQuery.trim() !== '' || messageDateSort !== 'newest') && (
                <span className="client-filter-dot" />
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Filter Panel */}
        {filterOpen && (
          <div className="client-messages-filter-drawer">
            <div className="filter-drawer-grid">
              <div className="filter-group search-group">
                <label>Search Messages</label>
                <div className="filter-input-wrap">
                  <Search size={14} />
                  <input
                    type="text"
                    placeholder="Search by subject, message content..."
                    value={messageSearchQuery}
                    onChange={e => {
                      setMessageSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                  />
                  {messageSearchQuery && (
                    <button
                      type="button"
                      className="clear-search-btn"
                      onClick={() => {
                        setMessageSearchQuery('');
                        setCurrentPage(1);
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>

              <div className="filter-group">
                <label>Status</label>
                <div className="filter-pills">
                  <button
                    type="button"
                    className={`filter-pill ${messageStatusFilter === 'all' ? 'active' : ''}`}
                    onClick={() => {
                      setMessageStatusFilter('all');
                      setCurrentPage(1);
                    }}
                  >
                    All ({messagesList.length})
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${messageStatusFilter === 'unread' ? 'active' : ''}`}
                    onClick={() => {
                      setMessageStatusFilter('unread');
                      setCurrentPage(1);
                    }}
                  >
                    Unread
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${messageStatusFilter === 'read' ? 'active' : ''}`}
                    onClick={() => {
                      setMessageStatusFilter('read');
                      setCurrentPage(1);
                    }}
                  >
                    Read
                  </button>
                </div>
              </div>

              <div className="filter-group">
                <label>Order By Date</label>
                <div className="filter-pills">
                  <button
                    type="button"
                    className={`filter-pill ${messageDateSort === 'newest' ? 'active' : ''}`}
                    onClick={() => {
                      setMessageDateSort('newest');
                      setCurrentPage(1);
                    }}
                  >
                    Newest First
                  </button>
                  <button
                    type="button"
                    className={`filter-pill ${messageDateSort === 'oldest' ? 'active' : ''}`}
                    onClick={() => {
                      setMessageDateSort('oldest');
                      setCurrentPage(1);
                    }}
                  >
                    Oldest First
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Grid: Exactly 3 messages per row on desktop */}
        <div className="client-message-grid-exact">
          {paginatedMessages.map(msg => (
            <article
              key={msg.id}
              className={`client-message-card-item ${msg.is_unread ? 'is-unread' : ''}`}
              onClick={() => {
                setSelectedMessage(msg);
                if (msg.is_unread) {
                  void clientApi(`/messages/${msg.id}/read`, { method: 'POST' });
                  setMessagesList(current =>
                    current.map(item =>
                      item.id === msg.id ? { ...item, is_unread: false } : item
                    )
                  );
                }
              }}
            >
              <div className="card-message-body">
                <p className="card-preview" style={{ fontSize: '13.5px', color: 'var(--text-main, #0f172a)', fontWeight: 500, margin: 0, lineHeight: 1.55 }}>
                  {msg.message || msg.preview}
                </p>
              </div>

              <div className="card-bottom-info">
                <span className="card-date-time">{formatCardDate(msg.date)}</span>
              </div>
            </article>
          ))}
        </div>

        {paginatedMessages.length === 0 && (
          <div className="client-message-empty">
            <Mail size={32} />
            <strong>No messages found</strong>
            <span>No messages match your selected filters.</span>
          </div>
        )}

        {/* Bottom Pagination Bar */}
        {totalEntries > 0 && (
          <div className="client-messages-pagination">
            <div className="pagination-buttons">
              <button
                type="button"
                className="pagination-nav-btn"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="pagination-nav-btn"
                disabled={safeCurrentPage >= totalPages}
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>

            <div className="pagination-page-indicator">
              <div className="page-input-box">
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  value={safeCurrentPage}
                  onChange={e => {
                    const val = Number(e.target.value);
                    if (val >= 1 && val <= totalPages) {
                      setCurrentPage(val);
                    }
                  }}
                />
              </div>
              <span className="page-total">/ {totalPages}</span>
            </div>
          </div>
        )}
      </div>

      {/* Message Details Modal */}
      {selectedMessage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setSelectedMessage(null)}
        >
          <div
            className="upzet-card"
            style={{ maxWidth: '600px', width: '100%', padding: '24px' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '17px', fontWeight: 700, margin: '8px 0 4px', color: 'var(--text-main)' }}>Advisory Message</h2>
                <small style={{ color: 'var(--text-muted)' }}>
                  From {selectedMessage.sender} • {selectedMessage.date}
                </small>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                style={{ color: 'var(--text-muted)', padding: '4px' }}
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                padding: '16px',
                background: 'var(--bg-app)',
                borderRadius: '8px',
                fontSize: '13.5px',
                lineHeight: 1.6,
                whiteSpace: 'pre-wrap',
                border: '1px solid var(--border-color)',
              }}
            >
              {selectedMessage.preview}
            </div>

            <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={() => setSelectedMessage(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
