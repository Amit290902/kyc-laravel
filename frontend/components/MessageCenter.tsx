'use client';

import { useCallback, useEffect, useState, useMemo, useRef, type FormEvent } from 'react';
import {
  MailPlus,
  Send,
  Users,
  Clock,
  UserCheck,
  Search,
  X,
  Mail,
  FileText,
  RotateCcw,
  RefreshCw,
  MoreVertical,
  Eye,
  Check,
  Copy,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
  Tag,
  Paperclip,
  Image as ImageIcon,
  Trash2,
  ExternalLink,
  Upload,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import { initials, formatDateTime, timeAgo } from '@/lib/format';
import type { ApiResult } from '@/lib/types';

type Recipient = { id: number; uuid: string; name: string; email: string; status: string };

type TargetService = {
  id: number;
  name: string;
  slug: string;
  category_id: number | null;
  category_name?: string;
  short_description: string | null;
  active_clients_count: number;
  pricings: Array<{
    id: number;
    name: string;
    duration: string;
    price: number | string;
    price_display: string | null;
  }>;
};

type MessageRow = {
  id: number;
  group_id: string;
  subject: string;
  message: string;
  attachment?: string | null;
  sent_at: string;
  recipient_count: number;
  read_count: number;
  unread_count: number;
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
    if (isNaN(d.getTime())) return String(val);
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  } catch {
    return String(val);
  }
}

/**
 * Message Details Modal Popup
 */
function MessageDetailModal({
  message,
  onClose,
  onUploadAttachment,
  onDeleteAttachment,
}: {
  message: MessageRow;
  onClose: () => void;
  onUploadAttachment?: (groupId: string, file: File) => Promise<string | null>;
  onDeleteAttachment?: (groupId: string) => Promise<boolean>;
}) {
  const [copied, setCopied] = useState(false);
  const [currentAttachment, setCurrentAttachment] = useState<string | null | undefined>(message.attachment);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const modalFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setCurrentAttachment(message.attachment);
  }, [message.attachment]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleCopy = () => {
    void navigator.clipboard.writeText(`${message.subject}\n\n${message.message}`);
    setCopied(true);
    void toast('Broadcast text copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleModalFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onUploadAttachment) return;

    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    const validExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
    const fileName = (file.name || '').toLowerCase();
    const isExtValid = validExts.some(ext => fileName.endsWith(ext));
    const isTypeValid = validTypes.includes(file.type.toLowerCase()) || isExtValid;

    if (!isTypeValid) {
      void toast('Invalid file format. Only image files (PNG, JPG, JPEG, WEBP, GIF) are allowed as attachments.', 'error');
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const newUrl = await onUploadAttachment(message.group_id, file);
      if (newUrl) {
        setCurrentAttachment(newUrl);
      }
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteAttachmentClick = async () => {
    if (!onDeleteAttachment) return;
    if (!confirm('Are you sure you want to remove this attachment from all clients?')) return;
    setDeleting(true);
    try {
      const ok = await onDeleteAttachment(message.group_id);
      if (ok) {
        setCurrentAttachment(null);
      }
    } finally {
      setDeleting(false);
    }
  };

  const recipientCount = Number(message.recipient_count) || 1;
  const readCount = Number(message.read_count) || 0;
  const unreadCount = Number(message.unread_count) || 0;
  const readPercent = Math.min(100, Math.round((readCount / recipientCount) * 100));

  return (
    <div className="msg-modal-overlay" onClick={onClose}>
      <div className="msg-modal-card" onClick={e => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <div className="msg-modal-header">
          <div className="msg-modal-header-info">
            <div className="compose-icon-wrap" style={{ width: 30, height: 30 }}>
              <Mail size={15} />
            </div>
            <h3 className="msg-modal-title" title="Broadcast Message">
              Broadcast Message
            </h3>
          </div>
          <button
            type="button"
            className="topbar-icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <div className="msg-modal-body" style={{ maxHeight: 'calc(85vh - 120px)', overflowY: 'auto' }}>
          <div className="msg-modal-metrics">
            <div className="msg-modal-metric-card">
              <span className="msg-modal-metric-label">Recipients</span>
              <strong className="msg-modal-metric-value" style={{ color: '#0ea5e9' }}>
                {recipientCount}
              </strong>
            </div>

            <div className="msg-modal-metric-card">
              <span className="msg-modal-metric-label">Read by Clients</span>
              <strong className="msg-modal-metric-value" style={{ color: '#10b981' }}>
                {readCount} <span style={{ fontSize: 12, fontWeight: 500 }}>({readPercent}%)</span>
              </strong>
            </div>

            <div className="msg-modal-metric-card">
              <span className="msg-modal-metric-label">Unread</span>
              <strong className="msg-modal-metric-value" style={{ color: unreadCount > 0 ? '#f59e0b' : '#10b981' }}>
                {unreadCount}
              </strong>
            </div>
          </div>

          {/* Broadcast Message Content */}
          <div className="msg-modal-text-wrap">
            <span className="msg-modal-text-label">Broadcast Content</span>
            <div className="msg-modal-text-content">
              {message.message}
            </div>
          </div>

          {/* Broadcast Attachment Preview Section */}
          <div className="msg-modal-attachment-wrap" style={{ marginTop: '16px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '8px',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <span
                className="msg-modal-text-label"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  margin: 0,
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                <Paperclip size={13} style={{ color: '#10b981' }} />
                Broadcast Attachment
              </span>

              {onUploadAttachment && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="file"
                    ref={modalFileInputRef}
                    accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                    style={{ display: 'none' }}
                    onChange={handleModalFileChange}
                  />
                  <button
                    type="button"
                    className="upzet-btn-secondary"
                    onClick={() => modalFileInputRef.current?.click()}
                    disabled={uploading}
                    style={{
                      fontSize: '11px',
                      padding: '5px 10px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Upload size={12} /> {uploading ? 'Uploading…' : currentAttachment ? 'Replace Image' : 'Add Image Attachment'}
                  </button>

                  {currentAttachment && onDeleteAttachment && (
                    <button
                      type="button"
                      className="upzet-btn-secondary"
                      onClick={handleDeleteAttachmentClick}
                      disabled={deleting}
                      title="Remove attachment from all clients"
                      style={{ fontSize: '11px', padding: '5px 8px', color: '#ef4444' }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              )}
            </div>

            {currentAttachment ? (
              <div
                style={{
                  borderRadius: '10px',
                  overflow: 'hidden',
                  border: '1px solid var(--border-color, #e2e8f0)',
                  background: 'var(--bg-app, #f8fafc)',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <a
                  href={currentAttachment}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Click to view full image in a new tab"
                  style={{ display: 'block', maxWidth: '100%', cursor: 'zoom-in' }}
                >
                  <img
                    src={currentAttachment}
                    alt="Broadcast Attachment Preview"
                    style={{
                      maxWidth: '100%',
                      maxHeight: '340px',
                      borderRadius: '8px',
                      objectFit: 'contain',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    }}
                  />
                </a>
                <a
                  href={currentAttachment}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    fontSize: '11px',
                    color: '#0284c7',
                    textDecoration: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontWeight: 500,
                  }}
                >
                  <ExternalLink size={11} /> Open full resolution in new tab
                </a>
              </div>
            ) : (
              <div
                onClick={() => modalFileInputRef.current?.click()}
                style={{
                  border: '2px dashed var(--border-color, #cbd5e1)',
                  borderRadius: '10px',
                  padding: '24px 16px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: 'var(--bg-app, #f8fafc)',
                  transition: 'all 0.15s ease',
                }}
              >
                <ImageIcon size={26} style={{ color: '#94a3b8', margin: '0 auto 6px' }} />
                <p style={{ margin: 0, fontSize: '12px', fontWeight: 600, color: 'var(--text-main, #334155)' }}>
                  No attachment uploaded yet
                </p>
                <p style={{ margin: '3px 0 0', fontSize: '11px', color: 'var(--text-muted, #94a3b8)' }}>
                  Click to attach an image (PNG, JPG, JPEG, WEBP, GIF)
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="msg-modal-footer">
          <div className="msg-modal-sent-date">
            <Clock size={14} /> Sent {formatDateTime(message.sent_at)}
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={handleCopy}
              style={{ fontSize: 12, padding: '6px 12px' }}
            >
              {copied ? <Check size={14} style={{ color: '#10b981' }} /> : <Copy size={14} />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={onClose}
              style={{ fontSize: 12, padding: '6px 14px' }}
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Message Table Component
 */
function MessageTable({
  rows,
  loading,
  onView,
  onUploadAttachment,
  onDeleteAttachment,
}: {
  rows: MessageRow[];
  loading: boolean;
  onView: (row: MessageRow) => void;
  onUploadAttachment: (groupId: string, file: File) => Promise<string | null>;
  onDeleteAttachment: (groupId: string) => Promise<boolean>;
}) {
  const [activeMenu, setActiveMenu] = useState<number | null>(null);
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  useEffect(() => {
    const handleClickOutside = () => setActiveMenu(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const handleFileSelect = (groupId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    const validExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
    const fileName = (file.name || '').toLowerCase();
    const isExtValid = validExts.some(ext => fileName.endsWith(ext));
    const isTypeValid = validTypes.includes(file.type.toLowerCase()) || isExtValid;

    if (!isTypeValid) {
      void toast('Invalid file format. Only image files (PNG, JPG, JPEG, WEBP, GIF) are allowed as attachments.', 'error');
      e.target.value = '';
      return;
    }

    void onUploadAttachment(groupId, file);
    e.target.value = '';
  };

  if (loading) {
    return (
      <div className="broadcast-table-wrapper">
        <table className="broadcast-table">
          <thead>
            <tr>
              <th style={{ width: '42%' }}>Broadcast Message</th>
              <th style={{ width: '18%' }}>Audience</th>
              <th style={{ width: '18%' }}>Sent Time</th>
              <th style={{ width: '22%', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4].map(idx => (
              <tr key={idx}>
                <td>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, background: 'var(--border-color)', opacity: 0.6 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ height: 16, width: '60%', background: 'var(--border-color)', borderRadius: 4, marginBottom: 6 }} />
                      <div style={{ height: 12, width: '85%', background: 'var(--border-color)', borderRadius: 4, opacity: 0.6 }} />
                    </div>
                  </div>
                </td>
                <td>
                  <div style={{ height: 26, width: 85, background: 'var(--border-color)', borderRadius: 14 }} />
                </td>
                <td>
                  <div style={{ height: 15, width: 80, background: 'var(--border-color)', borderRadius: 4, marginBottom: 4 }} />
                  <div style={{ height: 11, width: 95, background: 'var(--border-color)', borderRadius: 4, opacity: 0.6 }} />
                </td>
                <td style={{ textAlign: 'right' }}>
                  <div style={{ height: 32, width: 32, background: 'var(--border-color)', borderRadius: 7, marginLeft: 'auto' }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="empty-table-state">
        <div className="empty-icon-wrap">
          <Mail size={24} />
        </div>
        <h4>No broadcasts found</h4>
        <p>
          Broadcasts sent to your clients will appear here with live delivery and read status.
        </p>
      </div>
    );
  }

  return (
    <div className="broadcast-table-wrapper">
      <table className="broadcast-table">
        <thead>
          <tr>
            <th style={{ width: '42%' }}>Broadcast Message</th>
            <th style={{ width: '18%' }}>Audience</th>
            <th style={{ width: '18%' }}>Sent Time</th>
            <th style={{ width: '22%', textAlign: 'right' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(row => {
            const recipientCount = Number(row.recipient_count) || 1;

            return (
              <tr key={row.group_id || row.id}>
                <td>
                  <div className="broadcast-cell-info">
                    <div className="broadcast-icon-bubble">
                      <Mail size={16} />
                    </div>
                    <div className="broadcast-content-wrap">
                      {/* Subject/Title hidden: only actual message content is shown as per task requirement */}
                      <div className="broadcast-row-snippet" title={row.message} style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main)', WebkitLineClamp: 2 }}>
                        {row.message}
                      </div>
                    </div>
                  </div>
                </td>

                <td>
                  <span className="broadcast-audience-chip">
                    <Users size={13} />
                    <span>
                      {recipientCount.toLocaleString()}{' '}
                      {recipientCount === 1 ? 'Client' : 'Clients'}
                    </span>
                  </span>
                </td>

                <td>
                  <div className="broadcast-time-cell">
                    <div className="broadcast-time-relative">{timeAgo(row.sent_at)}</div>
                    <div className="broadcast-time-exact">{formatDateTime(row.sent_at)}</div>
                  </div>
                </td>

                <td style={{ textAlign: 'right' }}>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                    <input
                      type="file"
                      ref={el => { fileInputRefs.current[row.group_id] = el; }}
                      accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                      style={{ display: 'none' }}
                      onChange={e => handleFileSelect(row.group_id, e)}
                    />

                    {/* Add / View Attachment Button */}
                    {row.attachment ? (
                      <button
                        type="button"
                        className="upzet-btn-secondary"
                        onClick={e => {
                          e.stopPropagation();
                          onView(row);
                        }}
                        title="View Attached Image"
                        style={{
                          padding: '5px 10px',
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#10b981',
                          background: 'rgba(16, 185, 129, 0.08)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          borderRadius: '6px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          whiteSpace: 'nowrap',
                          cursor: 'pointer',
                        }}
                      >
                        <Paperclip size={12} style={{ color: '#10b981' }} />
                        <span>Attachment</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="upzet-btn-secondary"
                        onClick={e => {
                          e.stopPropagation();
                          fileInputRefs.current[row.group_id]?.click();
                        }}
                        title="Add Image Attachment"
                        style={{
                          padding: '5px 10px',
                          fontSize: '11px',
                          fontWeight: 500,
                          borderRadius: '6px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          whiteSpace: 'nowrap',
                          cursor: 'pointer',
                        }}
                      >
                        <Paperclip size={12} />
                        <span>Add Attachment</span>
                      </button>
                    )}

                    {/* 3-Dots Action Button */}
                    <button
                      type="button"
                      className="action-icon-btn"
                      title="Actions"
                      onClick={e => {
                        e.stopPropagation();
                        setActiveMenu(activeMenu === row.id ? null : row.id);
                      }}
                    >
                      <MoreVertical size={16} />
                    </button>

                    {/* 3-Dots Dropdown Menu */}
                    {activeMenu === row.id && (
                      <div
                        className="upzet-dropdown"
                        style={{
                          position: 'absolute',
                          right: 0,
                          top: '100%',
                          zIndex: 100,
                          minWidth: '160px',
                          boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                          borderRadius: '8px',
                          padding: '6px',
                          background: 'var(--bg-card, #ffffff)',
                          border: '1px solid var(--border-color, #e2e8f0)',
                          textAlign: 'left',
                        }}
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="dropdown-menu-item"
                          onClick={() => {
                            setActiveMenu(null);
                            onView(row);
                          }}
                        >
                          <Eye size={14} /> View Details
                        </button>

                        <button
                          type="button"
                          className="dropdown-menu-item"
                          onClick={() => {
                            setActiveMenu(null);
                            fileInputRefs.current[row.group_id]?.click();
                          }}
                        >
                          <Upload size={14} /> {row.attachment ? 'Replace Image' : 'Add Attachment'}
                        </button>

                        {row.attachment && (
                          <button
                            type="button"
                            className="dropdown-menu-item"
                            style={{ color: '#ef4444' }}
                            onClick={() => {
                              setActiveMenu(null);
                              void onDeleteAttachment(row.group_id);
                            }}
                          >
                            <Trash2 size={14} /> Remove Attachment
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function MessageCenter({ canSend = true }: { canSend?: boolean }) {
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [messages, setMessages] = useState<Paginated<MessageRow>>({
    data: [],
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
    from: null,
    to: null,
  });

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);

  // Services targeting state
  const [services, setServices] = useState<TargetService[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [servicesLoading, setServicesLoading] = useState(false);

  // Form state
  const [audience, setAudience] = useState<'all' | 'selected'>('all');
  const [selectedUsers, setSelectedUsers] = useState<number[]>([]);
  const [clientSearch, setClientSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  // Table controls
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'read' | 'unread'>('all');
  const [viewingMessage, setViewingMessage] = useState<MessageRow | null>(null);

  const loadData = useCallback(async (targetPage = page, targetPerPage = perPage, targetSearch = search) => {
    setLoading(true);
    setServicesLoading(true);
    try {
      const [recipientResponse, messageResponse, servicesResponse] = await Promise.all([
        recipients.length > 0
          ? Promise.resolve({ data: recipients } as ApiResult<Recipient[]>)
          : api<ApiResult<Recipient[]>>('/message-recipients'),
        api<Paginated<MessageRow>>(
          `/messages?search=${encodeURIComponent(targetSearch)}&page=${targetPage}&per_page=${targetPerPage}`
        ),
        api<ApiResult<TargetService[]>>('/message-services'),
      ]);
      if (recipients.length === 0) {
        setRecipients(recipientResponse.data);
      }
      setMessages(messageResponse);
      const srvList = servicesResponse?.data || [];
      setServices(srvList);
      if (srvList.length > 0) {
        setSelectedServiceIds(prev => (prev.length > 0 ? prev : [srvList[0].id]));
      }
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
      setServicesLoading(false);
      setRefreshing(false);
    }
  }, [page, perPage, search, recipients]);

  useEffect(() => {
    void loadData(page, perPage, search);
  }, [loadData, page, perPage, search]);

  const selectedServices = useMemo(
    () => services.filter(s => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds]
  );

  const handleToggleService = (id: number) => {
    setSelectedServiceIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllServices = () => {
    setSelectedServiceIds(services.map(s => s.id));
  };

  const handleDeselectAllServices = () => {
    setSelectedServiceIds([]);
  };

  const filteredRecipients = useMemo(() => {
    if (!clientSearch.trim()) return recipients;
    const q = clientSearch.toLowerCase();
    return recipients.filter(
      r => r.name.toLowerCase().includes(q) || r.email.toLowerCase().includes(q)
    );
  }, [recipients, clientSearch]);

  const displayedRows = useMemo(() => {
    if (!messages?.data) return [];
    if (statusFilter === 'all') return messages.data;
    if (statusFilter === 'read') {
      return messages.data.filter(r => Number(r.unread_count) === 0 && Number(r.read_count) > 0);
    }
    return messages.data.filter(r => Number(r.unread_count) > 0);
  }, [messages, statusFilter]);

  const handleSelectAllFiltered = () => {
    const idsToAdd = filteredRecipients.map(r => r.id);
    setSelectedUsers(prev => Array.from(new Set([...prev, ...idsToAdd])));
  };

  const handleDeselectAll = () => {
    setSelectedUsers([]);
  };

  const handleToggleRecipient = (id: number) => {
    setSelectedUsers(current =>
      current.includes(id) ? current.filter(item => item !== id) : [...current, id]
    );
  };

  const handleResetForm = () => {
    setMessage('');
    setSubject('');
    setSelectedUsers([]);
    setAudience('all');
    setClientSearch('');
  };

  async function submitMessage(event: FormEvent) {
    event.preventDefault();
    if (selectedServiceIds.length === 0) {
      void toast('Please select at least one main service to target.', 'error');
      return;
    }
    if (!message.trim()) {
      void toast('Please enter message content.', 'error');
      return;
    }

    setSending(true);
    try {
      const autoSubject = selectedServices.length > 0
        ? selectedServices.map(s => s.name).join(', ')
        : 'Official Advisory';

      const response = await api<ApiResult<{ group_id: string; recipient_count: number; subject?: string }>>('/messages', {
        method: 'POST',
        body: JSON.stringify({
          service_ids: selectedServiceIds,
          service_id: selectedServiceIds[0],
          subject: autoSubject,
          message,
        }),
      });
      void toast(
        `Broadcast dispatched for "${autoSubject}" to ${response.data.recipient_count} unique active client(s) with valid subscriptions!`
      );
      setMessage('');
      setPage(1);
      await loadData(1, perPage, search);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setSending(false);
    }
  }

  async function handleUploadAttachment(groupId: string, file: File): Promise<string | null> {
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];
    const validExts = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
    const fileName = (file.name || '').toLowerCase();
    const isExtValid = validExts.some(ext => fileName.endsWith(ext));
    const isTypeValid = validTypes.includes(file.type.toLowerCase()) || isExtValid;

    if (!isTypeValid) {
      void toast('Invalid file format. Only image files (PNG, JPG, JPEG, WEBP, GIF) are allowed as attachments.', 'error');
      return null;
    }

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await api<{ success: boolean; message: string; data?: { file_url: string } }>(
        `/messages/${groupId}/attachment`,
        {
          method: 'POST',
          body: formData,
        }
      );
      const fileUrl = res?.data?.file_url;
      void toast(res?.message || 'Attachment image uploaded and linked successfully!');

      setMessages(prev => ({
        ...prev,
        data: prev.data.map(m => (m.group_id === groupId ? { ...m, attachment: fileUrl || m.attachment } : m)),
      }));

      setViewingMessage(prev => (prev && prev.group_id === groupId ? { ...prev, attachment: fileUrl || prev.attachment } : prev));

      return fileUrl || null;
    } catch (err) {
      void toast(errorMessage(err), 'error');
      return null;
    }
  }

  async function handleDeleteAttachment(groupId: string): Promise<boolean> {
    try {
      await api<{ success: boolean; message: string }>(
        `/messages/${groupId}/attachment`,
        { method: 'DELETE' }
      );
      void toast('Attachment removed successfully.');

      setMessages(prev => ({
        ...prev,
        data: prev.data.map(m => (m.group_id === groupId ? { ...m, attachment: null } : m)),
      }));

      setViewingMessage(prev => (prev && prev.group_id === groupId ? { ...prev, attachment: null } : prev));

      return true;
    } catch (err) {
      void toast(errorMessage(err), 'error');
      return false;
    }
  }

  const handleRefresh = () => {
    setRefreshing(true);
    void loadData(page, perPage, search);
  };

  // Export handlers
  const handleExportCsv = () => {
    const list = displayedRows;
    if (list.length === 0) {
      void toast('No broadcasts available to export.', 'error');
      return;
    }
    const headers = ['Group ID', 'Subject', 'Message', 'Recipients', 'Read', 'Unread', 'Read Rate', 'Sent At'];
    const rows = list.map(item => {
      const readRate = Number(item.recipient_count) > 0 ? Math.round((Number(item.read_count) / Number(item.recipient_count)) * 100) : 0;
      return [
        `"${item.group_id}"`,
        `"${item.subject.replace(/"/g, '""')}"`,
        `"${item.message.replace(/"/g, '""')}"`,
        item.recipient_count,
        item.read_count,
        item.unread_count,
        `"${readRate}%"`,
        `"${item.sent_at}"`,
      ].join(',');
    });
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `broadcasts_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    void toast('CSV exported successfully.', 'success');
  };

  const handleExportExcel = () => {
    const list = displayedRows;
    if (list.length === 0) {
      void toast('No broadcasts available to export.', 'error');
      return;
    }
    const headers = ['Group ID', 'Subject', 'Message', 'Recipients', 'Read', 'Unread', 'Read Rate', 'Sent At'];
    const rows = list.map(item => {
      const readRate = Number(item.recipient_count) > 0 ? Math.round((Number(item.read_count) / Number(item.recipient_count)) * 100) : 0;
      return `
        <tr>
          <td>${item.group_id}</td>
          <td><strong>${item.subject}</strong></td>
          <td>${item.message}</td>
          <td style="text-align: center;">${item.recipient_count}</td>
          <td style="text-align: center;">${item.read_count}</td>
          <td style="text-align: center;">${item.unread_count}</td>
          <td style="text-align: center;">${readRate}%</td>
          <td>${item.sent_at}</td>
        </tr>
      `;
    }).join('');

    const tableHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta http-equiv="content-type" content="application/vnd.ms-excel; charset=UTF-8"/>
        <style>
          th { background-color: #15803d; color: #ffffff; font-weight: bold; border: 1px solid #cbd5e1; padding: 10px; font-family: sans-serif; }
          td { border: 1px solid #e2e8f0; padding: 8px; font-family: sans-serif; font-size: 13px; }
        </style>
      </head>
      <body>
        <table>
          <thead>
            <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `broadcasts_${Date.now()}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    void toast('Excel spreadsheet downloaded successfully.', 'success');
  };

  const handleExportPdf = () => {
    const list = displayedRows;
    if (list.length === 0) {
      void toast('No broadcasts available to export.', 'error');
      return;
    }
    const printWindow = window.open('', '_blank');
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const companyTitle = 'Worth Market Research';

    const rows = list.map(item => {
      const readRate = Number(item.recipient_count) > 0 ? Math.round((Number(item.read_count) / Number(item.recipient_count)) * 100) : 0;
      return `
        <tr>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-weight: 600; color: #0f172a;">${escapeHtml(item.subject)}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 12px; color: #475569; max-width: 320px; word-break: break-word;">${escapeHtml(item.message)}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center; font-weight: 600;">${Number(item.recipient_count) || 0}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #16a34a; font-weight: 600;">${Number(item.read_count) || 0}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center; color: #dc2626; font-weight: 600;">${Number(item.unread_count) || 0}</td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: center;">
            <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-weight: 700; font-size: 11px; background: ${readRate > 50 ? '#dcfce7; color: #166534;' : readRate > 0 ? '#fef3c7; color: #92400e;' : '#f1f5f9; color: #475569;'}">${readRate}%</span>
          </td>
          <td style="padding: 10px 12px; border-bottom: 1px solid #e2e8f0; font-size: 12px; white-space: nowrap; color: #475569;">${escapeHtml(formatReportDate(item.sent_at))}</td>
        </tr>
      `;
    }).join('');

    const docHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${escapeHtml(companyTitle)} — Sent Broadcasts Report</title>
          <base href="${origin}/" />
          <style>
            * { box-sizing: border-box; }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 28px 32px; color: #0f172a; background: #ffffff; }
            .report-header { text-align: center; border-bottom: 2px solid #16a34a; padding-bottom: 18px; margin-bottom: 22px; }
            .report-title { font-size: 22px; font-weight: 700; color: #0f172a; margin: 0 0 6px 0; }
            .report-meta { font-size: 13px; color: #64748b; font-weight: 500; display: flex; justify-content: center; align-items: center; gap: 12px; }
            table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
            th { background: #f8fafc; text-align: left; padding: 10px 12px; border-bottom: 2px solid #cbd5e1; font-weight: 700; color: #334155; }
            td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; color: #334155; vertical-align: top; }
            @media print { body { margin: 12px; } @page { size: landscape; margin: 10mm; } }
          </style>
        </head>
        <body>
          <div class="report-header">
            <h1 class="report-title">${escapeHtml(companyTitle)} — Sent Broadcasts Report</h1>
            <div class="report-meta">
              <span><strong>Generated:</strong> ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              <span>•</span>
              <span><strong>Total Broadcast Groups:</strong> ${list.length}</span>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Message Content</th>
                <th style="text-align: center;">Recipients</th>
                <th style="text-align: center;">Read</th>
                <th style="text-align: center;">Unread</th>
                <th style="text-align: center;">Read Rate</th>
                <th>Sent At</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `;

    if (printWindow) {
      printWindow.document.write(docHtml);
      printWindow.document.close();
    } else {
      window.print();
    }
  };

  return (
    <div className="admin-message-layout">
      {/* Header with Title & Live KPI Pills */}
      <div className="message-page-header">
        <div className="message-header-title-group">
          <h1>
            <MailPlus size={24} style={{ color: 'var(--primary-teal)' }} />
            Client Message Center
          </h1>
          <p>
            Compose direct messages &amp; announcements to clients and review read status in real-time.
          </p>
        </div>

        <div className="message-stats-strip">
          <div className="message-stat-pill">
            <Send size={14} style={{ color: 'var(--primary-teal)' }} />
            <span>Total Broadcasts: <strong>{messages?.total ?? 0}</strong></span>
          </div>
          <div className="message-stat-pill">
            <Users size={14} style={{ color: '#0ea5e9' }} />
            <span>Active Clients: <strong>{recipients.length}</strong></span>
          </div>
        </div>
      </div>

      {/* Grid: Compose on Left (if permitted), History on Right */}
      <div className="admin-message-grid" style={!canSend ? { gridTemplateColumns: '1fr' } : undefined}>
        {/* COMPOSE FORM CARD */}
        {canSend && (
          <form className="upzet-card message-compose-card" onSubmit={submitMessage}>
          <div className="compose-section-header">
            <div className="compose-icon-wrap">
              <Send size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Compose Message</h3>
              <p className="card-subtitle" style={{ margin: '2px 0 0', fontSize: 12 }}>
                Broadcast an official message to your clients
              </p>
            </div>
          </div>

          {/* Target Audience tab - Commented out as requested, replaced with Main Services targeting below */}
          {/*
          <div style={{ marginTop: 14 }}>
            <div className="form-label-row">
              <span className="form-label-title">
                <Users size={14} style={{ color: 'var(--text-muted)' }} />
                Target Audience <span className="req-star">*</span>
              </span>
            </div>

            <div className="audience-selector-grid">
              <button
                type="button"
                className={`audience-option-card ${audience === 'all' ? 'active' : ''}`}
                onClick={() => setAudience('all')}
              >
                <div className="audience-option-title">
                  <Users size={15} style={{ color: audience === 'all' ? 'var(--primary-teal)' : 'var(--text-muted)' }} />
                  All Active Clients
                </div>
                <div className="audience-option-desc">
                  Broadcast to all active accounts ({recipients.length || 'all'} clients)
                </div>
              </button>

              <button
                type="button"
                className={`audience-option-card ${audience === 'selected' ? 'active' : ''}`}
                onClick={() => setAudience('selected')}
              >
                <div className="audience-option-title">
                  <UserCheck size={15} style={{ color: audience === 'selected' ? 'var(--primary-teal)' : 'var(--text-muted)' }} />
                  Specific Clients
                </div>
                <div className="audience-option-desc">
                  {selectedUsers.length > 0
                    ? `${selectedUsers.length} client(s) chosen`
                    : 'Pick individual recipients'}
                </div>
              </button>
            </div>
          </div>

          {audience === 'selected' && (
            <div className="client-selector-card">
              <div className="client-selector-header">
                <div className="client-selector-search">
                  <Search size={13} className="search-icon" />
                  <input
                    type="text"
                    placeholder="Filter clients by name / email…"
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                  />
                  {clientSearch && (
                    <X
                      size={12}
                      className="clear-icon"
                      onClick={() => setClientSearch('')}
                    />
                  )}
                </div>
                <div className="client-selector-actions">
                  <button
                    type="button"
                    className="client-selector-btn"
                    onClick={handleSelectAllFiltered}
                    title="Select all currently filtered clients"
                  >
                    Select All
                  </button>
                  {selectedUsers.length > 0 && (
                    <button
                      type="button"
                      className="client-selector-btn"
                      onClick={handleDeselectAll}
                      title="Clear all selections"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="client-list-scroll">
                {filteredRecipients.length === 0 ? (
                  <div style={{ padding: '24px 12px', textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
                    No active clients matched &quot;{clientSearch}&quot;
                  </div>
                ) : (
                  filteredRecipients.map(user => {
                    const isSelected = selectedUsers.includes(user.id);
                    return (
                      <div
                        key={user.id}
                        className={`client-select-item ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleToggleRecipient(user.id)}
                      >
                        <input
                          type="checkbox"
                          className="client-checkbox"
                          checked={isSelected}
                          onChange={() => {}}
                        />
                        <div className="client-avatar-mini">
                          {initials(user.name)}
                        </div>
                        <div className="client-item-info">
                          <div className="client-item-name">{user.name}</div>
                          <div className="client-item-email">{user.email}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
          */}

          {/* MAIN SERVICES TARGETING SECTION (Multi-Select as requested) */}
          <div style={{ marginTop: 14 }}>
            <div className="form-label-row">
              <span className="form-label-title" style={{ display: 'flex', alignItems: 'center', gap: '7px', fontSize: '14.5px', fontWeight: 600 }}>
                <PackageCheck size={16} style={{ color: '#10b981' }} />
                Target Main Services (Multi-Select) <span className="req-star">*</span>
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={handleSelectAllServices}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    borderRadius: '4px',
                    padding: '2px 8px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    color: 'var(--text-main, #334155)',
                    fontWeight: 600,
                  }}
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={handleDeselectAllServices}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    borderRadius: '4px',
                    padding: '2px 8px',
                    fontSize: '11px',
                    cursor: 'pointer',
                    color: 'var(--text-muted, #64748b)',
                    fontWeight: 600,
                  }}
                >
                  Clear All
                </button>
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: '10px',
                marginTop: '8px',
                maxHeight: '300px',
                overflowY: 'auto',
                padding: '2px',
              }}
            >
              {servicesLoading ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  Loading available services…
                </div>
              ) : services.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
                  No active services with pricing found. Please configure pricing in Service Pricing module.
                </div>
              ) : (
                services.map(srv => {
                  const isChosen = selectedServiceIds.includes(srv.id);
                  return (
                    <div
                      key={srv.id}
                      onClick={() => handleToggleService(srv.id)}
                      style={{
                        borderRadius: '8px',
                        border: isChosen ? '1.5px solid #10b981' : '1px solid var(--border-color, #e2e8f0)',
                        background: isChosen ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-card, #ffffff)',
                        boxShadow: isChosen ? '0 1px 4px rgba(16, 185, 129, 0.15)' : 'none',
                        padding: '10px 14px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        minHeight: '42px',
                      }}
                    >
                      <div
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '4px',
                          border: isChosen ? '2px solid #10b981' : '2px solid #cbd5e1',
                          background: isChosen ? '#10b981' : '#ffffff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#ffffff',
                          flexShrink: 0,
                        }}
                      >
                        {isChosen && <Check size={12} strokeWidth={3} />}
                      </div>

                      <span
                        style={{
                          fontSize: '13.5px',
                          fontWeight: isChosen ? 700 : 500,
                          color: isChosen ? '#065f46' : 'var(--text-main, #1e293b)',
                          lineHeight: 1.3,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {srv.name}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Message Body Textarea */}
          <div className="msg-form-field" style={{ marginTop: '22px' }}>
            <div className="form-label-row" style={{ marginBottom: '8px' }}>
              <label htmlFor="message-content-textarea" className="form-label-title" style={{ fontSize: '14.5px', fontWeight: 600, gap: '7px' }}>
                <FileText size={16} style={{ color: 'var(--text-muted)' }} />
                Message Content <span className="req-star">*</span>
              </label>
              <span className="form-counter">{message.length} / 10,000</span>
            </div>
            <textarea
              id="message-content-textarea"
              className="form-textarea-styled"
              required
              rows={7}
              maxLength={10000}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Type your official announcement or advisory message for subscribed clients here…"
            />
          </div>

          {/* Action Buttons */}
          <div className="broadcast-form-actions">
            {message && (
              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={handleResetForm}
                disabled={sending}
              >
                <RotateCcw size={14} /> Clear Form
              </button>
            )}
            <button
              type="submit"
              className="upzet-btn-primary"
              disabled={sending || selectedServiceIds.length === 0}
            >
              {sending ? (
                <>
                  <Clock size={15} className="spin-icon" /> Sending Broadcast…
                </>
              ) : (
                <>
                  <Send size={15} /> Send Broadcast Now
                </>
              )}
            </button>
          </div>
        </form>
        )}

        {/* SENT MESSAGES HISTORY TABLE CARD */}
        <div className="upzet-card message-history-card">
          <div className="history-card-header">
            <div className="history-title-wrap">
              <h3>Sent Broadcasts</h3>
              <span className="history-count-badge">
                {messages?.total ?? 0} Total
              </span>
            </div>

            <div className="history-header-actions">
              {/* Filter Tabs */}
              <div className="broadcast-filter-tabs">
                <button
                  type="button"
                  className={`broadcast-tab-btn ${statusFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('all')}
                >
                  All ({messages?.data?.length ?? 0})
                </button>
                <button
                  type="button"
                  className={`broadcast-tab-btn ${statusFilter === 'read' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('read')}
                >
                  100% Read
                </button>
                <button
                  type="button"
                  className={`broadcast-tab-btn ${statusFilter === 'unread' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('unread')}
                >
                  Pending / Unread
                </button>
              </div>

              {/* Export buttons */}
              <div className="client-messages-actions">
                <button
                  type="button"
                  className="btn-export btn-export-excel"
                  onClick={handleExportExcel}
                  title="Download as Excel"
                >
                  Excel
                </button>
                <button
                  type="button"
                  className="btn-export btn-export-csv"
                  onClick={handleExportCsv}
                  title="Download as CSV"
                >
                  CSV
                </button>
                <button
                  type="button"
                  className="btn-export btn-export-pdf"
                  onClick={handleExportPdf}
                  title="Print or Save as PDF"
                >
                  PDF
                </button>
              </div>

              <div className="history-search-input">
                <Search size={14} className="search-icon" />
                <input
                  type="text"
                  placeholder="Search broadcasts…"
                  value={search}
                  onChange={e => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                {search && (
                  <X
                    size={13}
                    className="clear-icon"
                    onClick={() => {
                      setSearch('');
                      setPage(1);
                    }}
                  />
                )}
              </div>

              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={handleRefresh}
                title="Refresh broadcasts list"
                style={{ padding: '7px 11px' }}
              >
                <RefreshCw size={14} className={refreshing ? 'spin-icon' : ''} />
              </button>
            </div>
          </div>

          {/* Broadcast Table */}
          <MessageTable
            rows={displayedRows}
            loading={loading}
            onView={msg => setViewingMessage(msg)}
            onUploadAttachment={handleUploadAttachment}
            onDeleteAttachment={handleDeleteAttachment}
          />

          {/* Pagination Footer */}
          {messages && messages.total > 0 && (
            <div className="upzet-table-footer" style={{ marginTop: 12 }}>
              <div>
                Showing{' '}
                <strong>
                  {messages.from ?? 1}–{messages.to ?? messages.data.length}
                </strong>{' '}
                of <strong>{messages.total}</strong> broadcasts
              </div>

              <div className="pagination-controls">
                <label>
                  <span>Per page:</span>
                  <select
                    value={perPage}
                    onChange={e => {
                      setPerPage(Number(e.target.value));
                      setPage(1);
                    }}
                  >
                    <option value={10}>10</option>
                    <option value={15}>15</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </label>

                <button
                  type="button"
                  className="pagination-btn"
                  disabled={page <= 1}
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  title="Previous Page"
                >
                  <ChevronLeft size={16} />
                </button>

                <span className="pagination-page-info">
                  {page} / {Math.max(1, messages.last_page)}
                </span>

                <button
                  type="button"
                  className="pagination-btn"
                  disabled={page >= messages.last_page}
                  onClick={() => setPage(p => Math.min(messages.last_page, p + 1))}
                  title="Next Page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Message Details Modal */}
      {viewingMessage && (
        <MessageDetailModal
          message={viewingMessage}
          onClose={() => setViewingMessage(null)}
          onUploadAttachment={handleUploadAttachment}
          onDeleteAttachment={handleDeleteAttachment}
        />
      )}
    </div>
  );
}
