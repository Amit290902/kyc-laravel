'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Receipt,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Eye,
  MoreVertical,
  Printer,
  FileText,
  AlertCircle,
  Check,
  X,
  RefreshCw,
  User as UserIcon,
  Calendar,
} from 'lucide-react';
import type { Invoice, InvoiceMetrics, InvoiceStatus } from '../lib/types';
import { toast } from '../lib/alerts';

interface InvoiceManagerProps {
  apiPrefix?: string;
}

function initials(name: string): string {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '—';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function InvoiceManager({ apiPrefix = '/api/admin' }: InvoiceManagerProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [metrics, setMetrics] = useState<InvoiceMetrics>({
    total: 0,
    pending: 0,
    approved: 0,
    cancelled: 0,
    total_revenue: 0,
    formatted_revenue: '₹0.00',
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);

  // 3-dot dropdown menu state
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);

  // Invoice Details Modal state
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [detailsLoading, setDetailsLoading] = useState<boolean>(false);
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [actionBusy, setActionBusy] = useState<boolean>(false);

  // Cancellation Modal state
  const [cancelModalOpen, setCancelModalOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>('');

  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Fetch invoices from API
  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'all') params.set('status', statusFilter);
      params.set('page', String(page));
      params.set('per_page', String(perPage));

      const res = await fetch(`${apiPrefix}/invoices?${params.toString()}`, {
        headers: {
          Accept: 'application/json',
        },
      });

      if (!res.ok) throw new Error('Failed to load invoices');
      const data = await res.json();

      if (data.success && data.data) {
        setInvoices(data.data.invoices || []);
        if (data.data.metrics) setMetrics(data.data.metrics);
        if (data.data.pagination) {
          setTotalPages(data.data.pagination.last_page || 1);
          setTotalCount(data.data.pagination.total || 0);
        }
      }
    } catch (err: any) {
      void toast(err.message || 'Error loading invoices', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, search, statusFilter, page, perPage]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // Close 3-dot menu on outside click
  useEffect(() => {
    function handleDocClick() {
      setActiveMenuId(null);
    }
    if (activeMenuId !== null) {
      window.addEventListener('click', handleDocClick);
      return () => window.removeEventListener('click', handleDocClick);
    }
  }, [activeMenuId]);

  // Open Invoice Details
  const handleOpenDetails = async (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setDetailsLoading(true);
    setPreviewHtml('');
    setActiveMenuId(null);

    try {
      const res = await fetch(`${apiPrefix}/invoices/${invoice.id}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Failed to load invoice details');
      const data = await res.json();
      if (data.success && data.data) {
        setSelectedInvoice(data.data.invoice);
        setPreviewHtml(data.data.html_preview || '');
      }
    } catch (err: any) {
      void toast(err.message || 'Error opening invoice details', 'error');
    } finally {
      setDetailsLoading(false);
    }
  };

  // Approve Invoice
  const handleApprove = async (invoiceId: number) => {
    setActionBusy(true);
    try {
      const res = await fetch(`${apiPrefix}/invoices/${invoiceId}/approve`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Approval failed');

      void toast(data.message || 'Invoice approved successfully!', 'success');

      // Update local invoice state
      if (selectedInvoice && selectedInvoice.id === invoiceId) {
        setSelectedInvoice({
          ...selectedInvoice,
          status: 'approved',
          approved_at: data.data?.approved_at || 'Just now',
          cancellation_reason: null,
        });
      }

      fetchInvoices();
    } catch (err: any) {
      void toast(err.message || 'Failed to approve invoice', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  // Open Cancel Modal
  const handleOpenCancelModal = () => {
    setCancelReason('');
    setCancelModalOpen(true);
  };

  // Submit Cancel Invoice
  const handleConfirmCancel = async () => {
    if (!selectedInvoice) return;
    if (!cancelReason.trim()) {
      void toast('Please enter a cancellation reason.', 'error');
      return;
    }

    setActionBusy(true);
    try {
      const res = await fetch(`${apiPrefix}/invoices/${selectedInvoice.id}/cancel`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reason: cancelReason.trim() }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Cancellation failed');

      void toast(data.message || 'Invoice has been cancelled.', 'success');
      setCancelModalOpen(false);

      if (selectedInvoice) {
        setSelectedInvoice({
          ...selectedInvoice,
          status: 'cancelled',
          cancellation_reason: cancelReason.trim(),
          cancelled_at: data.data?.cancelled_at || 'Just now',
        });
      }

      fetchInvoices();
    } catch (err: any) {
      void toast(err.message || 'Failed to cancel invoice', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  // Download PDF
  const handleDownloadPdf = (invoiceId: number, invoiceNum: string) => {
    const url = `${apiPrefix}/invoices/${invoiceId}/download-pdf`;
    window.open(url, '_blank');
  };

  // Print iframe
  const handlePrint = () => {
    if (iframeRef.current && iframeRef.current.contentWindow) {
      iframeRef.current.contentWindow.focus();
      iframeRef.current.contentWindow.print();
    }
  };

  const fromEntry = totalCount > 0 ? (page - 1) * perPage + 1 : 0;
  const toEntry = Math.min(page * perPage, totalCount);

  return (
    <div className="upzet-users-view">
      {/* 1. Metrics Cards Row (Matching Users / KYC / MITC UI pattern) */}
      <div className="upzet-metrics-row metrics-4-col">
        {/* Total Invoices */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'all' ? 'active-blue' : ''}`}
          onClick={() => {
            setStatusFilter('all');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle blue">
            <Receipt size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Invoices</span>
            <strong className="metric-value">{metrics.total.toLocaleString()}</strong>
            <small className="text-muted">All service invoices</small>
          </div>
        </div>

        {/* Pending Approval */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'pending' ? 'active-orange' : ''}`}
          onClick={() => {
            setStatusFilter('pending');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle orange">
            <Clock size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Pending Approval</span>
            <strong className="metric-value">{metrics.pending.toLocaleString()}</strong>
            <small className="text-muted">Awaiting review</small>
          </div>
        </div>

        {/* Approved Invoices */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'approved' ? 'active-green' : ''}`}
          onClick={() => {
            setStatusFilter('approved');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle green">
            <CheckCircle2 size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Approved Invoices</span>
            <strong className="metric-value">{metrics.approved.toLocaleString()}</strong>
            <small className="text-muted">Live in client portal</small>
          </div>
        </div>

        {/* Cancelled Invoices */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'cancelled' ? 'active-red' : ''}`}
          onClick={() => {
            setStatusFilter('cancelled');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle red">
            <XCircle size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Cancelled Invoices</span>
            <strong className="metric-value">{metrics.cancelled.toLocaleString()}</strong>
            <small className="text-muted">Revoked with reasons</small>
          </div>
        </div>
      </div>

      {/* 2. Grid.js Style Directory Card (Identical structure to Users/KYC) */}
      <div className="upzet-card gridjs-table-card">
        <div className="card-header-flex">
          <div>
            <h3>Invoice Directory</h3>
          </div>
          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => fetchInvoices()}
              disabled={loading}
              title="Refresh table"
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="upzet-table-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search invoice #, client, service..."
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
              <option value="all">All Statuses</option>
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="cancelled">Cancelled</option>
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
                <option value="10">10</option>
                <option value="25">25</option>
                <option value="50">50</option>
              </select>
            </div>
          </div>
        </div>

        {/* Grid.js Style Table Container */}
        <div
          className="upzet-table-scroll gridjs-table-wrapper"
          aria-busy={loading}
          style={{ minHeight: '260px', paddingBottom: activeMenuId !== null ? '90px' : '10px' }}
        >
          <table className="upzet-table gridjs-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '18%' }}>Invoice No</th>
                <th style={{ width: '30%' }}>Client</th>
                <th style={{ width: '20%' }}>Validity Period</th>
                <th style={{ width: '16%' }}>Total Amount</th>
                <th style={{ width: '16%' }}>Status</th>
                <th className="text-right" style={{ width: '80px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>
                    <div className="upzet-empty-cell">
                      <RefreshCw size={24} className="rotating text-muted" />
                      <p>Loading invoices...</p>
                    </div>
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="upzet-empty-cell">
                      <Receipt size={32} className="text-muted" />
                      <p>No invoices found matching your criteria.</p>
                      <button
                        className="upzet-btn-secondary"
                        onClick={() => {
                          setSearch('');
                          setStatusFilter('all');
                          setPage(1);
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="gridjs-table-row">
                    {/* Invoice No */}
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <code className="detail-code font-semibold">{inv.invoice_number}</code>
                        <small className="text-muted" style={{ fontSize: '11px' }}>
                          {inv.created_at || 'Recently'}
                        </small>
                      </div>
                    </td>

                    {/* Client */}
                    <td>
                      <div className="user-table-cell">
                        <span className="avatar-xs">
                          {initials(inv.client_name || 'Client')}
                        </span>
                        <div>
                          <strong className="user-name-title" style={{ color: 'var(--accent-blue)' }}>
                            {inv.client_name}
                          </strong>
                          <small className="user-id-sub">
                            {inv.client_phone !== '-' ? inv.client_phone : inv.client_email}
                          </small>
                        </div>
                      </div>
                    </td>

                    {/* Validity Period */}
                    <td>
                      <div style={{ fontSize: '12px' }}>
                        <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>
                          {inv.start_date || '—'}
                        </span>
                        <small className="text-muted" style={{ display: 'block', fontSize: '11px', marginTop: '2px' }}>
                          to {inv.end_date || 'Ongoing'}
                        </small>
                      </div>
                    </td>

                    {/* Total Amount */}
                    <td>
                      <strong style={{ fontSize: '13.5px', color: 'var(--text-main)', fontWeight: 700 }}>
                        {inv.formatted_amount || `₹${Number(inv.total_amount).toFixed(2)}`}
                      </strong>
                      <small className="text-muted" style={{ display: 'block', fontSize: '11px' }}>
                        Incl. 18% GST
                      </small>
                    </td>

                    {/* Status Badge */}
                    <td>
                      <span className={`upzet-badge ${inv.status}`}>
                        <span className={`status-dot ${inv.status}`} />
                        <span className="capitalize">{inv.status}</span>
                      </span>
                    </td>

                    {/* Actions Column */}
                    <td className="text-right">
                      <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                        {/* 3-Dot Dropdown */}
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                          <button
                            type="button"
                            className="action-icon-btn"
                            title="Actions"
                            onClick={(e) => {
                              e.stopPropagation();
                              e.nativeEvent.stopImmediatePropagation();
                              setActiveMenuId((prev) => (prev === inv.id ? null : inv.id));
                            }}
                          >
                            <MoreVertical size={16} />
                          </button>

                          {activeMenuId === inv.id && (
                            <div
                              className="upzet-dropdown"
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: '100%',
                                zIndex: 1000,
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
                                  setActiveMenuId(null);
                                  handleOpenDetails(inv);
                                }}
                              >
                                <Eye size={14} />
                                <span>Show</span>
                              </button>

                              <button
                                type="button"
                                className="dropdown-menu-item"
                                onClick={() => {
                                  setActiveMenuId(null);
                                  handleDownloadPdf(inv.id, inv.invoice_number);
                                }}
                              >
                                <Download size={14} />
                                <span>Download</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Grid.js Style Pagination Footer matching Reference */}
        <div className="gridjs-footer-pagination">
          <div className="gridjs-results-summary">
            Showing <strong>{fromEntry}</strong> to <strong>{toEntry}</strong> of <strong>{totalCount}</strong> results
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
            })()}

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
      </div>

      {/* =========================================================================
          3. INVOICE DETAILS MODAL (Theme-Consistent Split View)
         ========================================================================= */}
      {selectedInvoice && (
        <div
          className="msg-modal-overlay"
          onClick={() => setSelectedInvoice(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            className="upzet-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '1180px',
              height: '92vh',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '16px 22px',
                borderBottom: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--bg-app)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Receipt size={20} className="text-primary" />
                <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--text-main)' }}>
                  Invoice Details &bull; {selectedInvoice.invoice_number}
                </h3>
                <span className={`upzet-badge ${selectedInvoice.status}`}>
                  <span className={`status-dot ${selectedInvoice.status}`} />
                  <span className="capitalize">{selectedInvoice.status}</span>
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  className="upzet-btn-secondary"
                  onClick={handlePrint}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px' }}
                >
                  <Printer size={14} />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  className="upzet-btn-secondary"
                  onClick={() => handleDownloadPdf(selectedInvoice.id, selectedInvoice.invoice_number)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px' }}
                >
                  <Download size={14} />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  className="dialog-close-btn"
                  onClick={() => setSelectedInvoice(null)}
                  title="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Modal Body: Split view (Center preview + Right-side Action Panel) */}
            <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
              {/* Center / Left: Exact Formatted Invoice Preview */}
              <div
                style={{
                  flex: '1 1 70%',
                  background: 'var(--bg-app)',
                  padding: '20px',
                  overflowY: 'auto',
                  display: 'flex',
                  justifyContent: 'center',
                }}
              >
                {detailsLoading ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                    <RefreshCw size={24} className="rotating" style={{ marginRight: '8px' }} />
                    Loading invoice preview...
                  </div>
                ) : (
                  <iframe
                    ref={iframeRef}
                    srcDoc={previewHtml}
                    title="Invoice Preview"
                    style={{
                      width: '100%',
                      maxWidth: '850px',
                      minHeight: '850px',
                      border: '1px solid var(--border-color)',
                      borderRadius: '8px',
                      background: '#ffffff',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                    }}
                  />
                )}
              </div>

              {/* Right Side: Approval & Administrative Actions Panel */}
              <div
                style={{
                  flex: '0 0 340px',
                  borderLeft: '1px solid var(--border-color)',
                  background: 'var(--bg-card)',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  overflowY: 'auto',
                  gap: '16px',
                }}
              >
                {/* 1. Status Overview Card */}
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '8px',
                    background: 'var(--bg-app)',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '4px' }}>
                    Desk & Compliance Status
                  </div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', marginBottom: '6px' }}>
                    {selectedInvoice.status === 'approved'
                      ? 'Approved & Live'
                      : selectedInvoice.status === 'cancelled'
                      ? 'Invoice Cancelled'
                      : 'Pending Desk Approval'}
                  </div>
                  <p style={{ fontSize: '12px', margin: 0, color: 'var(--text-muted)', lineHeight: 1.45 }}>
                    {selectedInvoice.status === 'approved'
                      ? 'This invoice is verified and currently accessible for client viewing and PDF download in their portal.'
                      : selectedInvoice.status === 'cancelled'
                      ? `Cancelled on ${selectedInvoice.cancelled_at || 'record'}. Reason: "${selectedInvoice.cancellation_reason || 'N/A'}"`
                      : 'By default, this invoice is hidden from the client portal until an administrator reviews and approves it.'}
                  </p>
                </div>

                {/* 2. Client Quick Meta */}
                <div style={{ background: 'var(--bg-app)', padding: '14px', borderRadius: '8px', border: '1px solid var(--border-color)', fontSize: '12px' }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-main)', marginBottom: '8px', fontSize: '13px' }}>
                    Billed Client Details
                  </div>
                  <div style={{ marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Name:</span>{' '}
                    <strong style={{ color: 'var(--text-main)' }}>{selectedInvoice.client_name}</strong>
                  </div>
                  <div style={{ marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Email:</span>{' '}
                    <span style={{ color: 'var(--text-main)' }}>{selectedInvoice.client_email}</span>
                  </div>
                  <div style={{ marginBottom: '6px' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Phone:</span>{' '}
                    <span style={{ color: 'var(--text-main)' }}>{selectedInvoice.client_phone}</span>
                  </div>
                  <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-color)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total Amount:</span>{' '}
                    <strong style={{ color: 'var(--text-main)', fontSize: '14px' }}>
                      {selectedInvoice.formatted_amount || `₹${Number(selectedInvoice.total_amount).toFixed(2)}`}
                    </strong>
                  </div>
                </div>

                {/* 3. Primary Action Buttons */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: 'auto' }}>
                  {/* Approve Button */}
                  {selectedInvoice.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => handleApprove(selectedInvoice.id)}
                      className="invoice-approve-btn"
                    >
                      <CheckCircle2 size={16} />
                      <span>{actionBusy ? 'Processing...' : 'Approve Invoice'}</span>
                    </button>
                  )}

                  {/* Cancel Button - Only visible when invoice is pending (hidden once approved or cancelled) */}
                  {selectedInvoice.status !== 'approved' && selectedInvoice.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleOpenCancelModal}
                      className="invoice-cancel-btn"
                    >
                      <XCircle size={16} />
                      <span>Cancel Invoice</span>
                    </button>
                  )}

                  {/* If already approved notice */}
                  {selectedInvoice.status === 'approved' && (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: '#059669',
                        fontSize: '12px',
                        fontWeight: 600,
                        justifyContent: 'center',
                        padding: '10px 14px',
                        background: 'rgba(16, 185, 129, 0.1)',
                        border: '1px solid rgba(16, 185, 129, 0.25)',
                        borderRadius: '8px',
                        boxSizing: 'border-box',
                        width: '100%',
                      }}
                    >
                      <Check size={14} />
                      Live in Client Portal
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          4. CANCELLATION MODAL
         ========================================================================= */}
      {cancelModalOpen && (
        <div
          className="msg-modal-overlay"
          onClick={() => setCancelModalOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            className="upzet-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '480px',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              padding: '24px',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.3)',
            }}
          >
            {selectedInvoice?.invoice_number && (
              <div style={{ marginBottom: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '0.02em' }}>
                  {selectedInvoice.invoice_number}
                </span>
              </div>
            )}

            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', lineHeight: 1.45, marginBottom: '14px' }}>
              Please provide the administrative reason for cancelling this invoice. This note will be recorded for internal audit records.
            </p>

            <div style={{ marginBottom: '18px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: 'var(--text-main)', marginBottom: '6px' }}>
                Cancellation Reason <span style={{ color: '#dc2626' }}>*</span>
              </label>
              <textarea
                rows={4}
                placeholder="Enter cancellation reason (e.g., Client requested plan alteration, duplicate entry, payment terms revised)..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '11px 13px',
                  borderRadius: '8px',
                  border: '1px solid rgba(239, 68, 68, 0.45)',
                  boxShadow: '0 0 0 3px rgba(239, 68, 68, 0.12), 0 1px 2px rgba(239, 68, 68, 0.06)',
                  background: 'var(--bg-app)',
                  color: 'var(--text-main)',
                  fontSize: '12.5px',
                  fontFamily: 'inherit',
                  outline: 'none',
                  resize: 'vertical',
                  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.7)';
                  e.currentTarget.style.boxShadow = '0 0 0 4px rgba(239, 68, 68, 0.22), 0 2px 6px rgba(239, 68, 68, 0.1)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.45)';
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(239, 68, 68, 0.12), 0 1px 2px rgba(239, 68, 68, 0.06)';
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                disabled={actionBusy}
                style={{
                  background: 'var(--primary-teal, #10b981)',
                  color: '#ffffff',
                  border: '1px solid var(--primary-teal, #10b981)',
                  borderRadius: '7px',
                  padding: '9px 18px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: actionBusy ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 2px 8px rgba(16, 185, 129, 0.25)',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!actionBusy) {
                    e.currentTarget.style.background = 'var(--primary-hover, #059669)';
                    e.currentTarget.style.borderColor = 'var(--primary-hover, #059669)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!actionBusy) {
                    e.currentTarget.style.background = 'var(--primary-teal, #10b981)';
                    e.currentTarget.style.borderColor = 'var(--primary-teal, #10b981)';
                  }
                }}
              >
                Keep Invoice
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={actionBusy || !cancelReason.trim()}
                style={{
                  background: 'rgba(239, 68, 68, 0.12)',
                  border: '1px solid rgba(239, 68, 68, 0.35)',
                  color: '#dc2626',
                  borderRadius: '7px',
                  padding: '9px 18px',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: actionBusy || !cancelReason.trim() ? 'not-allowed' : 'pointer',
                  opacity: actionBusy || !cancelReason.trim() ? 0.55 : 1,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  if (!actionBusy && cancelReason.trim()) {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.22)';
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.55)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!actionBusy && cancelReason.trim()) {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.12)';
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.35)';
                  }
                }}
              >
                {actionBusy ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
