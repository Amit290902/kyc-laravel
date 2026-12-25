'use client';

import { useCallback, useEffect, useState, useMemo } from 'react';
import {
  Mail,
  Search,
  RefreshCw,
  Clock,
  User,
  Paperclip,
  Eye,
  X,
  FileSpreadsheet,
  FileText,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Download,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import { initials, formatDateTime } from '@/lib/format';

type ClientRecipient = {
  id: number;
  uuid?: string;
  name: string;
  email: string;
  phone?: string | null;
  status?: string;
};

type ClientMessage = {
  id: number;
  group_id: string;
  recipient_user_id?: number;
  recipient?: ClientRecipient | null;
  subject: string;
  message: string;
  attachment?: string | null;
  status?: string;
  sent_at: string;
  read_at?: string | null;
};

type Paginated<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from: number | null;
  to: number | null;
};

function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatReportDate(val?: string | null): string {
  if (!val) return '—';
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    }
  } catch {}
  return String(val);
}

export default function AdminMessagesView() {
  const [messages, setMessages] = useState<Paginated<ClientMessage> | null>(null);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(18); // Multiple of 3 for 3-cards grid
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'read' | 'unread'>('all');
  const [selectedMessage, setSelectedMessage] = useState<ClientMessage | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('ungrouped', '1');
      params.set('page', String(page));
      params.set('per_page', String(perPage));
      if (debouncedSearch) params.set('search', debouncedSearch);
      if (statusFilter !== 'all') params.set('status', statusFilter);

      const res = await api<Paginated<ClientMessage>>(`/messages?${params.toString()}`);
      if (res) {
        setMessages(res);
      }
    } catch (err) {
      void toast(errorMessage(err) || 'Failed to load messages.', 'error');
    } finally {
      setLoading(false);
    }
  }, [page, perPage, debouncedSearch, statusFilter]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const totalEntries = messages?.total ?? 0;
  const totalPages = messages?.last_page ?? 1;
  const items = useMemo(() => messages?.data ?? [], [messages]);

  // Export to XLS
  const handleExportXls = () => {
    if (items.length === 0) {
      void toast('No messages available to export.', 'error');
      return;
    }
    const headers = ['Message ID', 'Client Name', 'Client Email', 'Client Phone', 'Subject', 'Message Content', 'Has Attachment', 'Read Status', 'Read At', 'Sent At'];
    const rowsHtml = items.map(item => {
      const clientName = item.recipient?.name || `Client #${item.recipient_user_id || item.id}`;
      const clientEmail = item.recipient?.email || '—';
      const clientPhone = item.recipient?.phone || '—';
      const isRead = Boolean(item.read_at);
      const readStatus = isRead ? 'Read' : 'Unread';
      const readAt = item.read_at ? formatReportDate(item.read_at) : '—';
      const hasAttachment = item.attachment ? 'Yes' : 'No';
      return `
        <tr>
          <td>${item.id}</td>
          <td>${escapeHtml(clientName)}</td>
          <td>${escapeHtml(clientEmail)}</td>
          <td>${escapeHtml(clientPhone)}</td>
          <td>${escapeHtml(item.subject)}</td>
          <td>${escapeHtml(item.message)}</td>
          <td style="text-align: center;">${hasAttachment}</td>
          <td style="text-align: center; color: ${isRead ? '#16a34a' : '#d97706'}; font-weight: 600;">${readStatus}</td>
          <td>${readAt}</td>
          <td>${escapeHtml(formatReportDate(item.sent_at))}</td>
        </tr>
      `;
    }).join('');

    const tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8">
        <style>
          table { border-collapse: collapse; width: 100%; font-family: Arial, sans-serif; }
          th { background-color: #0b132b; color: #ffffff; font-weight: bold; padding: 8px 12px; border: 1px solid #cbd5e1; }
          td { padding: 6px 10px; border: 1px solid #e2e8f0; font-size: 12px; vertical-align: top; }
        </style>
      </head>
      <body>
        <table>
          <thead>
            <tr>${headers.map(h => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `client_messages_${Date.now()}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    void toast('Client messages exported to Excel successfully.', 'success');
  };

  // Export to PDF
  const handleExportPdf = () => {
    if (items.length === 0) {
      void toast('No messages available to export.', 'error');
      return;
    }
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const companyTitle = 'Worth Market Research';
    const rows = items.map(item => {
      const clientName = item.recipient?.name || `Client #${item.recipient_user_id || item.id}`;
      const clientEmail = item.recipient?.email || '';
      const isRead = Boolean(item.read_at);
      const readStatus = isRead ? 'Read' : 'Unread';
      const readAt = item.read_at ? formatReportDate(item.read_at) : '—';
      return `
        <tr>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #0f172a;">
            <div>${escapeHtml(clientName)}</div>
            ${clientEmail ? `<div style="font-size: 11px; color: #64748b; font-weight: normal;">${escapeHtml(clientEmail)}</div>` : ''}
          </td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 12px; color: #475569;">${escapeHtml(item.subject)}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 12px; color: #475569; max-width: 300px; word-break: break-word;">${escapeHtml(item.message)}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center;">
            <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-weight: 700; font-size: 11px; background: ${isRead ? '#dcfce7; color: #166534;' : '#fef3c7; color: #92400e;'}">${readStatus}</span>
          </td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 12px; white-space: nowrap; color: #475569;">${escapeHtml(readAt)}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 12px; white-space: nowrap; color: #475569;">${escapeHtml(formatReportDate(item.sent_at))}</td>
        </tr>
      `;
    }).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeHtml(companyTitle)} — Client Messages Report</title>
          <style>
            * { box-sizing: border-box; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; color: #1e293b; background: #ffffff; }
            .report-header { border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 20px; }
            .report-title { font-size: 20px; font-weight: 800; color: #0f172a; margin: 0 0 6px 0; }
            .report-meta { font-size: 12px; color: #64748b; display: flex; gap: 16px; align-items: center; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; }
            th { text-align: left; padding: 10px 12px; background: #f8fafc; font-weight: 700; color: #475569; border-bottom: 1px solid #cbd5e1; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
            @media print { body { padding: 12px; } }
          </style>
        </head>
        <body>
          <div class="report-header">
            <h1 class="report-title">${escapeHtml(companyTitle)} — Client Messages Report</h1>
            <div class="report-meta">
              <span><strong>Generated:</strong> ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              <span>•</span>
              <span><strong>Total Messages:</strong> ${items.length}</span>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Subject</th>
                <th>Message Content</th>
                <th style="text-align: center;">Read Status</th>
                <th>Read At</th>
                <th>Sent At</th>
              </tr>
            </thead>
            <tbody>
              ${rows}
            </tbody>
          </table>
          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="admin-messages-page" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header Card */}
      <div className="upzet-card" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '44px',
                height: '44px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, rgba(13, 148, 136, 0.15) 0%, rgba(13, 148, 136, 0.05) 100%)',
                color: 'var(--primary-teal, #0d9488)',
                display: 'grid',
                placeItems: 'center',
                border: '1px solid rgba(13, 148, 136, 0.25)',
              }}
            >
              <Mail size={22} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                  Client Messages
                </h2>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    padding: '2px 10px',
                    borderRadius: '999px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    background: 'var(--bg-accent, #f1f5f9)',
                    color: 'var(--primary-teal, #0d9488)',
                    border: '1px solid rgba(13, 148, 136, 0.2)',
                  }}
                >
                  {totalEntries} Total
                </span>
              </div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-muted, #64748b)', margin: '4px 0 0 0' }}>
                All individual client messages sent by you, organized in card view (3 per row).
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void loadMessages()}
              disabled={loading}
              title="Refresh messages"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={handleExportXls}
              title="Export as Excel XLS"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}
            >
              <FileSpreadsheet size={14} style={{ color: '#16a34a' }} />
              <span>Export Excel</span>
            </button>

            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={handleExportPdf}
              title="Export as PDF"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}
            >
              <FileText size={14} style={{ color: '#dc2626' }} />
              <span>Export PDF</span>
            </button>
          </div>
        </div>

        {/* Filter & Search Strip */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-color, #e2e8f0)',
          }}
        >
          {/* Status filter tabs */}
          <div style={{ display: 'inline-flex', background: 'var(--bg-muted, #f8fafc)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border-color, #e2e8f0)' }}>
            <button
              type="button"
              onClick={() => { setStatusFilter('all'); setPage(1); }}
              style={{
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                background: statusFilter === 'all' ? 'var(--primary-teal, #0d9488)' : 'transparent',
                color: statusFilter === 'all' ? '#ffffff' : 'var(--text-muted, #64748b)',
              }}
            >
              All Messages
            </button>
            <button
              type="button"
              onClick={() => { setStatusFilter('read'); setPage(1); }}
              style={{
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                background: statusFilter === 'read' ? '#16a34a' : 'transparent',
                color: statusFilter === 'read' ? '#ffffff' : 'var(--text-muted, #64748b)',
              }}
            >
              Read
            </button>
            <button
              type="button"
              onClick={() => { setStatusFilter('unread'); setPage(1); }}
              style={{
                padding: '6px 14px',
                fontSize: '12px',
                fontWeight: 600,
                borderRadius: '6px',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                background: statusFilter === 'unread' ? '#d97706' : 'transparent',
                color: statusFilter === 'unread' ? '#ffffff' : 'var(--text-muted, #64748b)',
              }}
            >
              Unread
            </button>
          </div>

          {/* Search box */}
          <div style={{ position: 'relative', minWidth: '320px', flex: '1', maxWidth: '480px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted, #94a3b8)',
              }}
            />
            <input
              type="text"
              placeholder="Search by client name, email, phone, subject, message…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 32px 8px 36px',
                fontSize: '13px',
                borderRadius: '8px',
                border: '1px solid var(--border-color, #cbd5e1)',
                background: 'var(--bg-input, #ffffff)',
                color: 'var(--text-main, #0f172a)',
                outline: 'none',
              }}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted, #94a3b8)',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid: Exactly 3 messages per row on desktop */}
      {loading && items.length === 0 ? (
        <div className="upzet-card" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <RefreshCw size={28} className="animate-spin" style={{ color: 'var(--primary-teal, #0d9488)', margin: '0 auto 12px auto' }} />
          <p style={{ fontSize: '14px', color: 'var(--text-muted, #64748b)', margin: 0 }}>Loading messages…</p>
        </div>
      ) : items.length === 0 ? (
        <div className="upzet-card" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <Mail size={38} style={{ color: 'var(--text-muted, #94a3b8)', margin: '0 auto 12px auto' }} />
          <h4 style={{ fontSize: '16px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-main, #0f172a)' }}>
            No Messages Found
          </h4>
          <p style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)', margin: 0 }}>
            {debouncedSearch || statusFilter !== 'all'
              ? 'No client messages matched your search or status filter criteria.'
              : 'You have not sent any client messages yet.'}
          </p>
        </div>
      ) : (
        <div className="client-message-grid-exact">
          {items.map(msg => {
            const clientName = msg.recipient?.name || `Client #${msg.recipient_user_id || msg.id}`;
            const clientEmail = msg.recipient?.email || '';
            const clientPhone = msg.recipient?.phone || '';
            const isRead = Boolean(msg.read_at);

            return (
              <article
                key={msg.id}
                className={`client-message-card-item ${!isRead ? 'is-unread' : ''}`}
                onClick={() => setSelectedMessage(msg)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '220px',
                  borderRadius: '12px',
                  padding: '18px 20px',
                  background: 'var(--bg-card, #ffffff)',
                  border: isRead ? '1px solid var(--border-color, #e2e8f0)' : '1px solid rgba(217, 119, 6, 0.45)',
                  boxShadow: isRead ? '0 1px 3px rgba(0,0,0,0.04)' : '0 2px 10px -2px rgba(217, 119, 6, 0.15)',
                  cursor: 'pointer',
                  position: 'relative',
                  transition: 'all 0.18s ease',
                }}
              >
                {/* Top: Client Identity & Read Status Badge */}
                <div>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '10px',
                          background: isRead ? 'rgba(22, 163, 74, 0.1)' : 'rgba(217, 119, 6, 0.12)',
                          color: isRead ? '#16a34a' : '#d97706',
                          display: 'grid',
                          placeItems: 'center',
                          fontSize: '12px',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {initials(clientName) || <User size={15} />}
                      </div>
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: '14px',
                            color: 'var(--text-main, #0f172a)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {clientName}
                        </div>
                        {clientEmail && (
                          <div
                            style={{
                              fontSize: '11.5px',
                              color: 'var(--text-muted, #64748b)',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {clientEmail}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Status badge */}
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '3px 8px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 700,
                        background: isRead ? '#dcfce7' : '#fef3c7',
                        color: isRead ? '#15803d' : '#92400e',
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          width: '6px',
                          height: '6px',
                          borderRadius: '50%',
                          background: isRead ? '#16a34a' : '#d97706',
                        }}
                      />
                      {isRead ? 'Read' : 'Unread'}
                    </span>
                  </div>

                  {/* Message Preview (service title removed per request) */}
                  <p
                    style={{
                      fontSize: '13.5px',
                      fontWeight: 500,
                      color: 'var(--text-main, #0f172a)',
                      margin: 0,
                      lineHeight: 1.55,
                      display: '-webkit-box',
                      WebkitLineClamp: 5,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      wordBreak: 'break-word',
                    }}
                  >
                    {msg.message}
                  </p>
                </div>

                {/* Bottom: Attachment Pill & Sent At */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    marginTop: '16px',
                    paddingTop: '12px',
                    borderTop: '1px solid var(--border-color, #f1f5f9)',
                    fontSize: '11.5px',
                    color: 'var(--text-muted, #64748b)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} />
                    <span>{formatCardDate(msg.sent_at)}</span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {msg.attachment && (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          fontSize: '11px',
                          fontWeight: 600,
                          color: 'var(--primary-teal, #0d9488)',
                          background: 'rgba(13, 148, 136, 0.08)',
                          padding: '2px 7px',
                          borderRadius: '6px',
                        }}
                      >
                        <Paperclip size={11} /> File
                      </span>
                    )}

                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        color: 'var(--primary-teal, #0d9488)',
                      }}
                    >
                      <Eye size={12} /> View
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {totalEntries > 0 && (
        <div
          className="upzet-card"
          style={{
            padding: '14px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)' }}>
            Showing <strong>{items.length}</strong> of <strong>{totalEntries}</strong> messages
            {totalPages > 1 && ` (Page ${page} of ${totalPages})`}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted, #64748b)' }}>Per page:</span>
              <select
                value={perPage}
                onChange={e => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color, #cbd5e1)',
                  fontSize: '12px',
                  background: 'var(--bg-input, #fff)',
                  color: 'var(--text-main, #0f172a)',
                }}
              >
                <option value={12}>12 cards</option>
                <option value={18}>18 cards</option>
                <option value={24}>24 cards</option>
                <option value={48}>48 cards</option>
              </select>
            </div>

            <button
              type="button"
              className="upzet-btn-secondary"
              disabled={page <= 1 || loading}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 12px', fontSize: '12.5px' }}
            >
              <ChevronLeft size={14} />
              <span>Previous</span>
            </button>

            <button
              type="button"
              className="upzet-btn-secondary"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 12px', fontSize: '12.5px' }}
            >
              <span>Next</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Message Detail Modal */}
      {selectedMessage && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(3px)',
            padding: '20px',
          }}
          onClick={() => setSelectedMessage(null)}
        >
          <div
            style={{
              background: 'var(--bg-card, #ffffff)',
              borderRadius: '16px',
              maxWidth: '620px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid var(--border-color, #e2e8f0)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '20px 24px',
                borderBottom: '1px solid var(--border-color, #e2e8f0)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'rgba(13, 148, 136, 0.1)',
                    color: 'var(--primary-teal, #0d9488)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Mail size={18} />
                </div>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-main, #0f172a)' }}>
                    Message Details
                  </h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted, #64748b)' }}>
                    Message ID: #{selectedMessage.id}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '6px',
                  cursor: 'pointer',
                  color: 'var(--text-muted, #64748b)',
                  borderRadius: '6px',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* Recipient Details Card */}
              <div
                style={{
                  background: 'var(--bg-muted, #f8fafc)',
                  borderRadius: '12px',
                  padding: '16px',
                  border: '1px solid var(--border-color, #e2e8f0)',
                }}
              >
                <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted, #64748b)', marginBottom: '8px' }}>
                  Client Information
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px' }}>
                  <div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)' }}>Full Name:</span>
                    <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--text-main, #0f172a)' }}>
                      {selectedMessage.recipient?.name || `Client #${selectedMessage.recipient_user_id || selectedMessage.id}`}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)' }}>Email Address:</span>
                    <div style={{ fontWeight: 500, fontSize: '13px', color: 'var(--text-main, #0f172a)' }}>
                      {selectedMessage.recipient?.email || '—'}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)' }}>Phone:</span>
                    <div style={{ fontWeight: 500, fontSize: '13px', color: 'var(--text-main, #0f172a)' }}>
                      {selectedMessage.recipient?.phone || '—'}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)' }}>Client Status:</span>
                    <div style={{ fontWeight: 600, fontSize: '12.5px', textTransform: 'capitalize', color: selectedMessage.recipient?.status === 'active' ? '#16a34a' : '#d97706' }}>
                      {selectedMessage.recipient?.status || 'Active'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Delivery Status & Dates */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
                <div
                  style={{
                    background: 'var(--bg-muted, #f8fafc)',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    border: '1px solid var(--border-color, #e2e8f0)',
                  }}
                >
                  <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)', display: 'block', marginBottom: '4px' }}>Sent Date & Time:</span>
                  <div style={{ fontWeight: 600, fontSize: '13px', color: 'var(--text-main, #0f172a)', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <Clock size={13} style={{ color: 'var(--primary-teal, #0d9488)' }} />
                    {formatReportDate(selectedMessage.sent_at)}
                  </div>
                </div>

                <div
                  style={{
                    background: selectedMessage.read_at ? 'rgba(22, 163, 74, 0.05)' : 'rgba(217, 119, 6, 0.05)',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    border: selectedMessage.read_at ? '1px solid rgba(22, 163, 74, 0.2)' : '1px solid rgba(217, 119, 6, 0.2)',
                  }}
                >
                  <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)', display: 'block', marginBottom: '4px' }}>Read Status:</span>
                  <div style={{ fontWeight: 600, fontSize: '13px', color: selectedMessage.read_at ? '#16a34a' : '#d97706', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    {selectedMessage.read_at ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                    {selectedMessage.read_at ? `Read at ${formatReportDate(selectedMessage.read_at)}` : 'Not read yet'}
                  </div>
                </div>
              </div>

              {/* Subject */}
              <div>
                <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)', display: 'block', marginBottom: '4px' }}>Subject:</span>
                <div style={{ fontWeight: 700, fontSize: '15px', color: 'var(--text-main, #0f172a)' }}>
                  {selectedMessage.subject}
                </div>
              </div>

              {/* Message Content */}
              <div>
                <span style={{ fontSize: '11.5px', color: 'var(--text-muted, #64748b)', display: 'block', marginBottom: '4px' }}>Message Body:</span>
                <div
                  style={{
                    background: 'var(--bg-muted, #f8fafc)',
                    borderRadius: '10px',
                    padding: '16px',
                    border: '1px solid var(--border-color, #e2e8f0)',
                    fontSize: '13.5px',
                    lineHeight: 1.6,
                    color: 'var(--text-main, #0f172a)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                  }}
                >
                  {selectedMessage.message}
                </div>
              </div>

              {/* Attachment if exists */}
              {selectedMessage.attachment && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'rgba(13, 148, 136, 0.05)',
                    padding: '12px 16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(13, 148, 136, 0.2)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Paperclip size={16} style={{ color: 'var(--primary-teal, #0d9488)' }} />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main, #0f172a)' }}>
                      Attachment Available
                    </span>
                  </div>
                  <a
                    href={`/api/admin/messages/${selectedMessage.group_id}/attachment`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="upzet-btn-secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px' }}
                  >
                    <Download size={13} />
                    <span>Download</span>
                  </a>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div
              style={{
                padding: '16px 24px',
                borderTop: '1px solid var(--border-color, #e2e8f0)',
                display: 'flex',
                justifyContent: 'flex-end',
              }}
            >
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

function formatCardDate(rawDate?: string | null): string {
  if (!rawDate) return '—';
  try {
    const d = new Date(rawDate);
    if (!isNaN(d.getTime())) {
      const day = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
      const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      return `${day} • ${time}`;
    }
  } catch {}
  return String(rawDate);
}
