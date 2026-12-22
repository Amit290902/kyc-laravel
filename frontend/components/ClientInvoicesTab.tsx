'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RefreshCw,
  Clock,
  ShieldCheck,
  Receipt,
  Eye,
  Download,
  Printer,
  X,
} from 'lucide-react';
import { clientApi, getClientToken } from '@/lib/clientApi';
import { toast } from '@/lib/alerts';
import type { ApiResult, ClientUser } from '@/lib/types';

interface ClientInvoicesTabProps {
  user: ClientUser | null;
}

export default function ClientInvoicesTab({ user }: ClientInvoicesTabProps) {
  const [clientInvoices, setClientInvoices] = useState<any[]>([]);
  const [hasPendingInvoices, setHasPendingInvoices] = useState<boolean>(false);
  const [pendingInvoicesCount, setPendingInvoicesCount] = useState<number>(0);
  const [invoicesLoading, setInvoicesLoading] = useState<boolean>(false);
  const [selectedClientInvoice, setSelectedClientInvoice] = useState<any | null>(null);
  const [clientInvoicePreviewHtml, setClientInvoicePreviewHtml] = useState<string>('');
  const [clientInvoiceDetailsLoading, setClientInvoiceDetailsLoading] = useState<boolean>(false);
  const clientInvoiceIframeRef = useRef<HTMLIFrameElement>(null);

  const fetchClientInvoices = useCallback(async () => {
    if (!user) return;
    setInvoicesLoading(true);
    try {
      const res = await clientApi<ApiResult<{
        has_pending: boolean;
        pending_count: number;
        has_approved: boolean;
        approved_count: number;
        invoices: any[];
      }>>('/invoices');

      if (res?.data) {
        setClientInvoices(res.data.invoices || []);
        setHasPendingInvoices(Boolean(res.data.has_pending));
        setPendingInvoicesCount(Number(res.data.pending_count) || 0);
      }
    } catch (err) {
      console.error('Error fetching client invoices:', err);
    } finally {
      setInvoicesLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchClientInvoices();
  }, [fetchClientInvoices]);

  const handleOpenClientInvoiceDetails = async (inv: any) => {
    setSelectedClientInvoice(inv);
    setClientInvoiceDetailsLoading(true);
    setClientInvoicePreviewHtml('');

    try {
      const token = getClientToken();
      const res = await fetch(`/api/client/invoices/${inv.id}/preview-html`, {
        headers: {
          Accept: 'text/html',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error('Failed to load invoice preview');
      const html = await res.text();
      setClientInvoicePreviewHtml(html);
    } catch (err: any) {
      void toast(err.message || 'Error opening invoice preview', 'error');
    } finally {
      setClientInvoiceDetailsLoading(false);
    }
  };

  const handleDownloadClientInvoicePdf = (invId: number, _invNum: string) => {
    const token = getClientToken();
    const url = `/api/client/invoices/${invId}/download-pdf${token ? `?token=${encodeURIComponent(token)}` : ''}`;
    window.open(url, '_blank');
  };

  const handlePrintClientInvoice = () => {
    if (clientInvoiceIframeRef.current && clientInvoiceIframeRef.current.contentWindow) {
      clientInvoiceIframeRef.current.contentWindow.focus();
      clientInvoiceIframeRef.current.contentWindow.print();
    }
  };

  if (invoicesLoading) {
    return (
      <div style={{ padding: '60px', textAlign: 'center', color: '#64748b' }}>
        <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 12px auto' }} />
        <div>Loading your subscription invoices...</div>
      </div>
    );
  }

  if (clientInvoices.length === 0) {
    if (hasPendingInvoices) {
      return (
        <div className="upzet-users-view">
          <div
            className="upzet-card"
            style={{
              maxWidth: '820px',
              margin: '30px auto',
              padding: '48px 36px',
              textAlign: 'center',
              border: '1px solid #fde68a',
              background: '#ffffff',
              borderRadius: '12px',
            }}
          >
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                background: 'rgba(245, 158, 11, 0.12)',
                color: '#d97706',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 22px',
              }}
            >
              <Clock size={36} />
            </div>

            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '12px', color: '#0f172a' }}>
              Subscription Invoice Under Review
            </h2>

            <p
              style={{
                fontSize: '14px',
                color: '#64748b',
                lineHeight: 1.65,
                maxWidth: '580px',
                margin: '0 auto 24px auto',
              }}
            >
              Your advisory service invoice has been generated and is currently awaiting compliance verification and approval from the administration accounts desk. Invoices remain hidden until approved. Once approved, your official tax invoice will appear here for preview and download.
            </p>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 18px',
                borderRadius: '20px',
                background: '#fef3c7',
                color: '#b45309',
                fontSize: '12px',
                fontWeight: 700,
              }}
            >
              <ShieldCheck size={16} />
              Verification In Progress &bull; Accounts Desk
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="upzet-users-view">
        <div
          className="upzet-card"
          style={{
            maxWidth: '820px',
            margin: '30px auto',
            padding: '48px 36px',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'var(--bg-app)',
              color: 'var(--text-muted)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
            }}
          >
            <Receipt size={32} />
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '10px', color: 'var(--text-main)' }}>
            No Invoices Issued Yet
          </h2>

          <p
            style={{
              fontSize: '13.5px',
              color: 'var(--text-muted)',
              lineHeight: 1.6,
              maxWidth: '580px',
              margin: '0 auto',
            }}
          >
            When advisory services or research packages are assigned to your client account, official tax invoices will be issued and become available here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="upzet-users-view">
      <div className="upzet-card gridjs-table-card">
        <div className="card-header-flex">
          <div>
            <h3>Approved Tax Invoices</h3>
          </div>
          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void fetchClientInvoices()}
              disabled={invoicesLoading}
              title="Refresh invoices"
            >
              <RefreshCw size={15} className={invoicesLoading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={invoicesLoading}>
          <table className="upzet-table gridjs-table" style={{ width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '18%' }}>Invoice No</th>
                <th style={{ width: '28%' }}>Service Particulars</th>
                <th style={{ width: '20%' }}>Validity Period</th>
                <th style={{ width: '18%' }}>Total Amount</th>
                <th style={{ width: '16%' }}>Status</th>
                <th className="text-right" style={{ width: '100px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clientInvoices.map((inv) => (
                <tr key={inv.id} className="gridjs-table-row">
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <code className="detail-code font-semibold">{inv.invoice_number}</code>
                      <small className="text-muted" style={{ fontSize: '11px' }}>
                        {inv.created_at || 'Recently'}
                      </small>
                    </div>
                  </td>
                  <td>
                    <strong style={{ fontSize: '12.5px', color: 'var(--text-main)', display: 'block' }}>
                      {inv.service_name}
                    </strong>
                    <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {inv.plan_name || inv.duration || 'Standard'}
                      {inv.category_name ? ` • ${inv.category_name}` : ''}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '12px' }}>
                      <span style={{ color: 'var(--text-main)', fontWeight: 500 }}>{inv.start_date || '—'}</span>
                      <small className="text-muted" style={{ display: 'block', fontSize: '11px', marginTop: '2px' }}>
                        to {inv.end_date || 'Ongoing'}
                      </small>
                    </div>
                  </td>
                  <td>
                    <strong style={{ fontSize: '13.5px', color: 'var(--text-main)', fontWeight: 700 }}>
                      {inv.formatted_amount || `₹${Number(inv.total_amount).toFixed(2)}`}
                    </strong>
                    <small className="text-muted" style={{ display: 'block', fontSize: '11px' }}>
                      Incl. 18% GST
                    </small>
                  </td>
                  <td>
                    <span className="upzet-badge approved">
                      <span className="status-dot approved" />
                      <span>Approved</span>
                    </span>
                  </td>
                  <td className="text-right">
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        className="action-icon-btn"
                        onClick={() => void handleOpenClientInvoiceDetails(inv)}
                        title="View Invoice Preview"
                      >
                        <Eye size={15} />
                      </button>
                      <button
                        type="button"
                        className="action-icon-btn"
                        onClick={() => handleDownloadClientInvoicePdf(inv.id, inv.invoice_number)}
                        title="Download Invoice PDF"
                      >
                        <Download size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Client Invoice Preview Modal */}
      {selectedClientInvoice && (
        <div
          className="msg-modal-overlay"
          onClick={() => setSelectedClientInvoice(null)}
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
              maxWidth: '960px',
              height: '90vh',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '12px',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
              overflow: 'hidden',
            }}
          >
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
                  Invoice &bull; {selectedClientInvoice.invoice_number}
                </h3>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  className="upzet-btn-secondary"
                  onClick={handlePrintClientInvoice}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px' }}
                >
                  <Printer size={14} />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  className="upzet-btn-secondary"
                  onClick={() => handleDownloadClientInvoicePdf(selectedClientInvoice.id, selectedClientInvoice.invoice_number)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', padding: '6px 12px' }}
                >
                  <Download size={14} />
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  className="dialog-close-btn"
                  onClick={() => setSelectedClientInvoice(null)}
                  title="Close"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div style={{ flex: 1, background: 'var(--bg-app)', padding: '20px', overflowY: 'auto', display: 'flex', justifyContent: 'center' }}>
              {clientInvoiceDetailsLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                  <RefreshCw size={24} className="rotating" style={{ marginRight: '8px' }} />
                  Loading invoice...
                </div>
              ) : (
                <iframe
                  ref={clientInvoiceIframeRef}
                  srcDoc={clientInvoicePreviewHtml}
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
          </div>
        </div>
      )}
    </div>
  );
}
