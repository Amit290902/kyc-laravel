'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Filter,
  MessageSquare,
  MessageSquareText,
  Radio,
  RefreshCw,
  Search,
  Send,
  Users,
  X,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import DualAnalyticsChart, { type DualChartDataPoint } from './DualAnalyticsChart';
import { SuperAdminMetricCard, SuperAdminMetricGrid } from './SuperAdminMetricCard';

interface MessageReportsViewProps {
  apiPrefix?: string;
}

type PeriodFilter = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom' | 'all';

interface MessageSummary {
  total_attempted: number;
  total_sent: number;
  total_delivered: number;
  total_read: number;
  total_failed: number;
  delivery_success_rate: number;
  read_rate: number;
  unique_clients_contacted: number;
}

interface ServiceBreakdownItem {
  service_id: number | null;
  service_name: string;
  total_messages: number;
  sent_messages: number;
  delivered_messages: number;
  read_messages: number;
  failed_messages: number;
  unique_clients_count: number;
  delivery_success_rate: number;
}

interface ClientReportItem {
  user_id: number;
  client_name: string;
  client_email: string;
  client_phone: string;
  client_status: string;
  total_attempted: number;
  sent_messages: number;
  delivered_messages: number;
  read_messages: number;
  failed_messages: number;
  delivery_success_rate: number;
  last_message_at: string;
}

interface MessageLogItem {
  id: number;
  group_id: string;
  subject: string;
  message_preview: string;
  full_message: string;
  has_attachment: boolean;
  attachment_url: string | null;
  client_name: string;
  client_email: string;
  associated_service: string;
  status: string;
  sent_at: string;
  read_at: string | null;
  channel: string;
}

export default function MessageReportsView({ apiPrefix = '/api/admin' }: MessageReportsViewProps) {
  const [period, setPeriod] = useState<PeriodFilter>('monthly');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(true);
  const [summary, setSummary] = useState<MessageSummary | null>(null);
  const [timelineData, setTimelineData] = useState<DualChartDataPoint[]>([]);
  const [serviceBreakdown, setServiceBreakdown] = useState<ServiceBreakdownItem[]>([]);
  const [dateLabel, setDateLabel] = useState<string>('This Month');

  // Client Report Table Controls
  const [clientSearch, setClientSearch] = useState<string>('');
  const [clientItems, setClientItems] = useState<ClientReportItem[]>([]);
  const [clientPage, setClientPage] = useState<number>(1);
  const [clientPerPage, setClientPerPage] = useState<number>(10);
  const [clientTotalPages, setClientTotalPages] = useState<number>(1);
  const [clientTotalCount, setClientTotalCount] = useState<number>(0);

  // Active Sub-tab View: 'overview' | 'services' | 'clients' | 'logs'
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'clients' | 'logs'>('overview');

  // Message Logs Drill-Down Controls
  const [logsLoading, setLogsLoading] = useState<boolean>(false);
  const [logItems, setLogItems] = useState<MessageLogItem[]>([]);
  const [logSearch, setLogSearch] = useState<string>('');
  const [logStatus, setLogStatus] = useState<string>('');
  const [logPage, setLogPage] = useState<number>(1);
  const [logPerPage, setLogPerPage] = useState<number>(15);
  const [logTotalPages, setLogTotalPages] = useState<number>(1);
  const [logTotalCount, setLogTotalCount] = useState<number>(0);

  // Inspection Modal
  const [selectedLog, setSelectedLog] = useState<MessageLogItem | null>(null);

  const fetchMainReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('period', period);
      if (period === 'custom') {
        if (startDate) params.set('start_date', startDate);
        if (endDate) params.set('end_date', endDate);
      }
      if (clientSearch.trim()) params.set('client_search', clientSearch.trim());
      params.set('client_page', String(clientPage));
      params.set('client_per_page', String(clientPerPage));

      const res = await api<{
        success: boolean;
        data?: {
          filter: {
            period: string;
            label: string;
            start_date: string | null;
            end_date: string | null;
          };
          summary: MessageSummary;
          timeline_chart: DualChartDataPoint[];
          service_breakdown: ServiceBreakdownItem[];
          client_report: {
            items: ClientReportItem[];
            pagination: {
              current_page: number;
              last_page: number;
              per_page: number;
              total: number;
            };
          };
        };
      }>(`/reports/messages?${params.toString()}`, {}, apiPrefix);

      if (res?.data) {
        setSummary(res.data.summary);
        setTimelineData(res.data.timeline_chart || []);
        setServiceBreakdown(res.data.service_breakdown || []);
        setClientItems(res.data.client_report?.items || []);
        setClientTotalPages(res.data.client_report?.pagination?.last_page || 1);
        setClientTotalCount(res.data.client_report?.pagination?.total || 0);
        setDateLabel(res.data.filter?.label || 'Selected Period');
      }
    } catch (err) {
      void toast(errorMessage(err) || 'Failed to load message reports', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, period, startDate, endDate, clientSearch, clientPage, clientPerPage]);

  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('period', period);
      if (period === 'custom') {
        if (startDate) params.set('start_date', startDate);
        if (endDate) params.set('end_date', endDate);
      }
      if (logSearch.trim()) params.set('search', logSearch.trim());
      if (logStatus) params.set('status', logStatus);
      params.set('page', String(logPage));
      params.set('per_page', String(logPerPage));

      const res = await api<{
        success: boolean;
        data?: {
          items: MessageLogItem[];
          pagination: {
            current_page: number;
            last_page: number;
            per_page: number;
            total: number;
          };
        };
      }>(`/reports/message-logs?${params.toString()}`, {}, apiPrefix);

      if (res?.data) {
        setLogItems(res.data.items || []);
        setLogTotalPages(res.data.pagination?.last_page || 1);
        setLogTotalCount(res.data.pagination?.total || 0);
      }
    } catch (err) {
      void toast(errorMessage(err) || 'Failed to load message logs', 'error');
    } finally {
      setLogsLoading(false);
    }
  }, [apiPrefix, period, startDate, endDate, logSearch, logStatus, logPage, logPerPage]);

  useEffect(() => {
    void fetchMainReports();
  }, [fetchMainReports]);

  useEffect(() => {
    if (activeTab === 'logs') {
      void fetchLogs();
    }
  }, [activeTab, fetchLogs]);

  // Export CSV for Service Breakdown
  const handleExportServiceCsv = () => {
    if (serviceBreakdown.length === 0) {
      void toast('No service breakdown records to export.', 'error');
      return;
    }
    const headers = ['Service Name', 'Total Messages', 'Sent Messages', 'Delivered Messages', 'Failed Messages', 'Unique Clients', 'Success Rate (%)'];
    const rows = serviceBreakdown.map(s => [
      `"${(s.service_name || '').replace(/"/g, '""')}"`,
      s.total_messages,
      s.sent_messages,
      s.delivered_messages,
      s.failed_messages,
      s.unique_clients_count,
      `${s.delivery_success_rate}%`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csvContent);
    link.download = `service_messages_${period}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    void toast('Service message report exported.', 'success');
  };

  // Export CSV for Client Activity
  const handleExportClientCsv = () => {
    if (clientItems.length === 0) {
      void toast('No client messaging records to export.', 'error');
      return;
    }
    const headers = ['Client Name', 'Email', 'Phone', 'Attempted Messages', 'Sent Messages', 'Delivered Messages', 'Failed Messages', 'Success Rate (%)', 'Last Message Date'];
    const rows = clientItems.map(c => [
      `"${(c.client_name || '').replace(/"/g, '""')}"`,
      `"${(c.client_email || '').replace(/"/g, '""')}"`,
      `"${c.client_phone}"`,
      c.total_attempted,
      c.sent_messages,
      c.delivered_messages,
      c.failed_messages,
      `${c.delivery_success_rate}%`,
      `"${c.last_message_at}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csvContent);
    link.download = `client_messages_${period}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    void toast('Client messaging report exported.', 'success');
  };

  const fromClientEntry = clientTotalCount > 0 ? (clientPage - 1) * clientPerPage + 1 : 0;
  const toClientEntry = Math.min(clientPage * clientPerPage, clientTotalCount);

  const fromLogEntry = logTotalCount > 0 ? (logPage - 1) * logPerPage + 1 : 0;
  const toLogEntry = Math.min(logPage * logPerPage, logTotalCount);

  return (
    <div className="upzet-users-view">
      {/* Top Filter and Controls Header */}
      <div className="upzet-card" style={{ marginBottom: '20px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MessageSquareText size={20} style={{ color: '#4F46E5' }} />
              Message Reports &amp; Delivery Analytics
            </h2>
            <p style={{ margin: '4px 0 0 0', fontSize: '12.5px', color: 'var(--text-muted)' }}>
              Period: <strong style={{ color: 'var(--text-primary)' }}>{dateLabel}</strong>
            </p>
          </div>

          {/* Period Filter Buttons */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            <div
              style={{
                display: 'inline-flex',
                background: 'var(--background-secondary, #1e293b)',
                padding: '3px',
                borderRadius: '8px',
                border: '1px solid var(--border-color, #334155)',
              }}
            >
              {(['daily', 'weekly', 'monthly', 'yearly', 'all', 'custom'] as PeriodFilter[]).map((pKey) => {
                const label = pKey === 'daily' ? 'Daily' : pKey === 'weekly' ? 'Weekly' : pKey === 'monthly' ? 'Monthly' : pKey === 'yearly' ? 'Yearly' : pKey === 'all' ? 'All Time' : 'Custom';
                const isActive = period === pKey;
                return (
                  <button
                    key={pKey}
                    type="button"
                    onClick={() => {
                      setPeriod(pKey);
                      setClientPage(1);
                      setLogPage(1);
                    }}
                    style={{
                      padding: '6px 13px',
                      fontSize: '12px',
                      fontWeight: isActive ? '600' : '500',
                      borderRadius: '6px',
                      border: 'none',
                      background: isActive ? '#4F46E5' : 'transparent',
                      color: isActive ? '#ffffff' : 'var(--text-secondary)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Custom Date Pickers */}
            {period === 'custom' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <input
                  type="date"
                  className="upzet-input"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setClientPage(1);
                  }}
                  style={{ padding: '5px 10px', fontSize: '12px', height: '32px' }}
                  title="Start date"
                />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>to</span>
                <input
                  type="date"
                  className="upzet-input"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setClientPage(1);
                  }}
                  style={{ padding: '5px 10px', fontSize: '12px', height: '32px' }}
                  title="End date"
                />
              </div>
            )}

            {/* Refresh Button */}
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => {
                void fetchMainReports();
                if (activeTab === 'logs') void fetchLogs();
              }}
              disabled={loading}
              title="Refresh Analytics"
              style={{ padding: '6px 12px', height: '34px', fontSize: '12px' }}
            >
              <RefreshCw size={14} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Summary Cards Row */}
      <SuperAdminMetricGrid>
        <SuperAdminMetricCard
          label="Total Attempted"
          value={loading ? '—' : (summary?.total_attempted || 0)}
          detail="Recipient message records"
          icon={Send}
          theme="theme-indigo"
        />
        <SuperAdminMetricCard
          label="Confirmed Delivered"
          value={loading ? '—' : (summary?.total_delivered || 0)}
          detail={`Dispatch rate: ${summary?.delivery_success_rate ?? 0}%`}
          icon={CheckCircle2}
          theme="theme-emerald"
        />
        <SuperAdminMetricCard
          label="Failed Messages"
          value={loading ? '—' : (summary?.total_failed || 0)}
          detail="Rows marked failed"
          icon={XCircle}
          theme="theme-light-red"
        />
        <SuperAdminMetricCard
          label="Clients Messaged"
          value={loading ? '—' : (summary?.unique_clients_contacted || 0)}
          detail="Distinct recorded recipients"
          icon={Users}
          theme="theme-purple"
        />
      </SuperAdminMetricGrid>

      {/* 2. Message Activity Trend Chart (DualAnalyticsChart) */}
      <div style={{ marginBottom: '24px' }}>
        <DualAnalyticsChart
          title={`Message & Client Activity Trend (${dateLabel})`}
          subtitle="Real-time message volume vs unique clients contacted across the period"
          data={timelineData}
          xKey="label"
          isHourly={period === 'daily'}
        />
      </div>

      {/* Sub-Tabs Navigation */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '10px' }}>
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`upzet-btn-secondary ${activeTab === 'overview' ? 'active-tab' : ''}`}
          style={{
            background: activeTab === 'overview' ? '#4F46E5' : 'transparent',
            color: activeTab === 'overview' ? '#ffffff' : 'var(--text-secondary)',
            borderColor: activeTab === 'overview' ? '#4F46E5' : 'var(--border-color)',
            fontSize: '13px',
            padding: '7px 16px',
          }}
        >
          Service-wise Breakdown
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('clients')}
          className={`upzet-btn-secondary ${activeTab === 'clients' ? 'active-tab' : ''}`}
          style={{
            background: activeTab === 'clients' ? '#4F46E5' : 'transparent',
            color: activeTab === 'clients' ? '#ffffff' : 'var(--text-secondary)',
            borderColor: activeTab === 'clients' ? '#4F46E5' : 'var(--border-color)',
            fontSize: '13px',
            padding: '7px 16px',
          }}
        >
          Client-wise Activity
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('logs')}
          className={`upzet-btn-secondary ${activeTab === 'logs' ? 'active-tab' : ''}`}
          style={{
            background: activeTab === 'logs' ? '#4F46E5' : 'transparent',
            color: activeTab === 'logs' ? '#ffffff' : 'var(--text-secondary)',
            borderColor: activeTab === 'logs' ? '#4F46E5' : 'var(--border-color)',
            fontSize: '13px',
            padding: '7px 16px',
          }}
        >
          Detailed Message Logs
        </button>
      </div>

      {/* VIEW A: Service-wise Message Breakdown */}
      {activeTab === 'overview' && (
        <div className="upzet-card gridjs-table-card">
          <div className="card-header-flex">
            <div>
              <h3>Service-wise Messaging Volume</h3>
              <p className="card-subtitle">Service attribution is unavailable for message records in the current database.</p>
            </div>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={handleExportServiceCsv}
              disabled={serviceBreakdown.length === 0}
              title="Export CSV"
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="upzet-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="upzet-table">
              <thead>
                <tr>
                  <th>Service Offering</th>
                  <th style={{ textAlign: 'center' }}>Total Messages</th>
                  <th style={{ textAlign: 'center' }}>Sent</th>
                  <th style={{ textAlign: 'center' }}>Delivered</th>
                  <th style={{ textAlign: 'center' }}>Failed</th>
                  <th style={{ textAlign: 'center' }}>Unique Clients</th>
                  <th style={{ textAlign: 'right' }}>Dispatch Rate</th>
                </tr>
              </thead>
              <tbody>
                {serviceBreakdown.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                      Service-wise counts cannot be reported because messages do not store a service association. Existing subjects are not reliable evidence of service targeting.
                    </td>
                  </tr>
                ) : (
                  serviceBreakdown.map((row, idx) => (
                    <tr key={`srv-breakdown-${row.service_id ?? idx}`}>
                      <td style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                        {row.service_name}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: '600' }}>
                        {row.total_messages}
                      </td>
                      <td style={{ textAlign: 'center', color: '#4F46E5' }}>
                        {row.sent_messages}
                      </td>
                      <td style={{ textAlign: 'center', color: '#10B981' }}>
                        {row.delivered_messages}
                      </td>
                      <td style={{ textAlign: 'center', color: row.failed_messages > 0 ? '#EF4444' : 'var(--text-muted)' }}>
                        {row.failed_messages}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {row.unique_clients_count}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '600' }}>
                        <span
                          style={{
                            color: row.delivery_success_rate >= 95 ? '#10B981' : row.delivery_success_rate >= 80 ? '#F59E0B' : '#EF4444',
                          }}
                        >
                          {row.delivery_success_rate}%
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW B: Client-wise Messaging Activity */}
      {activeTab === 'clients' && (
        <div className="upzet-card gridjs-table-card">
          <div className="card-header-flex">
            <div>
              <h3>Client-wise Messaging Activity</h3>
              <p className="card-subtitle">Dispatch status and client-confirmed reads per registered client</p>
            </div>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={handleExportClientCsv}
              disabled={clientItems.length === 0}
              title="Export CSV"
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="upzet-table-toolbar">
            <div className="search-input-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search by client name, email, or phone..."
                className="upzet-input"
                value={clientSearch}
                onChange={(e) => {
                  setClientSearch(e.target.value);
                  setClientPage(1);
                }}
                style={{ width: '320px' }}
              />
            </div>

            <div className="flex-toolbar-right" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Rows:</span>
              <select
                className="upzet-select"
                value={clientPerPage}
                onChange={(e) => {
                  setClientPerPage(Number(e.target.value));
                  setClientPage(1);
                }}
                style={{ width: '70px', padding: '4px 8px' }}
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="upzet-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="upzet-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Phone / Identifier</th>
                  <th style={{ textAlign: 'center' }}>Total Attempted</th>
                  <th style={{ textAlign: 'center' }}>Sent</th>
                  <th style={{ textAlign: 'center' }}>Delivered</th>
                  <th style={{ textAlign: 'center' }}>Failed</th>
                  <th style={{ textAlign: 'center' }}>Dispatch Rate</th>
                  <th style={{ textAlign: 'right' }}>Most Recent Message</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                      <RefreshCw size={24} className="rotating" style={{ margin: '0 auto 8px', display: 'block' }} />
                      Loading client activity...
                    </td>
                  </tr>
                ) : clientItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                      No client messaging activity found for the selected period.
                    </td>
                  </tr>
                ) : (
                  clientItems.map((c) => (
                    <tr key={`client-msg-${c.user_id}`}>
                      <td>
                        <strong style={{ display: 'block', color: 'var(--text-primary)' }}>{c.client_name}</strong>
                        <small className="text-muted">{c.client_email}</small>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
                        {c.client_phone}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: '600' }}>
                        {c.total_attempted}
                      </td>
                      <td style={{ textAlign: 'center', color: '#4F46E5' }}>
                        {c.sent_messages}
                      </td>
                      <td style={{ textAlign: 'center', color: '#10B981' }}>
                        {c.delivered_messages}
                      </td>
                      <td style={{ textAlign: 'center', color: c.failed_messages > 0 ? '#EF4444' : 'var(--text-muted)' }}>
                        {c.failed_messages}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: '600' }}>
                        <span
                          style={{
                            color: c.delivery_success_rate >= 95 ? '#10B981' : c.delivery_success_rate >= 80 ? '#F59E0B' : '#EF4444',
                          }}
                        >
                          {c.delivery_success_rate}%
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {c.last_message_at}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Client Pagination */}
          <div className="upzet-pagination-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Showing <strong>{fromClientEntry}</strong> to <strong>{toClientEntry}</strong> of <strong>{clientTotalCount}</strong> clients
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="page-btn"
                onClick={() => setClientPage(p => Math.max(1, p - 1))}
                disabled={clientPage <= 1}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  background: 'transparent',
                  color: clientPage <= 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                  cursor: clientPage <= 1 ? 'not-allowed' : 'pointer',
                }}
              >
                <ChevronLeft size={14} />
              </button>
              <span style={{ fontSize: '12px', display: 'flex', alignItems: 'center', padding: '0 8px' }}>
                Page {clientPage} of {clientTotalPages}
              </span>
              <button
                type="button"
                className="page-btn"
                onClick={() => setClientPage(p => Math.min(clientTotalPages, p + 1))}
                disabled={clientPage >= clientTotalPages}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  background: 'transparent',
                  color: clientPage >= clientTotalPages ? 'var(--text-muted)' : 'var(--text-primary)',
                  cursor: clientPage >= clientTotalPages ? 'not-allowed' : 'pointer',
                }}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW C: Detailed Message Logs Drill-Down */}
      {activeTab === 'logs' && (
        <div className="upzet-card gridjs-table-card">
          <div className="card-header-flex">
            <div>
              <h3>Detailed Message Logs &amp; Audit Drill-Down</h3>
              <p className="card-subtitle">Inspect individual message dispatches, attachments, and timestamps</p>
            </div>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void fetchLogs()}
              disabled={logsLoading}
              title="Refresh Logs"
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              <RefreshCw size={14} className={logsLoading ? 'rotating' : ''} />
              <span>Refresh Logs</span>
            </button>
          </div>

          {/* Logs Toolbar */}
          <div className="upzet-table-toolbar">
            <div className="search-input-box">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search subject, client, message..."
                className="upzet-input"
                value={logSearch}
                onChange={(e) => {
                  setLogSearch(e.target.value);
                  setLogPage(1);
                }}
                style={{ width: '280px' }}
              />
            </div>

            <div className="flex-toolbar-right" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <select
                className="upzet-select"
                value={logStatus}
                onChange={(e) => {
                  setLogStatus(e.target.value);
                  setLogPage(1);
                }}
                style={{ fontSize: '12px', padding: '5px 10px', height: '34px' }}
              >
                <option value="">All Statuses</option>
                <option value="sent">Sent</option>
                <option value="delivered">Delivered</option>
                <option value="read">Read</option>
                <option value="failed">Failed</option>
              </select>

              <select
                className="upzet-select"
                value={logPerPage}
                onChange={(e) => {
                  setLogPerPage(Number(e.target.value));
                  setLogPage(1);
                }}
                style={{ width: '70px', padding: '5px 8px', height: '34px' }}
              >
                <option value={15}>15</option>
                <option value={30}>30</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          <div className="upzet-table-wrapper" style={{ overflowX: 'auto' }}>
            <table className="upzet-table">
              <thead>
                <tr>
                  <th style={{ width: '130px' }}>Date / Time</th>
                  <th>Recipient Client</th>
                  <th>Associated Service</th>
                  <th>Subject &amp; Message</th>
                  <th style={{ textAlign: 'center' }}>Delivery Status</th>
                  <th style={{ textAlign: 'center' }}>Channel</th>
                  <th style={{ textAlign: 'center', width: '80px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {logsLoading ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                      <RefreshCw size={24} className="rotating" style={{ margin: '0 auto 8px', display: 'block' }} />
                      Loading message audit logs...
                    </td>
                  </tr>
                ) : logItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                      No message log entries match the search criteria.
                    </td>
                  </tr>
                ) : (
                  logItems.map((log) => (
                    <tr key={`log-${log.id}`}>
                      <td style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {log.sent_at}
                      </td>
                      <td>
                        <strong style={{ display: 'block', color: 'var(--text-primary)' }}>{log.client_name}</strong>
                        <small className="text-muted">{log.client_email}</small>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: '11px',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            background: 'var(--background-secondary, #1e293b)',
                            border: '1px solid var(--border-color)',
                          }}
                        >
                          {log.associated_service}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '2px' }}>
                          {log.subject}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {log.message_preview}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`badge ${
                            log.status === 'read'
                              ? 'badge-success'
                              : log.status === 'sent' || log.status === 'delivered'
                              ? 'badge-info'
                              : 'badge-danger'
                          }`}
                          style={{
                            fontSize: '10.5px',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            display: 'inline-block',
                          }}
                        >
                          {log.status === 'read' ? 'Read (confirmed)' : log.status === 'sent' ? 'Dispatched' : log.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', fontSize: '11.5px', color: 'var(--text-muted)' }}>
                        {log.channel}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          className="upzet-btn-secondary"
                          onClick={() => setSelectedLog(log)}
                          title="View Full Message Details"
                          style={{ padding: '4px 8px', fontSize: '11px' }}
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Log Pagination */}
          <div className="upzet-pagination-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              Showing <strong>{fromLogEntry}</strong> to <strong>{toLogEntry}</strong> of <strong>{logTotalCount}</strong> log records
            </div>

            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className="page-btn"
                onClick={() => setLogPage(p => Math.max(1, p - 1))}
                disabled={logPage <= 1}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  background: 'transparent',
                  color: logPage <= 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                  cursor: logPage <= 1 ? 'not-allowed' : 'pointer',
                }}
              >
                <ChevronLeft size={14} />
              </button>
              <span style={{ fontSize: '12px', display: 'flex', alignItems: 'center', padding: '0 8px' }}>
                Page {logPage} of {logTotalPages}
              </span>
              <button
                type="button"
                className="page-btn"
                onClick={() => setLogPage(p => Math.min(logTotalPages, p + 1))}
                disabled={logPage >= logTotalPages}
                style={{
                  padding: '5px 10px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  background: 'transparent',
                  color: logPage >= logTotalPages ? 'var(--text-muted)' : 'var(--text-primary)',
                  cursor: logPage >= logTotalPages ? 'not-allowed' : 'pointer',
                }}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Message Inspection Modal */}
      {selectedLog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(3px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="upzet-card"
            style={{
              maxWidth: '600px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '700' }}>
                Message Dispatch Details
              </h3>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Recipient Client</span>
                <strong style={{ fontSize: '13.5px' }}>{selectedLog.client_name}</strong>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{selectedLog.client_email}</div>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Associated Service</span>
                <strong style={{ fontSize: '13.5px' }}>{selectedLog.associated_service}</strong>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Sent Timestamp</span>
                <span style={{ fontSize: '12.5px' }}>{selectedLog.sent_at}</span>
              </div>
              <div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Read / Opened Timestamp</span>
                <span style={{ fontSize: '12.5px' }}>{selectedLog.read_at || 'Not opened (device delivery is not recorded)'}</span>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Subject</span>
              <div style={{ padding: '8px 12px', background: 'var(--background-secondary)', borderRadius: '6px', fontWeight: '600' }}>
                {selectedLog.subject}
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Message Body</span>
              <div style={{ padding: '12px', background: 'var(--background-secondary)', borderRadius: '6px', fontSize: '13px', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {selectedLog.full_message}
              </div>
            </div>

            {selectedLog.attachment_url && (
              <div style={{ marginBottom: '16px' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginBottom: '4px' }}>Media Attachment</span>
                <a
                  href={selectedLog.attachment_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="upzet-btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
                >
                  <FileText size={14} />
                  <span>View Attached File / Image</span>
                </a>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={() => setSelectedLog(null)}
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
