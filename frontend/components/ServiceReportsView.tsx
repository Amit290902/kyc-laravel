'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  Layers,
  PackageCheck,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
  IndianRupee,
  Award,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import DualBarRankingChart, { type BarRankingItem } from './DualBarRankingChart';
import { SuperAdminMetricCard, SuperAdminMetricGrid } from './SuperAdminMetricCard';

interface ServiceReportsViewProps {
  apiPrefix?: string;
}

type PeriodFilter = 'weekly' | 'monthly' | 'yearly' | 'custom' | 'all';

interface ServiceSummary {
  total_purchases: number;
  total_unique_clients: number;
  total_distinct_services: number;
  total_revenue: number;
  formatted_revenue: string;
  avg_order_value: number;
  formatted_avg_order_value: string;
  active_subscriptions_count: number;
  best_selling_service: {
    service_id?: number | null;
    name: string;
    category?: string;
    purchases_count: number;
    unique_clients_count: number;
    total_revenue: number;
    formatted_revenue: string;
  } | null;
}

interface ServiceReportItem {
  service_id: number | null;
  name: string;
  category: string;
  purchases_count: number;
  unique_clients_count: number;
  total_revenue: number;
  formatted_revenue: string;
  avg_order_value: number;
  formatted_aov: string;
  last_purchase_at: string | null;
  status: string;
}

export default function ServiceReportsView({ apiPrefix = '/api/admin' }: ServiceReportsViewProps) {
  const [period, setPeriod] = useState<PeriodFilter>('monthly');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'approved' | 'all' | 'pending'>('approved');

  const [loading, setLoading] = useState<boolean>(true);
  const [summary, setSummary] = useState<ServiceSummary | null>(null);
  const [chartData, setChartData] = useState<BarRankingItem[]>([]);
  const [items, setItems] = useState<ServiceReportItem[]>([]);

  // Table Controls
  const [search, setSearch] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('purchases');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState<number>(1);
  const [perPage, setPerPage] = useState<number>(10);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [dateLabel, setDateLabel] = useState<string>('This Month');

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('period', period);
      if (period === 'custom') {
        if (startDate) params.set('start_date', startDate);
        if (endDate) params.set('end_date', endDate);
      }
      params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      params.set('sort_by', sortBy);
      params.set('sort_dir', sortDir);
      params.set('page', String(page));
      params.set('per_page', String(perPage));

      const res = await api<{
        success: boolean;
        data?: {
          filter: {
            period: string;
            label: string;
            start_date: string | null;
            end_date: string | null;
            status: string;
          };
          summary: ServiceSummary;
          chart_rankings: BarRankingItem[];
          detailed_report: {
            items: ServiceReportItem[];
            pagination: {
              current_page: number;
              last_page: number;
              per_page: number;
              total: number;
            };
          };
        };
      }>(`/reports/services?${params.toString()}`, {}, apiPrefix);

      if (res?.data) {
        setSummary(res.data.summary);
        setChartData(res.data.chart_rankings || []);
        setItems(res.data.detailed_report?.items || []);
        setTotalPages(res.data.detailed_report?.pagination?.last_page || 1);
        setTotalCount(res.data.detailed_report?.pagination?.total || 0);
        setDateLabel(res.data.filter?.label || 'Selected Period');
      }
    } catch (err) {
      void toast(errorMessage(err) || 'Failed to load service reports', 'error');
    } finally {
      setLoading(false);
    }
  }, [apiPrefix, period, startDate, endDate, statusFilter, search, sortBy, sortDir, page, perPage]);

  useEffect(() => {
    void fetchReports();
  }, [fetchReports]);

  // Export CSV
  const handleExportCsv = () => {
    if (items.length === 0) {
      void toast('No report data available to export.', 'error');
      return;
    }

    const headers = ['Service Name', 'Category', 'Purchases Count', 'Unique Clients', 'Total Revenue (INR)', 'Average Order Value (INR)', 'Status'];
    const rows = items.map(item => [
      `"${(item.name || '').replace(/"/g, '""')}"`,
      `"${(item.category || '').replace(/"/g, '""')}"`,
      item.purchases_count,
      item.unique_clients_count,
      item.total_revenue,
      item.avg_order_value,
      item.status,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `service_reports_${period}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    void toast('Service report exported successfully.', 'success');
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
    } else {
      setSortBy(column);
      setSortDir('desc');
    }
    setPage(1);
  };

  const fromEntry = totalCount > 0 ? (page - 1) * perPage + 1 : 0;
  const toEntry = Math.min(page * perPage, totalCount);

  return (
    <div className="upzet-users-view">
      {/* Top Filter and Controls Header */}
      <div className="upzet-card" style={{ marginBottom: '20px', padding: '16px 20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '14px' }}>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart3 size={20} style={{ color: '#4F46E5' }} />
              Service Reports &amp; Purchase Analytics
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
              {(['weekly', 'monthly', 'yearly', 'all', 'custom'] as PeriodFilter[]).map((pKey) => {
                const label = pKey === 'weekly' ? 'Weekly' : pKey === 'monthly' ? 'Monthly' : pKey === 'yearly' ? 'Yearly' : pKey === 'all' ? 'All Time' : 'Custom';
                const isActive = period === pKey;
                return (
                  <button
                    key={pKey}
                    type="button"
                    onClick={() => {
                      setPeriod(pKey);
                      setPage(1);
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
                    setPage(1);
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
                    setPage(1);
                  }}
                  style={{ padding: '5px 10px', fontSize: '12px', height: '32px' }}
                  title="End date"
                />
              </div>
            )}

            {/* Status Filter */}
            <select
              className="upzet-select"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any);
                setPage(1);
              }}
              style={{ fontSize: '12px', padding: '6px 12px', height: '34px' }}
            >
              <option value="approved">Approved Purchases</option>
              <option value="all">All Non-Cancelled</option>
              <option value="pending">Pending Approval</option>
            </select>

            {/* Action Buttons */}
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void fetchReports()}
              disabled={loading}
              title="Refresh Analytics"
              style={{ padding: '6px 12px', height: '34px', fontSize: '12px' }}
            >
              <RefreshCw size={14} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={handleExportCsv}
              disabled={items.length === 0}
              title="Export CSV"
              style={{ padding: '6px 12px', height: '34px', fontSize: '12px' }}
            >
              <Download size={14} />
              <span>Export</span>
            </button>
          </div>
        </div>
      </div>

      {/* 1. Summary Cards Row */}
      <SuperAdminMetricGrid>
        <SuperAdminMetricCard
          label="Total Purchases"
          value={loading ? '—' : (summary?.total_purchases || 0)}
          detail="Completed service orders"
          icon={PackageCheck}
          theme="theme-indigo"
        />
        <SuperAdminMetricCard
          label="Unique Clients"
          value={loading ? '—' : (summary?.total_unique_clients || 0)}
          detail="Distinct clients who purchased"
          icon={Users}
          theme="theme-purple"
        />
        <SuperAdminMetricCard
          label="Services Sold"
          value={loading ? '—' : (summary?.total_distinct_services || 0)}
          detail="Distinct advisory offerings"
          icon={Layers}
          theme="theme-emerald"
        />
        <SuperAdminMetricCard
          label="Total Revenue"
          value={loading ? '—' : (summary?.formatted_revenue || '₹0.00')}
          detail={`Avg: ${summary?.formatted_avg_order_value || '₹0.00'} / order`}
          icon={IndianRupee}
          theme="theme-light-yellow"
        />
      </SuperAdminMetricGrid>

      {/* 2. Best-Selling Highlight Card & Ranking Chart */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        {/* Best-Selling Services Bar Chart */}
        <div>
          <DualBarRankingChart
            title="Best-Selling Services Ranking"
            subtitle={`Top performing services by actual purchases (${dateLabel})`}
            data={chartData}
          />
        </div>

        {/* Best-Selling Spotlight Feature Card */}
        <div className="upzet-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div className="card-header-flex">
            <div>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award size={18} style={{ color: '#F59E0B' }} />
                Best-Selling Service Spotlight
              </h3>
              <p className="card-subtitle">Top revenue and volume driver in this period</p>
            </div>
            <span
              style={{
                fontSize: '11px',
                fontWeight: '600',
                padding: '3px 8px',
                borderRadius: '6px',
                background: 'rgba(245, 158, 11, 0.15)',
                color: '#F59E0B',
              }}
            >
              #1 Ranked
            </span>
          </div>

          {summary?.best_selling_service ? (
            <div style={{ padding: '16px 0' }}>
              <div
                style={{
                  background: 'var(--background-secondary, #1e293b)',
                  padding: '18px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color, #334155)',
                  marginBottom: '16px',
                }}
              >
                <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {summary.best_selling_service.category || 'Equity Advisory'}
                </div>
                <div style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)', margin: '4px 0 14px 0' }}>
                  {summary.best_selling_service.name}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Purchases</span>
                    <strong style={{ fontSize: '20px', color: '#4F46E5' }}>
                      {summary.best_selling_service.purchases_count}
                    </strong>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Unique Clients</span>
                    <strong style={{ fontSize: '20px', color: '#10B981' }}>
                      {summary.best_selling_service.unique_clients_count}
                    </strong>
                  </div>
                  <div style={{ gridColumn: 'span 2', paddingTop: '10px', borderTop: '1px dashed var(--border-color)' }}>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block' }}>Total Generated Revenue</span>
                    <strong style={{ fontSize: '22px', color: '#F59E0B' }}>
                      {summary.best_selling_service.formatted_revenue}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ padding: '36px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <TrendingUp size={36} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
              <p style={{ margin: 0, fontSize: '13px' }}>No purchases recorded yet for the selected period.</p>
            </div>
          )}

          <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', borderTop: '1px solid var(--border-color)', paddingTop: '12px' }}>
            Active Subscription Assignments Platform-wide:{' '}
            <strong style={{ color: 'var(--text-primary)' }}>
              {summary?.active_subscriptions_count || 0}
            </strong>
          </div>
        </div>
      </div>

      {/* 3. Detailed Service-wise Report Table */}
      <div className="upzet-card gridjs-table-card">
        <div className="card-header-flex">
          <div>
            <h3>Service-wise Detailed Report</h3>
            <p className="card-subtitle">Comprehensive breakdown by purchases, clients, and revenue</p>
          </div>
        </div>

        {/* Toolbar */}
        <div className="upzet-table-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search service name or category..."
              className="upzet-input"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              style={{ width: '280px' }}
            />
          </div>

          <div className="flex-toolbar-right" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Rows:</span>
            <select
              className="upzet-select"
              value={perPage}
              onChange={(e) => {
                setPerPage(Number(e.target.value));
                setPage(1);
              }}
              style={{ width: '70px', padding: '4px 8px' }}
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="upzet-table-wrapper" style={{ overflowX: 'auto' }}>
          <table className="upzet-table">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>Rank</th>
                <th
                  onClick={() => handleSort('name')}
                  style={{ cursor: 'pointer' }}
                  title="Click to sort by service name"
                >
                  Service Name {sortBy === 'name' && (sortDir === 'desc' ? '▼' : '▲')}
                </th>
                <th>Category</th>
                <th
                  onClick={() => handleSort('purchases')}
                  style={{ cursor: 'pointer', textAlign: 'center' }}
                  title="Click to sort by purchases"
                >
                  Purchases {sortBy === 'purchases' && (sortDir === 'desc' ? '▼' : '▲')}
                </th>
                <th
                  onClick={() => handleSort('clients')}
                  style={{ cursor: 'pointer', textAlign: 'center' }}
                  title="Click to sort by clients"
                >
                  Unique Clients {sortBy === 'clients' && (sortDir === 'desc' ? '▼' : '▲')}
                </th>
                <th
                  onClick={() => handleSort('revenue')}
                  style={{ cursor: 'pointer', textAlign: 'right' }}
                  title="Click to sort by revenue"
                >
                  Total Revenue {sortBy === 'revenue' && (sortDir === 'desc' ? '▼' : '▲')}
                </th>
                <th style={{ textAlign: 'right' }}>Avg Order Value</th>
                <th style={{ textAlign: 'center' }}>Catalog Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                    <RefreshCw size={24} className="rotating" style={{ margin: '0 auto 8px', display: 'block' }} />
                    Calculating service statistics...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
                    No service purchase records match the selected date period and search criteria.
                  </td>
                </tr>
              ) : (
                items.map((row, idx) => {
                  const rankNum = (page - 1) * perPage + idx + 1;
                  return (
                    <tr key={`service-row-${row.service_id ?? idx}`}>
                      <td style={{ fontWeight: '600', color: rankNum <= 3 ? '#F59E0B' : 'var(--text-muted)' }}>
                        #{rankNum}
                      </td>
                      <td style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
                        {row.name}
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
                          {row.category}
                        </span>
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: '600', color: '#4F46E5' }}>
                        {row.purchases_count}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: '600', color: '#10B981' }}>
                        {row.unique_clients_count}
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '700', color: 'var(--text-primary)' }}>
                        {row.formatted_revenue}
                      </td>
                      <td style={{ textAlign: 'right', color: 'var(--text-secondary)' }}>
                        {row.formatted_aov}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className={`badge ${row.status === 'active' ? 'badge-success' : 'badge-secondary'}`}
                          style={{
                            fontSize: '10.5px',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            display: 'inline-block',
                          }}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination bar */}
        <div className="upzet-pagination-bar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 20px', borderTop: '1px solid var(--border-color)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Showing <strong>{fromEntry}</strong> to <strong>{toEntry}</strong> of <strong>{totalCount}</strong> services
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="page-btn"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page <= 1}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                background: 'transparent',
                color: page <= 1 ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: page <= 1 ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronLeft size={14} />
            </button>
            <span style={{ fontSize: '12px', display: 'flex', alignItems: 'center', padding: '0 8px' }}>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className="page-btn"
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              style={{
                padding: '5px 10px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                background: 'transparent',
                color: page >= totalPages ? 'var(--text-muted)' : 'var(--text-primary)',
                cursor: page >= totalPages ? 'not-allowed' : 'pointer',
              }}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
