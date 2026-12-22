'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  RefreshCw,
  Plus,
  Eye,
  Pencil,
  Check,
  X,
  AlertTriangle,
  FileSpreadsheet,
  MoreVertical,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { MitcProfile, MitcProfileList, MitcSortBy, SortDir } from '@/lib/types';
import ShimmerTable from './ShimmerTable';

const REJECT_PRESETS = [
  'Signature specimen blurry / illegible',
  'PAN card mismatch / invalid PAN details',
  'Applicant name mismatch with official records',
  'Incomplete or inaccurate residential address',
  'Declaration terms conflict / incomplete',
];

interface MitcManagerProps {
  reload?: number;
  onCreateClick: () => void;
  onEditClick: (profile: MitcProfile) => void;
  onViewClick: (profile: MitcProfile) => void;
  canCreate?: boolean;
  canEdit?: boolean;
  canShow?: boolean;
}

export default function MitcManager({
  reload = 0,
  onCreateClick,
  onEditClick,
  onViewClick,
  canCreate = true,
  canEdit = true,
  canShow = true,
}: MitcManagerProps) {
  const [profiles, setProfiles] = useState<MitcProfile[]>([]);
  const [stats, setStats] = useState<{ total: number; pending: number; verified: number; rejected: number }>({
    total: 0,
    pending: 0,
    verified: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionBusyId, setActionBusyId] = useState<number | null>(null);
  const [activeMenu, setActiveMenu] = useState<string | number | null>(null);

  useEffect(() => {
    function handleDocClick() {
      setActiveMenu(null);
    }
    if (activeMenu) {
      window.addEventListener('click', handleDocClick);
      return () => window.removeEventListener('click', handleDocClick);
    }
  }, [activeMenu]);

  // Rejection Modal State
  const [rejectTarget, setRejectTarget] = useState<MitcProfile | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [rejectError, setRejectError] = useState('');

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [fromRecord, setFromRecord] = useState<number | null>(null);
  const [toRecord, setToRecord] = useState<number | null>(null);

  // Sorting
  const [sortBy, setSortBy] = useState<MitcSortBy>('id');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const fetchProfiles = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (statusFilter) q.set('verification_status', statusFilter);
      q.set('page', String(page));
      q.set('per_page', String(perPage));
      q.set('sort_by', sortBy);
      q.set('sort_dir', sortDir);

      const res = await api<MitcProfileList>(`/mitc-profiles?${q.toString()}`);
      setProfiles(res.data || []);
      setTotalPages(res.meta?.last_page || 1);
      setTotalRecords(res.meta?.total || 0);
      setFromRecord(res.meta?.from || null);
      setToRecord(res.meta?.to || null);

      if (res.stats) {
        setStats(res.stats);
      }
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, perPage, sortBy, sortDir]);

  useEffect(() => {
    void fetchProfiles();
  }, [fetchProfiles, reload]);

  // Direct 1-Click Accept ("accept seedhe ho jayega")
  async function handleQuickAccept(profile: MitcProfile) {
    setActionBusyId(profile.id);
    try {
      await api(`/mitc-profiles/${profile.id}/accept`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin_remarks: 'Accepted directly by administrator' }),
      });
      void toast(`MITC Profile for ${profile.full_name} accepted and verified.`);
      void fetchProfiles();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setActionBusyId(null);
    }
  }

  // Reject with Mandatory Reason ("agar reject krega to uska reason dega same jese ki kyc mai chalta hai")
  async function handleRejectSubmit() {
    if (!rejectTarget) return;
    if (!rejectionReason.trim()) {
      setRejectError('Please specify a rejection reason.');
      return;
    }
    setActionBusyId(rejectTarget.id);
    setRejectError('');
    try {
      await api(`/mitc-profiles/${rejectTarget.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rejection_reason: rejectionReason.trim(),
          admin_remarks: adminRemarks.trim() || null,
        }),
      });
      void toast(`MITC Profile for ${rejectTarget.full_name} rejected with stated reason.`);
      setRejectTarget(null);
      setRejectionReason('');
      setAdminRemarks('');
      void fetchProfiles();
    } catch (err) {
      setRejectError(errorMessage(err));
    } finally {
      setActionBusyId(null);
    }
  }

  function handleSort(column: MitcSortBy) {
    if (sortBy === column) {
      setSortDir(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
    setPage(1);
  }

  function handleViewAgreementPdf(profile: MitcProfile) {
    const baseUrl = profile.agreement_pdf_url || `/api/admin/mitc-profiles/${profile.uuid || profile.id}/agreement-pdf`;
    const url = baseUrl.includes('?') ? `${baseUrl}&preview=1` : `${baseUrl}?preview=1`;
    window.open(url, '_blank');
  }

  return (
    <div className="upzet-users-view">
      {/* 4 Stats Metrics Cards (Matching KYC) */}
      <div className="upzet-metrics-row">
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === '' ? 'active-blue' : ''}`}
          onClick={() => {
            setStatusFilter('');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle blue">
            <FileSpreadsheet size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total MITC Profiles</span>
            <strong className="metric-value">{stats.total.toLocaleString()}</strong>
            <small className="text-muted">Registered agreements</small>
          </div>
        </div>

        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'pending' ? 'active-orange' : ''}`}
          onClick={() => {
            setStatusFilter('pending');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle orange">
            <Clock size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Pending Verification</span>
            <strong className="metric-value">{stats.pending.toLocaleString()}</strong>
            <small className="text-muted">Awaiting compliance review</small>
          </div>
        </div>

        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'verified' ? 'active-green' : ''}`}
          onClick={() => {
            setStatusFilter('verified');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle green">
            <CheckCircle2 size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Verified Agreements</span>
            <strong className="metric-value">{stats.verified.toLocaleString()}</strong>
            <small className="text-muted">Approved &amp; verified</small>
          </div>
        </div>

        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'rejected' ? 'active-red' : ''}`}
          onClick={() => {
            setStatusFilter('rejected');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle red">
            <XCircle size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Rejected Profiles</span>
            <strong className="metric-value">{stats.rejected.toLocaleString()}</strong>
            <small className="text-muted">Requires client revision</small>
          </div>
        </div>
      </div>

      {/* Directory Card */}
      <div className="upzet-card gridjs-table-card">
        <div className="card-header-flex">
          <div>
            <h3>MITC Profile Directory</h3>
          </div>
          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => fetchProfiles()}
              disabled={loading}
              title="Refresh table"
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
            {/* <button
              type="button"
              className="upzet-btn-primary"
              onClick={onCreateClick}
            >
              <Plus size={16} />
              <span>Add MITC Profile</span>
            </button> */}
          </div>
        </div>

        {/* Toolbar */}
        <div className="upzet-table-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search by client name, email, PAN, mobile…"
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="flex-toolbar-right">
            <select
              className="upzet-select"
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>

            <div className="per-page-selector">
              <span className="per-page-label">Show:</span>
              <select
                className="upzet-select-sm"
                value={perPage}
                onChange={e => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value="5">5</option>
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grid.js Table */}
        <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={loading}>
          <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '60px' }}>S.No</th>
                <th style={{ width: '28%' }}>
                  <button
                    type="button"
                    className="gridjs-th-sort"
                    onClick={() => handleSort('full_name')}
                  >
                    <span>Client / Applicant</span>
                  </button>
                </th>
                <th style={{ width: '18%' }}>
                  <button
                    type="button"
                    className="gridjs-th-sort"
                    onClick={() => handleSort('pan_number')}
                  >
                    <span>PAN Number</span>
                  </button>
                </th>
                <th style={{ width: '20%' }}>Agreement</th>
                <th style={{ width: '15%' }}>
                  <button
                    type="button"
                    className="gridjs-th-sort"
                    onClick={() => handleSort('verification_status')}
                  >
                    <span>Status</span>
                  </button>
                </th>
                <th className="text-right" style={{ width: '110px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <ShimmerTable rowCount={Math.min(perPage, 5)} />
              ) : loadError ? (
                <tr>
                  <td colSpan={6}>
                    <div className="upzet-empty-cell">
                      <p className="text-danger">{loadError}</p>
                      <button className="upzet-btn-secondary" onClick={() => fetchProfiles()}>
                        Try Again
                      </button>
                    </div>
                  </td>
                </tr>
              ) : profiles.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="upzet-empty-cell">
                      <FileSpreadsheet size={32} className="text-muted" />
                      <p>No MITC profiles found matching your search.</p>
                      <button
                        className="upzet-btn-secondary"
                        onClick={() => {
                          setSearch('');
                          setStatusFilter('');
                          setPage(1);
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                profiles.map((item, idx) => (
                  <tr key={item.uuid} className="gridjs-table-row">
                    <td>{(page - 1) * perPage + idx + 1}</td>
                    <td>
                      <div className="user-table-cell">
                        <span className="avatar-xs">
                          {item.full_name ? item.full_name.charAt(0).toUpperCase() : 'M'}
                        </span>
                        <div>
                          <strong className="user-name-title" style={{ color: 'var(--accent-blue)' }}>
                            {item.full_name}
                          </strong>
                          <small className="user-id-sub">
                            {item.email || item.mobile || (item.user?.email ?? '—')}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <code className="detail-code font-semibold">{item.pan_number || '—'}</code>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="upzet-btn-secondary"
                        onClick={() => handleViewAgreementPdf(item)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '12px',
                          padding: '5px 12px',
                          borderRadius: '6px',
                          fontWeight: 600,
                          color: 'var(--accent-blue, #2563eb)',
                          borderColor: 'rgba(37, 99, 235, 0.3)',
                          background: 'rgba(37, 99, 235, 0.05)',
                          cursor: 'pointer',
                        }}
                        title="View MITC Agreement in new tab"
                      >
                        <FileText size={13} />
                        <span>View</span>
                      </button>
                    </td>
                    <td>
                      <span className={`upzet-badge ${item.verification_status}`}>
                        <span className={`status-dot ${item.verification_status}`} />
                        <span className="capitalize">
                          {item.verification_status
                            ? item.verification_status.charAt(0).toUpperCase() + item.verification_status.slice(1)
                            : ''}
                        </span>
                      </span>
                    </td>
                    <td>
                      <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="action-icon-btn"
                          title="MITC Actions"
                          onClick={e => {
                            e.stopPropagation();
                            setActiveMenu(activeMenu === item.uuid ? null : item.uuid);
                          }}
                        >
                          <MoreVertical size={16} />
                        </button>

                        {activeMenu === item.uuid && (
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
                                  onViewClick(item);
                                }}
                              >
                                <Eye size={14} />
                                <span>View Details</span>
                              </button>
                            )}

                            {canEdit && (
                              <>
                                <button
                                  type="button"
                                  className="dropdown-menu-item"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    onEditClick(item);
                                  }}
                                >
                                  <Pencil size={14} />
                                  <span>Edit Agreement</span>
                                </button>

                                {item.verification_status !== 'verified' && (
                                  <button
                                    type="button"
                                    className="dropdown-menu-item"
                                    style={{ color: '#10b981' }}
                                    disabled={actionBusyId === item.id}
                                    onClick={() => {
                                      setActiveMenu(null);
                                      handleQuickAccept(item);
                                    }}
                                  >
                                    <Check size={14} style={{ color: '#10b981' }} />
                                    <span>Accept MITC</span>
                                  </button>
                                )}

                                {item.verification_status !== 'rejected' && (
                                  <button
                                    type="button"
                                    className="dropdown-menu-item text-danger"
                                    disabled={actionBusyId === item.id}
                                    onClick={() => {
                                      setActiveMenu(null);
                                      setRejectTarget(item);
                                      setRejectionReason(item.rejection_reason || '');
                                      setAdminRemarks(item.admin_remarks || '');
                                      setRejectError('');
                                    }}
                                  >
                                    <X size={14} />
                                    <span>Reject MITC</span>
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Pagination */}
        <div className="gridjs-footer-pagination">
          <div className="gridjs-results-summary">
            Showing <strong>{fromRecord ?? 0}</strong> to <strong>{toRecord ?? 0}</strong> of{' '}
            <strong>{totalRecords}</strong> results
          </div>

          <div className="gridjs-pagination-controls">
            <button
              type="button"
              className="gridjs-nav-btn"
              disabled={page <= 1 || loading}
              onClick={() => setPage(p => Math.max(1, p - 1))}
            >
              Previous
            </button>

            {(() => {
              const pages: number[] = [];
              const maxButtons = 5;
              let start = Math.max(1, page - 2);
              let end = Math.min(totalPages, start + maxButtons - 1);
              if (end - start < maxButtons - 1) {
                start = Math.max(1, end - maxButtons + 1);
              }
              for (let i = start; i <= end; i++) {
                pages.push(i);
              }
              return pages.map(num => (
                <button
                  key={num}
                  type="button"
                  className={`gridjs-page-num ${num === page ? 'active' : ''}`}
                  disabled={loading}
                  onClick={() => setPage(num)}
                >
                  {num}
                </button>
              ));
            })()}

            <button
              type="button"
              className="gridjs-nav-btn"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* MITC REJECTION REASON MODAL (Matching KYC Rejection Flow) */}
      {rejectTarget && (
        <div
          className="upzet-modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={e => {
            if (e.target === e.currentTarget && actionBusyId !== rejectTarget.id) {
              setRejectTarget(null);
            }
          }}
        >
          <div
            className="upzet-card"
            style={{
              maxWidth: '560px',
              width: '100%',
              borderRadius: '14px',
              padding: '24px',
              background: 'var(--bg-card, #1e293b)',
              color: 'var(--text-main, #f8fafc)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.6)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
            }}
          >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '10px',
                    background: 'rgba(239, 68, 68, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ef4444',
                    flexShrink: 0,
                  }}
                >
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: 'var(--text-main, #f8fafc)' }}>
                    Reject MITC Agreement
                  </h4>
                  <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: 'var(--text-muted, #94a3b8)' }}>
                    {rejectTarget.full_name} • PAN: <strong style={{ color: '#f8fafc' }}>{rejectTarget.pan_number || 'N/A'}</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                disabled={actionBusyId === rejectTarget.id}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-muted, #94a3b8)',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '6px',
                }}
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            {/* Error banner if any */}
            {rejectError && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid #ef4444',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#fca5a5',
                  fontSize: '12.5px',
                  marginBottom: '16px',
                }}
              >
                {rejectError}
              </div>
            )}

            {/* Quick Reason Templates */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-muted, #94a3b8)', marginBottom: '8px' }}>
                Quick Reason Templates (Click to fill):
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {REJECT_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRejectionReason(preset);
                      setRejectError('');
                    }}
                    style={{
                      background: rejectionReason === preset ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                      border: rejectionReason === preset ? '1px solid #ef4444' : '1px solid rgba(255, 255, 255, 0.1)',
                      color: rejectionReason === preset ? '#fca5a5' : 'var(--text-muted, #cbd5e1)',
                      borderRadius: '6px',
                      padding: '5px 10px',
                      fontSize: '11.5px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Rejection Reason textarea (Required) */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-main, #f8fafc)', marginBottom: '6px' }}>
                Rejection Reason <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                rows={3}
                className="upzet-input"
                placeholder="State specific compliance reason for client notification…"
                value={rejectionReason}
                onChange={e => {
                  setRejectionReason(e.target.value);
                  if (rejectError) setRejectError('');
                }}
                style={{
                  width: '100%',
                  background: 'var(--bg-app, #0f172a)',
                  borderColor: rejectError ? '#ef4444' : 'var(--border-color, #334155)',
                  color: 'inherit',
                  borderRadius: '8px',
                  padding: '10px 12px',
                  fontSize: '13px',
                  resize: 'vertical',
                }}
              />
            </div>

            {/* Admin Remarks (Optional) */}
            <div style={{ marginBottom: '22px' }}>
              <label style={{ display: 'block', fontSize: '12.5px', fontWeight: 600, color: 'var(--text-muted, #94a3b8)', marginBottom: '6px' }}>
                Internal Admin Remarks <span style={{ fontSize: '11px', fontWeight: 400 }}>(Optional, internal only)</span>
              </label>
              <input
                type="text"
                className="upzet-input"
                placeholder="e.g., Contacted client on call; advised re-signing"
                value={adminRemarks}
                onChange={e => setAdminRemarks(e.target.value)}
                style={{
                  width: '100%',
                  background: 'var(--bg-app, #0f172a)',
                  borderColor: 'var(--border-color, #334155)',
                  color: 'inherit',
                  borderRadius: '8px',
                  padding: '8px 12px',
                  fontSize: '13px',
                }}
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                className="upzet-btn-secondary"
                disabled={actionBusyId === rejectTarget.id}
                onClick={() => setRejectTarget(null)}
                style={{ padding: '8px 16px', fontSize: '13px' }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="upzet-btn-primary"
                disabled={actionBusyId === rejectTarget.id || !rejectionReason.trim()}
                onClick={handleRejectSubmit}
                style={{
                  background: '#ef4444',
                  borderColor: '#ef4444',
                  padding: '8px 18px',
                  fontSize: '13px',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <X size={15} />
                <span>{actionBusyId === rejectTarget.id ? 'Rejecting Profile…' : 'Confirm Rejection'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
