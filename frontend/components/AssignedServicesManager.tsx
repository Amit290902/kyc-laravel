'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  PackageCheck,
  Plus,
  RefreshCw,
  Search,
  Calendar,
  User as UserIcon,
  Tag,
  Clock,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  MoreVertical,
  Layers,
  ArrowUpDown,
  Mail,
  Phone,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import { formatDate, initials } from '@/lib/format';
import { hasPermission } from '@/lib/permissions';
import type { AssignedServiceRecord, AssignedServiceList, Admin } from '@/lib/types';
import AssignServicesForm from './AssignServicesForm';

interface AssignedServicesManagerProps {
  admin: Admin | null;
}

export default function AssignedServicesManager({ admin }: AssignedServicesManagerProps) {
  const canCreate = hasPermission(admin, 'assign_services', 'create');
  const canEdit = hasPermission(admin, 'assign_services', 'edit');
  const canDelete = hasPermission(admin, 'assign_services', 'delete');
  const hasAnyRowAction = canEdit || canDelete;

  const [subView, setSubView] = useState<'list' | 'create'>('list');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<AssignedServiceList | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [reload, setReload] = useState(0);

  // Row action menu
  const [activeMenuId, setActiveMenuId] = useState<number | null>(null);
  const [statusUpdatingId, setStatusUpdatingId] = useState<number | null>(null);

  // Fetch assigned services list
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', String(perPage));
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);

      const res = await api<{ success: boolean; data: AssignedServiceList }>(
        `/user-services?${params.toString()}`
      );

      if (res?.data) {
        setData(res.data);
      }
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, perPage, search, statusFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData, reload]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside() {
      setActiveMenuId(null);
    }
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  // Quick Status Update
  async function handleUpdateStatus(item: AssignedServiceRecord, newStatus: string) {
    setStatusUpdatingId(item.id);
    setActiveMenuId(null);
    try {
      await api(`/user-services/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      void toast(`Status updated to ${newStatus}.`);
      setReload(v => v + 1);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setStatusUpdatingId(null);
    }
  }

  // Delete Assignment
  async function handleDelete(item: AssignedServiceRecord) {
    setActiveMenuId(null);
    const confirmed = await confirmDelete(
      `Unassign ${item.service_name} from ${item.user?.name || 'this client'}?`
    );
    if (!confirmed) return;

    try {
      await api(`/user-services/${item.id}`, { method: 'DELETE' });
      void toast('Service assignment removed successfully.');
      setReload(v => v + 1);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  }

  const stats = data?.stats;
  const items = data?.data || [];
  const meta = data?.meta;
  const totalPages = meta?.last_page || 1;

  if (subView === 'create') {
    return (
      <AssignServicesForm
        onBack={() => {
          setSubView('list');
          setReload(v => v + 1);
        }}
        onAssigned={() => {
          setSubView('list');
          setReload(v => v + 1);
        }}
      />
    );
  }

  return (
    <div className="upzet-users-view" style={{ maxWidth: '1240px', margin: '0 auto', width: '100%' }}>
      {/* Top Page Header */}
      <div className="user-form-header-row" style={{ marginBottom: '20px' }}>
        <div>
          <h1 className="user-form-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PackageCheck size={26} style={{ color: '#10b981' }} />
            <span>Assigned Services</span>
          </h1>
          <p className="text-muted" style={{ fontSize: '13px', marginTop: '2px', margin: 0 }}>
            Manage client subscriptions, service durations, and active assignments.
          </p>
        </div>

        <div className="user-form-header-right">
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <strong>Assign Services</strong>
          </div>
        </div>
      </div>

      {/* Top Metrics Cards Row */}
      <div className="upzet-metrics-row metrics-4-col" style={{ marginBottom: '20px' }}>
        {/* Total Assigned */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === '' ? 'active-blue' : ''}`}
          onClick={() => {
            setStatusFilter('');
            setPage(1);
          }}
          style={{ cursor: 'pointer' }}
        >
          <div className="metric-icon-circle blue">
            <PackageCheck size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Assigned</span>
            <strong className="metric-value">{stats?.total?.toLocaleString() ?? '—'}</strong>
            <small className="text-muted">All service assignments</small>
          </div>
        </div>

        {/* Active Services */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'active' ? 'active-green' : ''}`}
          onClick={() => {
            setStatusFilter('active');
            setPage(1);
          }}
          style={{ cursor: 'pointer' }}
        >
          <div className="metric-icon-circle green">
            <CheckCircle2 size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Active Services</span>
            <strong className="metric-value">{stats?.active?.toLocaleString() ?? '—'}</strong>
            <small className="text-muted">Currently in effect</small>
          </div>
        </div>

        {/* Inactive Services */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'inactive' ? 'active-orange' : ''}`}
          onClick={() => {
            setStatusFilter('inactive');
            setPage(1);
          }}
          style={{ cursor: 'pointer' }}
        >
          <div className="metric-icon-circle orange">
            <XCircle size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Inactive</span>
            <strong className="metric-value">{stats?.inactive?.toLocaleString() ?? '—'}</strong>
            <small className="text-muted">Paused / Inactive</small>
          </div>
        </div>

        {/* Expired Services */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'expired' ? 'active-red' : ''}`}
          onClick={() => {
            setStatusFilter('expired');
            setPage(1);
          }}
          style={{ cursor: 'pointer' }}
        >
          <div className="metric-icon-circle red">
            <AlertCircle size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Expired</span>
            <strong className="metric-value">{stats?.expired?.toLocaleString() ?? '—'}</strong>
            <small className="text-muted">End date passed</small>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="upzet-card gridjs-table-card">
        {/* Table Top Header with Search and Assign Button */}
        <div className="card-header-flex">
          <div>
            <h3>Assigned Services Directory</h3>
          </div>

          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => setReload(v => v + 1)}
              disabled={loading}
              title="Refresh table"
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>

            {canCreate && (
              <button
                type="button"
                className="upzet-btn-primary"
                onClick={() => setSubView('create')}
                title="Assign services to client"
              >
                <Plus size={16} />
                <span>Assign Services</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters Toolbar: matching User Directory style */}
        <div className="upzet-table-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search by client, service, category, or plan…"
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
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
              <option value="expired">Expired</option>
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

        {/* Table Content */}
        <div className="table-responsive">
          <table className="upzet-table">
            <thead>
              <tr>
                <th style={{ width: '60px' }}>#ID</th>
                <th>Client Name</th>
                <th>Service Name</th>
                <th>Price</th>
                <th>Start Date</th>
                <th>End Date</th>
                <th>Status</th>
                <th>Assigned By</th>
                <th style={{ width: '80px', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '48px 20px' }}>
                    <div
                      className="upzet-spinner"
                      style={{
                        width: '32px',
                        height: '32px',
                        border: '3px solid rgba(16, 185, 129, 0.2)',
                        borderTopColor: '#10b981',
                        borderRadius: '50%',
                        margin: '0 auto 12px',
                        animation: 'spin 0.8s linear infinite',
                      }}
                    />
                    <p style={{ margin: 0, fontSize: '13px', color: '#64748b' }}>Loading assigned services…</p>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '48px 20px' }}>
                    <AlertCircle size={36} style={{ color: '#94a3b8', margin: '0 auto 12px' }} />
                    <h4 style={{ margin: '0 0 6px', fontSize: '15px', color: 'var(--text-main)' }}>
                      No Assigned Services Found
                    </h4>
                    <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#64748b' }}>
                      {search || statusFilter
                        ? 'No records match your filters. Try clearing your search.'
                        : 'No services have been assigned to clients yet.'}
                    </p>
                    {canCreate && (
                      <button
                        type="button"
                        onClick={() => setSubView('create')}
                        style={{
                          background: '#10b981',
                          color: '#ffffff',
                          padding: '8px 18px',
                          borderRadius: '6px',
                          border: 'none',
                          fontWeight: 600,
                          fontSize: '13px',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <Plus size={15} />
                        <span>Assign First Service</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                items.map(item => {
                  const client = item.user;
                  const isExpired =
                    item.status === 'expired' ||
                    (item.end_date && new Date(item.end_date).getTime() < new Date().setHours(0, 0, 0, 0));

                  const statusKey = isExpired ? 'expired' : (item.status || 'pending').toLowerCase();
                  const statusLabel =
                    isExpired && item.status !== 'expired' ? 'Expired' : item.status;

                  return (
                    <tr key={item.id}>
                      {/* ID */}
                      <td style={{ fontWeight: 600, color: '#64748b' }}>
                        #{item.id}
                      </td>

                      {/* Client Name */}
                      <td>
                        <div>
                          <strong style={{ fontSize: '13.5px', color: 'var(--text-main)', display: 'block', lineHeight: 1.3 }}>
                            {client?.name || 'Unknown Client'}
                          </strong>
                          <div style={{ fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                            {client?.phone || '—'}
                          </div>
                        </div>
                      </td>

                      {/* Service Name & Category */}
                      <td>
                        <div>
                          <strong style={{ fontSize: '13px', color: 'var(--text-main)', display: 'block' }}>
                            {item.service_name || item.service?.name || 'Service'}
                          </strong>
                          {(item.category_name || item.service?.category?.name) && (
                            <div style={{ marginTop: '2px' }}>
                              <span
                                style={{
                                  fontSize: '11px',
                                  padding: '1px 7px',
                                  borderRadius: '10px',
                                  background: 'rgba(2, 132, 199, 0.08)',
                                  color: '#0284c7',
                                  border: '1px solid rgba(2, 132, 199, 0.2)',
                                  fontWeight: 500,
                                }}
                              >
                                {item.category_name || item.service?.category?.name}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Price */}
                      <td>
                        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#10b981' }}>
                          {(item as any).custom_price !== null && (item as any).custom_price !== undefined
                            ? `Rs. ${Number((item as any).custom_price).toLocaleString('en-IN')}${(item as any).gst_applicable ? ' + 18% GST' : ''}`
                            : (item.pricing?.price_display || (item.pricing?.price ? `Rs. ${Number(item.pricing.price).toLocaleString('en-IN')}` : '—'))}
                        </div>
                      </td>

                      {/* Start Date */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
                          <Calendar size={13} style={{ color: '#10b981' }} />
                          <span style={{ fontWeight: 500 }}>
                            {item.start_date ? formatDate(item.start_date) : 'Immediate'}
                          </span>
                        </div>
                      </td>

                      {/* End Date */}
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
                          <Calendar size={13} style={{ color: isExpired ? '#ef4444' : '#0284c7' }} />
                          <span
                            style={{
                              fontWeight: 500,
                              color: isExpired ? '#ef4444' : 'inherit',
                            }}
                          >
                            {item.end_date ? formatDate(item.end_date) : 'Lifetime / No Expiry'}
                          </span>
                        </div>
                      </td>

                      {/* Status */}
                      <td>
                        <span className={`upzet-badge ${statusKey}`}>
                          <span className={`status-dot ${statusKey}`} />
                          {statusLabel}
                        </span>
                      </td>

                      {/* Assigned By */}
                      <td>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          <span>{item.assigned_by_admin?.name || 'Admin'}</span>
                          <div style={{ fontSize: '11px', color: '#94a3b8' }}>
                            {item.created_at ? formatDate(item.created_at) : '—'}
                          </div>
                        </div>
                      </td>

                      {/* Action Menu */}
                      <td style={{ textAlign: 'center', position: 'relative' }}>
                        {hasAnyRowAction ? (
                        <div style={{ position: 'relative', display: 'inline-block' }}>
                          <button
                            type="button"
                            className="upzet-icon-btn"
                            onClick={e => {
                              e.stopPropagation();
                              setActiveMenuId(activeMenuId === item.id ? null : item.id);
                            }}
                            title="Actions"
                            style={{
                              background: 'transparent',
                              border: '1px solid var(--border-color)',
                              borderRadius: '6px',
                              padding: '5px',
                              cursor: 'pointer',
                            }}
                          >
                            <MoreVertical size={16} />
                          </button>

                          {activeMenuId === item.id && (
                            <div
                              className="dropdown-menu-custom active"
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: '100%',
                                minWidth: '150px',
                                zIndex: 100,
                                background: 'var(--bg-card, #ffffff)',
                                border: '1px solid var(--border-color, #e2e8f0)',
                                borderRadius: '8px',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                padding: '6px',
                                textAlign: 'left',
                              }}
                              onClick={e => e.stopPropagation()}
                            >
                              {canEdit && (
                                <>
                                  <div
                                    style={{
                                      fontSize: '10px',
                                      fontWeight: 700,
                                      textTransform: 'uppercase',
                                      color: '#94a3b8',
                                      padding: '4px 8px',
                                    }}
                                  >
                                    Set Status
                                  </div>

                                  {item.status !== 'active' && (
                                    <button
                                      type="button"
                                      className="dropdown-menu-item"
                                      onClick={() => handleUpdateStatus(item, 'active')}
                                      style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%', padding: '6px 8px', fontSize: '12px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                                    >
                                      <CheckCircle2 size={13} style={{ color: '#10b981' }} />
                                      <span>Mark Active</span>
                                    </button>
                                  )}

                                  {item.status !== 'inactive' && (
                                    <button
                                      type="button"
                                      className="dropdown-menu-item"
                                      onClick={() => handleUpdateStatus(item, 'inactive')}
                                      style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%', padding: '6px 8px', fontSize: '12px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                                    >
                                      <XCircle size={13} style={{ color: '#f59e0b' }} />
                                      <span>Mark Inactive</span>
                                    </button>
                                  )}

                                  {item.status !== 'pending' && (
                                    <button
                                      type="button"
                                      className="dropdown-menu-item"
                                      onClick={() => handleUpdateStatus(item, 'pending')}
                                      style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%', padding: '6px 8px', fontSize: '12px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                                    >
                                      <Clock size={13} style={{ color: '#0284c7' }} />
                                      <span>Mark Pending</span>
                                    </button>
                                  )}
                                </>
                              )}

                              {canEdit && canDelete && (
                                <div style={{ height: '1px', background: 'var(--border-color, #e2e8f0)', margin: '4px 0' }} />
                              )}

                              {canDelete && (
                                <button
                                  type="button"
                                  className="dropdown-menu-item"
                                  onClick={() => handleDelete(item)}
                                  style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%', padding: '6px 8px', fontSize: '12px', border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer' }}
                                >
                                  <Trash2 size={13} />
                                  <span>Unassign Service</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '12px' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {meta && totalPages > 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '16px 20px',
              borderTop: '1px solid var(--border-color)',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div style={{ fontSize: '13px', color: '#64748b' }}>
              Showing {((meta.current_page - 1) * meta.per_page) + 1} to{' '}
              {Math.min(meta.current_page * meta.per_page, meta.total)} of {meta.total} entries
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                type="button"
                className="upzet-btn-secondary"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                style={{ padding: '6px 10px', fontSize: '12px' }}
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>

              <span style={{ fontSize: '13px', fontWeight: 600, padding: '0 8px' }}>
                Page {page} of {totalPages}
              </span>

              <button
                type="button"
                className="upzet-btn-secondary"
                disabled={page >= totalPages}
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                style={{ padding: '6px 10px', fontSize: '12px' }}
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
