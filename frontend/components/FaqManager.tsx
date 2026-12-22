'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  HelpCircle,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
  XCircle,
  MoreVertical,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import type { Faq, FaqList } from '@/lib/types';
import ShimmerTable from './ShimmerTable';

interface FaqManagerProps {
  reload?: number;
  onCreateClick: () => void;
  onEditClick: (faq: Faq) => void;
  onViewClick: (faq: Faq) => void;
}

export default function FaqManager({
  reload = 0,
  onCreateClick,
  onEditClick,
  onViewClick,
}: FaqManagerProps) {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [stats, setStats] = useState<{ total: number; active: number; inactive: number }>({
    total: 0,
    active: 0,
    inactive: 0,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [togglingId, setTogglingId] = useState<number | null>(null);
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

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [fromRecord, setFromRecord] = useState<number | null>(null);
  const [toRecord, setToRecord] = useState<number | null>(null);

  const fetchFaqs = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (statusFilter) q.set('status', statusFilter);
      q.set('page', String(page));
      q.set('per_page', String(perPage));
      q.set('sort_by', 'order');
      q.set('sort_dir', 'asc');

      const res = await api<FaqList>(`/faqs?${q.toString()}`);
      setFaqs(res.data || []);
      setTotalPages(res.meta?.last_page || 1);
      setTotalRecords(res.meta?.total || 0);
      setFromRecord(res.meta?.from ?? ((page - 1) * perPage + 1));
      setToRecord(res.meta?.to ?? Math.min(page * perPage, res.meta?.total || 0));
      if (res.stats) {
        setStats({
          total: res.stats.total ?? 0,
          active: res.stats.active ?? 0,
          inactive: res.stats.inactive ?? 0,
        });
      }
    } catch (err) {
      const msg = errorMessage(err);
      setLoadError(msg);
      void toast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, page, perPage]);

  useEffect(() => {
    void fetchFaqs();
  }, [fetchFaqs, reload]);

  const handleToggleStatus = async (faq: Faq) => {
    const isCurrentlyActive = faq.status === 'active';
    const nextStatus = isCurrentlyActive ? 'inactive' : 'active';
    setTogglingId(faq.id);
    try {
      await api(`/faqs/${faq.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      void toast(`FAQ status updated to ${nextStatus}.`);
      void fetchFaqs();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (faq: Faq) => {
    const confirmed = await confirmDelete(
      'Delete FAQ?',
      `Are you sure you want to permanently delete this FAQ: "${faq.question}"?`
    );
    if (!confirmed) return;

    try {
      await api(`/faqs/${faq.id}`, { method: 'DELETE' });
      void toast('FAQ deleted successfully.');
      void fetchFaqs();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  };

  const renderPaginationButtons = () => {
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
    return pages.map((num) => (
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
  };

  return (
    <div className="upzet-users-view">
      {/* 1. TOP METRICS ROW */}
      <div className="upzet-metrics-row">
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === '' ? 'active-blue' : ''}`}
          onClick={() => {
            setStatusFilter('');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle blue">
            <HelpCircle size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total FAQs</span>
            <strong className="metric-value">{stats.total.toLocaleString()}</strong>
            <small className="text-muted">Questions & answers</small>
          </div>
        </div>

        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'active' ? 'active-green' : ''}`}
          onClick={() => {
            setStatusFilter('active');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle green">
            <CheckCircle2 size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Active / Live</span>
            <strong className="metric-value">{stats.active.toLocaleString()}</strong>
            <small className="text-muted">Visible on website</small>
          </div>
        </div>

        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'inactive' ? 'active-orange' : ''}`}
          onClick={() => {
            setStatusFilter('inactive');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle orange">
            <Clock size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Inactive / Hidden</span>
            <strong className="metric-value">{stats.inactive.toLocaleString()}</strong>
            <small className="text-muted">Hidden from public view</small>
          </div>
        </div>
      </div>

      {/* 2. DIRECTORY CARD */}
      <div className="upzet-card gridjs-table-card">
        {/* Header Bar */}
        <div className="card-header-flex">
          <div>
            <h3>FAQ Directory</h3>
          </div>
          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void fetchFaqs()}
              disabled={loading}
              title="Refresh table"
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={onCreateClick}
            >
              <Plus size={16} />
              <span>Add FAQ</span>
            </button>
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="upzet-table-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search question or answer…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="flex-toolbar-right">
            <select
              className="upzet-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <div className="per-page-selector">
              <span className="per-page-label">Show:</span>
              <select
                className="upzet-select-sm"
                value={perPage}
                onChange={(e) => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3. TABLE */}
        <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={loading}>
          <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '85px' }}>
                  <div className="gridjs-th-content">
                    <span>Order</span>
                  </div>
                </th>
                <th style={{ width: '40%' }}>
                  <div className="gridjs-th-content">
                    <span>Question</span>
                  </div>
                </th>
                <th style={{ width: '30%' }}>
                  <div className="gridjs-th-content">
                    <span>Answer Preview</span>
                  </div>
                </th>
                <th style={{ width: '15%', minWidth: '110px' }}>
                  <div className="gridjs-th-content">
                    <span>Status</span>
                  </div>
                </th>
                <th style={{ width: '110px', minWidth: '110px', textAlign: 'right', paddingRight: '16px' }}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <ShimmerTable rowCount={Math.min(perPage, 5)} />
              ) : loadError ? (
                <tr>
                  <td colSpan={5}>
                    <div className="upzet-empty-cell error">
                      <XCircle size={32} className="text-danger" />
                      <p>{loadError}</p>
                      <button className="upzet-btn-secondary" onClick={() => void fetchFaqs()}>
                        Try again
                      </button>
                    </div>
                  </td>
                </tr>
              ) : faqs.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="upzet-empty-cell">
                      <HelpCircle size={32} className="text-muted" />
                      <p>No FAQs found matching your criteria.</p>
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
                faqs.map((faq) => {
                  const isActive = faq.status === 'active';

                  return (
                    <tr key={faq.id} className="gridjs-table-row">
                      {/* Order Number */}
                      <td>
                        <span
                          className="badge-pill-soft blue font-mono"
                          style={{
                            fontWeight: 700,
                            fontSize: '13px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            minWidth: '32px',
                            padding: '3px 8px',
                          }}
                          title={`Display Priority: #${faq.order}`}
                        >
                          #{faq.order}
                        </span>
                      </td>

                      {/* Question */}
                      <td>
                        <div
                          className="user-table-cell"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                          onClick={() => onViewClick(faq)}
                        >
                          <span
                            className="avatar-xs"
                            style={{
                              background: '#eff6ff',
                              color: '#2563eb',
                              fontSize: 13,
                              fontWeight: 700,
                              flexShrink: 0,
                              width: 32,
                              height: 32,
                            }}
                          >
                            <HelpCircle size={15} />
                          </span>
                          <strong
                            className="user-name-title"
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              maxWidth: '420px',
                            }}
                            title={faq.question}
                          >
                            {faq.question}
                          </strong>
                        </div>
                      </td>

                      {/* Answer Preview */}
                      <td>
                        <span
                          className="text-muted text-xs"
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: 'block',
                            maxWidth: '350px',
                          }}
                          title={faq.answer}
                        >
                          {faq.answer}
                        </span>
                      </td>

                      {/* Status - Clickable Pill Button */}
                      <td style={{ whiteSpace: 'nowrap', paddingRight: '16px' }}>
                        <button
                          type="button"
                          disabled={togglingId === faq.id}
                          onClick={() => void handleToggleStatus(faq)}
                          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                          title="Click to toggle status"
                        >
                          <span className={`status-pill ${isActive ? 'active' : 'inactive'}`}>
                            <span className={`status-dot ${isActive ? 'active' : 'inactive'}`} />
                            <span className="capitalize">{isActive ? 'Active' : 'Inactive'}</span>
                          </span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap', paddingLeft: '24px', paddingRight: '16px' }}>
                        <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="action-icon-btn"
                            title="FAQ Actions"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMenu(activeMenu === faq.id ? null : faq.id);
                            }}
                          >
                            <MoreVertical size={16} />
                          </button>

                          {activeMenu === faq.id && (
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
                                textAlign: 'left',
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                className="dropdown-menu-item"
                                onClick={() => {
                                  setActiveMenu(null);
                                  onViewClick(faq);
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  width: '100%',
                                  padding: '7px 10px',
                                  borderRadius: '6px',
                                }}
                              >
                                <Eye size={14} />
                                <span>View Details</span>
                              </button>

                              <button
                                type="button"
                                className="dropdown-menu-item"
                                onClick={() => {
                                  setActiveMenu(null);
                                  onEditClick(faq);
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  width: '100%',
                                  padding: '7px 10px',
                                  borderRadius: '6px',
                                }}
                              >
                                <Pencil size={14} />
                                <span>Edit</span>
                              </button>

                              <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />

                              <button
                                type="button"
                                className="dropdown-menu-item text-danger"
                                onClick={() => {
                                  setActiveMenu(null);
                                  void handleDelete(faq);
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '8px',
                                  width: '100%',
                                  padding: '7px 10px',
                                  borderRadius: '6px',
                                  color: '#ef4444',
                                }}
                              >
                                <Trash2 size={14} />
                                <span>Delete</span>
                              </button>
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

        {/* 4. FOOTER PAGINATION (Standard Grid.js style matching Users & Legal Pages) */}
        {totalRecords > 0 && (
          <div className="gridjs-footer-pagination">
            <div className="gridjs-results-summary">
              Showing <strong>{fromRecord ?? 1}</strong> to <strong>{toRecord ?? totalRecords}</strong> of{' '}
              <strong>{totalRecords}</strong> results
            </div>

            <div className="gridjs-pagination-controls">
              <button
                type="button"
                className="gridjs-nav-btn"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>

              {renderPaginationButtons()}

              <button
                type="button"
                className="gridjs-nav-btn"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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
