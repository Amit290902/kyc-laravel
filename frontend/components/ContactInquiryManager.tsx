'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Mail,
  Search,
  RefreshCw,
  Eye,
  Trash2,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageSquare,
  Phone,
  Send,
  User as UserIcon,
  Inbox,
  Filter,
  MoreVertical,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import { formatDate } from '@/lib/format';
import type { ContactInquiry, ContactInquiryStatus, ContactInquiryList } from '@/lib/types';
import ShimmerTable from './ShimmerTable';

interface ContactInquiryManagerProps {
  onViewClick: (inquiry: ContactInquiry) => void;
  reload?: number;
  canShow?: boolean;
  canDelete?: boolean;
}

export default function ContactInquiryManager({
  onViewClick,
  reload = 0,
  canShow = true,
  canDelete = true,
}: ContactInquiryManagerProps) {
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [stats, setStats] = useState({ total: 0, new: 0, contacted: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContactInquiryStatus>('all');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ current_page: 1, last_page: 1, total: 0, from: null as number | null, to: null as number | null });
  const [activeMenu, setActiveMenu] = useState<number | null>(null);

  useEffect(() => {
    function handleDocClick() {
      setActiveMenu(null);
    }
    if (activeMenu) {
      window.addEventListener('click', handleDocClick);
      return () => window.removeEventListener('click', handleDocClick);
    }
  }, [activeMenu]);

  const loadInquiries = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.append('search', search.trim());
      if (statusFilter !== 'all') params.append('status', statusFilter);
      params.append('page', String(page));
      params.append('per_page', '15');
      params.append('sort_by', 'created_at');
      params.append('sort_dir', 'desc');

      const res = await api<ContactInquiryList>(`/contact-inquiries?${params.toString()}`);
      setInquiries(res.data);
      if (res.meta) {
        setMeta({
          current_page: res.meta.current_page,
          last_page: res.meta.last_page,
          total: res.meta.total,
          from: res.meta.from,
          to: res.meta.to,
        });
      }
      if (res.stats) {
        setStats(res.stats);
      }
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page]);

  useEffect(() => {
    void loadInquiries();
  }, [loadInquiries, reload]);

  async function handleDelete(inquiry: ContactInquiry) {
    const ok = await confirmDelete(
      `Delete Inquiry from "${inquiry.name}"?`,
      'This will permanently remove this customer inquiry message.'
    );
    if (!ok) return;

    try {
      await api(`/contact-inquiries/${inquiry.id}`, { method: 'DELETE' });
      void toast('Contact inquiry deleted successfully.');
      void loadInquiries();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  }

  function getStatusBadge(status: ContactInquiryStatus) {
    switch (status) {
      case 'new':
        return (
          <span className="upzet-badge blue" title="New Unread Inquiry">
            <span className="status-dot active" style={{ background: '#0284c7' }} />
            <span>New</span>
          </span>
        );
      case 'contacted':
        return (
          <span className="upzet-badge pending" title="Client Contacted">
            <span className="status-dot pending" />
            <span>Contacted</span>
          </span>
        );
      case 'resolved':
        return (
          <span className="upzet-badge active" title="Inquiry Resolved">
            <span className="status-dot active" />
            <span>Resolved</span>
          </span>
        );
      case 'spam':
        return (
          <span className="upzet-badge rejected" title="Marked as Spam">
            <span className="status-dot rejected" />
            <span>Spam</span>
          </span>
        );
      default:
        return (
          <span className="upzet-badge gray">
            <span className="capitalize">{status}</span>
          </span>
        );
    }
  }

  function cleanPhoneForWhatsApp(phone: string | null): string {
    if (!phone) return '';
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.length === 10) return `91${digits}`;
    return digits;
  }

  return (
    <div className="upzet-users-view">
      {/* 1. TOP METRICS ROW */}
      <div className="upzet-metrics-row">
        {/* Total Inquiries */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'all' ? 'active-blue' : ''}`}
          onClick={() => {
            setStatusFilter('all');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle blue">
            <Inbox size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Inquiries</span>
            <strong className="metric-value">{stats.total.toLocaleString()}</strong>
            <small className="text-muted">Website contact requests</small>
          </div>
        </div>

        {/* New Inquiries */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'new' ? 'active-blue' : ''}`}
          onClick={() => {
            setStatusFilter('new');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle blue">
            <AlertCircle size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">New Leads</span>
            <strong className="metric-value">{stats.new.toLocaleString()}</strong>
            <small className="text-muted">Awaiting initial follow-up</small>
          </div>
        </div>

        {/* Contacted */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'contacted' ? 'active-orange' : ''}`}
          onClick={() => {
            setStatusFilter('contacted');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle orange">
            <Clock size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Contacted</span>
            <strong className="metric-value">{stats.contacted.toLocaleString()}</strong>
            <small className="text-muted">In discussion with analyst</small>
          </div>
        </div>

        {/* Resolved */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'resolved' ? 'active-green' : ''}`}
          onClick={() => {
            setStatusFilter('resolved');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle green">
            <CheckCircle2 size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Resolved</span>
            <strong className="metric-value">{stats.resolved.toLocaleString()}</strong>
            <small className="text-muted">Closed / onboarded</small>
          </div>
        </div>
      </div>

      {/* 2. MAIN TABLE CARD */}
      <div className="upzet-card gridjs-table-card">
        {/* Card Header */}
        <div className="card-header-flex">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Mail size={22} className="text-teal-600" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Customer Inquiries</h2>
            </div>
            <p className="card-subtitle" style={{ marginTop: '4px' }}>
              Manage inquiries submitted from the website Contact page (&quot;Talk to an Analyst&quot;).
            </p>
          </div>

          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void loadInquiries()}
              disabled={loading}
              title="Refresh Inquiries"
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* 3. TOOLBAR WITH FILTERS */}
        <div className="upzet-table-toolbar">
          {/* Search */}
          <div className="search-input-box" style={{ maxWidth: '340px' }}>
            <Search size={16} />
            <input
              type="text"
              placeholder="Search name, email, phone, message…"
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="flex-toolbar-right">
            {/* Status Dropdown */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Filter size={15} className="text-muted" />
              <select
                className="upzet-select"
                value={statusFilter}
                onChange={e => {
                  setStatusFilter(e.target.value as 'all' | ContactInquiryStatus);
                  setPage(1);
                }}
              >
                <option value="all">All Statuses ({stats.total})</option>
                <option value="new">New ({stats.new})</option>
                <option value="contacted">Contacted ({stats.contacted})</option>
                <option value="resolved">Resolved ({stats.resolved})</option>
                <option value="spam">Spam</option>
              </select>
            </div>
          </div>
        </div>

        {/* 4. TABLE */}
        <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={loading}>
          <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '45px' }}>#</th>
                <th style={{ width: '22%' }}>Full Legal Name</th>
                <th style={{ width: '20%' }}>Email Address</th>
                <th style={{ width: '16%' }}>Mobile Number</th>
                <th style={{ width: '22%' }}>Inquiry Message</th>
                <th style={{ width: '10%' }}>Status</th>
                <th style={{ width: '12%' }}>Received At</th>
                <th className="text-right" style={{ width: '80px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <ShimmerTable rowCount={5} />
              ) : inquiries.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <MessageSquare size={36} className="text-muted" style={{ margin: '0 auto 12px' }} />
                    <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '6px' }}>No Inquiries Found</h3>
                    <p className="text-muted" style={{ fontSize: '13px', maxWidth: '420px', margin: '0 auto' }}>
                      {search || statusFilter !== 'all'
                        ? 'No inquiries match your current filters.'
                        : 'No inquiries have been received from the website contact page yet.'}
                    </p>
                  </td>
                </tr>
              ) : (
                inquiries.map((inquiry, idx) => {
                  const sNo = meta.from ? meta.from + idx : idx + 1;
                  const waNumber = cleanPhoneForWhatsApp(inquiry.phone);

                  return (
                    <tr key={inquiry.id} className="gridjs-table-row">
                      <td>{sNo}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '50%',
                              background: 'rgba(14, 165, 233, 0.1)',
                              color: '#0284c7',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '13px',
                              flexShrink: 0,
                            }}
                          >
                            {inquiry.name ? inquiry.name.charAt(0).toUpperCase() : <UserIcon size={14} />}
                          </div>
                          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <strong
                              className="user-name-title"
                              style={{ fontSize: '13.5px', cursor: canShow ? 'pointer' : 'default' }}
                              onClick={() => {
                                if (canShow) onViewClick(inquiry);
                              }}
                              title={inquiry.name}
                            >
                              {inquiry.name}
                            </strong>
                            <small className="text-muted" style={{ display: 'block', fontSize: '11px', marginTop: '1px' }}>
                              ID #{inquiry.id}
                            </small>
                          </div>
                        </div>
                      </td>
                      <td>
                        <a
                          href={`mailto:${inquiry.email}`}
                          style={{ color: 'var(--text-main)', fontSize: '13px', textDecoration: 'none' }}
                          title={`Email ${inquiry.email}`}
                        >
                          {inquiry.email}
                        </a>
                      </td>
                      <td>
                        {inquiry.phone ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <a
                              href={`tel:${inquiry.phone}`}
                              style={{ color: 'var(--text-main)', fontSize: '13px', textDecoration: 'none' }}
                            >
                              {inquiry.phone}
                            </a>
                            {waNumber && (
                              <a
                                href={`https://wa.me/${waNumber}`}
                                target="_blank"
                                rel="noreferrer"
                                title="Open WhatsApp chat"
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  padding: '2px 5px',
                                  borderRadius: '4px',
                                  background: 'rgba(16, 185, 129, 0.12)',
                                  color: '#059669',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  textDecoration: 'none',
                                }}
                              >
                                WA
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <div
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--text-muted)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            maxWidth: '100%',
                          }}
                          title={inquiry.message}
                        >
                          {inquiry.message}
                        </div>
                      </td>
                      <td>{getStatusBadge(inquiry.status)}</td>
                      <td>
                        <span style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                          {formatDate(inquiry.created_at)}
                        </span>
                      </td>
                      <td>
                        <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="action-icon-btn"
                            title="Inquiry Actions"
                            onClick={e => {
                              e.stopPropagation();
                              setActiveMenu(activeMenu === inquiry.id ? null : inquiry.id);
                            }}
                          >
                            <MoreVertical size={16} />
                          </button>

                          {activeMenu === inquiry.id && (
                            <div
                              className="upzet-dropdown"
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: '100%',
                                zIndex: 100,
                                minWidth: '150px',
                                boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                borderRadius: '8px',
                                padding: '6px',
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border-color)',
                              }}
                              onClick={e => e.stopPropagation()}
                            >
                              {canShow && (
                                <button
                                  type="button"
                                  className="dropdown-menu-item"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    onViewClick(inquiry);
                                  }}
                                >
                                  <Eye size={14} />
                                  <span>View Details</span>
                                </button>
                              )}
                              {canShow && canDelete && <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />}
                              {canDelete && (
                                <button
                                  type="button"
                                  className="dropdown-menu-item text-danger"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    void handleDelete(inquiry);
                                  }}
                                >
                                  <Trash2 size={14} />
                                  <span>Delete</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5. PAGINATION */}
        {meta.total > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 20px',
              borderTop: '1px solid var(--border-color)',
              fontSize: '13px',
              color: 'var(--text-muted)',
            }}
          >
            <div>
              Showing <strong>{meta.from ?? 0}</strong> to <strong>{meta.to ?? 0}</strong> of{' '}
              <strong>{meta.total}</strong> inquiries
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="upzet-btn-secondary"
                disabled={page <= 1 || loading}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                style={{ padding: '6px 12px', fontSize: '12.5px' }}
              >
                Previous
              </button>
              <button
                type="button"
                className="upzet-btn-secondary"
                disabled={page >= meta.last_page || loading}
                onClick={() => setPage(p => p + 1)}
                style={{ padding: '6px 12px', fontSize: '12.5px' }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
