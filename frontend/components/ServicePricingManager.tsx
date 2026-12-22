'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  MoreVertical,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type {
  ServicePricing,
  ServiceCategory,
  ServiceStatus,
  ApiResult,
} from '@/lib/types';
import ServicePricingForm from './ServicePricingForm';
import ShimmerTable from './ShimmerTable';

interface ServicePricingManagerProps {
  syncUrl?: (routePath: string, replace?: boolean) => void;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

export default function ServicePricingManager({
  syncUrl,
  canCreate = true,
  canEdit = true,
  canDelete = true,
}: ServicePricingManagerProps) {
  const [subView, setSubView] = useState<'list' | 'create' | 'edit'>('list');
  const [editingPricing, setEditingPricing] = useState<ServicePricing | null>(null);

  const [pricings, setPricings] = useState<ServicePricing[]>([]);
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');

  // Pagination states
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [total, setTotal] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });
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

  const loadCategories = useCallback(async () => {
    try {
      const res = await api<{ data: ServiceCategory[] }>('/service-categories?per_page=100');
      const cats = Array.isArray(res.data) ? res.data : [];
      setCategories(cats);
    } catch (err) {
      console.error('Error loading service categories:', err);
    }
  }, []);

  const loadPricings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('per_page', String(perPage));
      if (filterCategoryId) params.set('service_category_id', filterCategoryId);
      if (filterStatus) params.set('status', filterStatus);
      if (search.trim()) params.set('search', search.trim());

      const res = await api<{
        data: ServicePricing[] | { data: ServicePricing[]; meta: any; stats: any };
        meta?: { current_page: number; last_page: number; total: number };
        stats?: { total: number; active: number; inactive: number };
      }>(`/service-pricings?${params.toString()}`);

      let list: ServicePricing[] = [];
      if (Array.isArray(res.data)) {
        list = res.data;
        if (res.meta) {
          setTotal(res.meta.total);
          setLastPage(res.meta.last_page);
        }
        if (res.stats) {
          setStats(res.stats);
        }
      } else if (res.data && typeof res.data === 'object' && Array.isArray(res.data.data)) {
        list = res.data.data;
        if (res.data.meta) {
          setTotal(res.data.meta.total);
          setLastPage(res.data.meta.last_page);
        }
        if (res.data.stats) {
          setStats(res.data.stats);
        }
      }

      setPricings(list);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, perPage, filterCategoryId, filterStatus, search]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    void loadPricings();
  }, [loadPricings]);

  // Deep linking on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      if (path.includes('/service-pricings/create') || path.includes('/service-pricing/create')) {
        setSubView('create');
        setEditingPricing(null);
      } else if (path.includes('/service-pricings/edit/') || path.includes('/service-pricing/edit/')) {
        const id = path.split('/edit/')[1];
        if (id) {
          void api<{ data: ServicePricing }>(`/service-pricings/${id}`).then(res => {
            if (res.data) {
              setEditingPricing(res.data);
              setSubView('edit');
            }
          }).catch(() => {});
        }
      }
    }
  }, []);

  function openCreate() {
    setEditingPricing(null);
    setSubView('create');
    syncUrl?.('service-pricings/create');
  }

  function openEdit(item: ServicePricing) {
    setEditingPricing(item);
    setSubView('edit');
    syncUrl?.(`service-pricings/edit/${encodeSecureId(item.id)}`);
  }

  function handleBackToList() {
    setSubView('list');
    setEditingPricing(null);
    syncUrl?.('service-pricings');
  }

  function handleSaved() {
    setSubView('list');
    setEditingPricing(null);
    void loadPricings();
    syncUrl?.('service-pricings');
  }

  async function handleToggleStatus(item: ServicePricing) {
    const nextStatus: ServiceStatus = item.status === 'active' ? 'inactive' : 'active';
    setTogglingId(item.id);
    try {
      await api<ApiResult<ServicePricing>>(`/service-pricings/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: nextStatus,
        }),
      });
      void toast(`Plan status updated to ${nextStatus}.`);
      void loadPricings();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(item: ServicePricing) {
    const displayName = item.name || `${item.duration} Plan`;
    const confirmed = await confirmDelete(displayName);
    if (!confirmed) return;

    try {
      await api(`/service-pricings/${item.id}`, { method: 'DELETE' });
      void toast(`"${displayName}" deleted successfully.`);
      void loadPricings();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  }

  // If subView is create or edit, render the full-page form!
  if (subView === 'create' || subView === 'edit') {
    return (
      <ServicePricingForm
        pricing={editingPricing}
        onBack={handleBackToList}
        onSaved={handleSaved}
      />
    );
  }

  return (
    <div className="upzet-users-view">
      {/* 1. TOP STATS METRICS CARDS (Identical consistency with User, Inquiry, and Project modules) */}
      <div className="upzet-metrics-row">
        {/* Total Plans */}
        <div
          className={`upzet-metric-card filter-card-clickable ${filterStatus === '' ? 'active-blue' : ''}`}
          onClick={() => {
            setFilterStatus('');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle blue">
            <CreditCard size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Pricing Plans</span>
            <strong className="metric-value">{stats.total.toLocaleString()}</strong>
            <small className="text-muted">All subscription tiers</small>
          </div>
        </div>

        {/* Active Plans */}
        <div
          className={`upzet-metric-card filter-card-clickable ${filterStatus === 'active' ? 'active-green' : ''}`}
          onClick={() => {
            setFilterStatus('active');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle green">
            <CheckCircle2 size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Active Plans</span>
            <strong className="metric-value">{stats.active.toLocaleString()}</strong>
            <small className="text-muted">Live on public pricing</small>
          </div>
        </div>

        {/* Inactive Plans */}
        <div
          className={`upzet-metric-card filter-card-clickable ${filterStatus === 'inactive' ? 'active-orange' : ''}`}
          onClick={() => {
            setFilterStatus('inactive');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle orange">
            <XCircle size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Inactive Plans</span>
            <strong className="metric-value">{stats.inactive.toLocaleString()}</strong>
            <small className="text-muted">Hidden / paused tiers</small>
          </div>
        </div>
      </div>

      {/* 2. TABLE CARD WITH TOOLBAR */}
      <div className="upzet-card gridjs-table-card">
        <div className="card-header-flex">
          <div>
            <h3>Service Pricing</h3>
          </div>

          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void loadPricings()}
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
                onClick={openCreate}
              >
                <Plus size={16} />
                <span>Add Pricing Plan</span>
              </button>
            )}
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="upzet-table-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search plan name, duration, price…"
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
              value={filterCategoryId}
              onChange={e => {
                setFilterCategoryId(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              className="upzet-select"
              value={filterStatus}
              onChange={e => {
                setFilterStatus(e.target.value);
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
                onChange={e => {
                  setPerPage(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={15}>15</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
        </div>

        {/* 3. TABLE */}
        <div className="gridjs-wrapper upzet-table-scroll" aria-busy={loading}>
          <table className="gridjs-table upzet-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '45px' }}>#</th>
                <th style={{ width: '22%' }}>Plan Name &amp; Description</th>
                <th style={{ width: '18%' }}>Service Category</th>
                <th style={{ width: '13%' }}>Duration</th>
                <th style={{ width: '15%' }}>Price</th>
                <th style={{ width: '8%' }}>GST</th>
                <th style={{ width: '8%' }}>Sort</th>
                <th style={{ width: '11%' }}>Status</th>
                <th style={{ width: '85px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <ShimmerTable rowCount={Math.min(perPage, 5)} />
              ) : pricings.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <CreditCard size={36} className="text-muted" style={{ margin: '0 auto 12px' }} />
                    <h4 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '6px' }}>No Pricing Plans Found</h4>
                    <p style={{ fontSize: '12.5px', color: '#94a3b8', margin: 0 }}>
                      Try resetting your search filter or click &quot;Add Pricing Plan&quot; to create one.
                    </p>
                  </td>
                </tr>
              ) : (
                pricings.map((p, idx) => {
                  const sNo = (page - 1) * perPage + idx + 1;
                  const catName = p.category?.name || p.service?.category?.name || 'Unassigned Category';
                  const catTypeName = p.category?.category_type?.name || p.service?.category?.category_type?.name;

                  return (
                    <tr key={p.id} className="gridjs-table-row">
                      {/* S.No */}
                      <td>
                        <code className="detail-code">#{sNo}</code>
                      </td>

                      {/* Plan Name & Description */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <strong style={{ fontSize: '13.5px', color: 'var(--text-main, #1e293b)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {p.name || `${p.duration} Plan`}
                          </strong>
                          {p.description && (
                            <span
                              style={{
                                fontSize: '12px',
                                color: 'var(--text-muted, #64748b)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                              title={p.description}
                            >
                              {p.description}
                            </span>
                          )}
                          {p.features && Array.isArray(p.features) && p.features.length > 0 && (
                            <span style={{ fontSize: '11px', color: '#0d9488', fontWeight: 500 }}>
                              ✓ {p.features.length} features included
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Service Category & Service */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main, #1e293b)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {catName}
                          </span>
                          {p.service?.name && (
                            <span style={{ fontSize: '11px', color: 'var(--primary-teal, #0d9488)', fontWeight: 500 }}>
                              Service: {p.service.name}
                            </span>
                          )}
                          {catTypeName && !p.service?.name && (
                            <span
                              style={{
                                fontSize: '10.5px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.04em',
                                color: '#0f766e',
                                background: '#ccfbf1',
                                padding: '1px 6px',
                                borderRadius: '3px',
                                width: 'fit-content',
                              }}
                            >
                              {catTypeName}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Duration */}
                      <td>
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '3px 8px',
                            borderRadius: '4px',
                            background: '#f1f5f9',
                            color: '#334155',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {p.duration}
                        </span>
                      </td>

                      {/* Price */}
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <strong style={{ fontSize: '14px', color: '#0d9488', whiteSpace: 'nowrap' }}>
                            ₹{Number(p.price).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                          </strong>
                          {p.price_display && (
                            <span style={{ fontSize: '11px', color: 'var(--text-muted, #64748b)', whiteSpace: 'nowrap' }}>
                              {p.price_display}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* GST */}
                      <td>
                        {p.gst_applicable ? (
                          <span style={{ fontSize: '11.5px', color: '#059669', fontWeight: 600 }}>18%</span>
                        ) : (
                          <span style={{ fontSize: '11.5px', color: '#94a3b8' }}>—</span>
                        )}
                      </td>

                      {/* Sort Order */}
                      <td>
                        <span className="font-mono text-xs">#{p.sort_order}</span>
                      </td>

                      {/* Status Toggle */}
                      <td>
                        {canEdit ? (
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(p)}
                            disabled={togglingId === p.id}
                            className={`upzet-badge ${p.status}`}
                            style={{
                              cursor: 'pointer',
                              fontFamily: 'inherit',
                              opacity: togglingId === p.id ? 0.6 : 1,
                            }}
                            title={`Click to set ${p.status === 'active' ? 'Inactive' : 'Active'}`}
                          >
                            <span className={`status-dot ${p.status}`} />
                            <span className="capitalize">{p.status ? p.status.charAt(0).toUpperCase() + p.status.slice(1) : ''}</span>
                          </button>
                        ) : (
                          <span className={`upzet-badge ${p.status}`}>
                            <span className={`status-dot ${p.status}`} />
                            <span className="capitalize">{p.status ? p.status.charAt(0).toUpperCase() + p.status.slice(1) : ''}</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td>
                        <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                          {(canEdit || canDelete) && (
                            <button
                              type="button"
                              className="action-icon-btn"
                              title="Plan Actions"
                              onClick={e => {
                                e.stopPropagation();
                                setActiveMenu(activeMenu === p.id ? null : p.id);
                              }}
                            >
                              <MoreVertical size={16} />
                            </button>
                          )}

                          {activeMenu === p.id && (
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
                              {canEdit && (
                                <button
                                  type="button"
                                  className="dropdown-menu-item"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    openEdit(p);
                                  }}
                                >
                                  <Pencil size={14} />
                                  <span>Edit Plan</span>
                                </button>
                              )}
                              {canEdit && canDelete && <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />}
                              {canDelete && (
                                <button
                                  type="button"
                                  className="dropdown-menu-item text-danger"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    void handleDelete(p);
                                  }}
                                >
                                  <Trash2 size={14} />
                                  <span>Delete Plan</span>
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

        {/* 4. PAGINATION FOOTER */}
        <div className="gridjs-footer-pagination">
          <div className="gridjs-results-summary">
            Showing <strong>{total === 0 ? 0 : (page - 1) * perPage + 1}</strong> to{' '}
            <strong>{Math.min(page * perPage, total)}</strong> of <strong>{total}</strong> plans
          </div>

          {lastPage > 1 && (
            <div className="gridjs-pages">
              <button
                type="button"
                className="gridjs-page-btn"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
              >
                Previous
              </button>
              {Array.from({ length: lastPage }, (_, i) => i + 1).map(pNum => (
                <button
                  key={pNum}
                  type="button"
                  className={`gridjs-page-btn ${page === pNum ? 'active' : ''}`}
                  onClick={() => setPage(pNum)}
                >
                  {pNum}
                </button>
              ))}
              <button
                type="button"
                className="gridjs-page-btn"
                disabled={page >= lastPage}
                onClick={() => setPage(p => Math.min(lastPage, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
