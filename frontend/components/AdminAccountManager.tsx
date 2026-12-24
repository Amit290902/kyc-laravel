'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  RefreshCw,
  MoreVertical,
  LogIn,
  Pencil,
  Trash2,
  ShieldCheck,
  Shield,
  Users,
} from 'lucide-react';
import { api, errorMessage, setAdminToken, getAdminToken } from '@/lib/api';
import { confirmDelete, toast } from '@/lib/alerts';
import type { Admin } from '@/lib/types';
import AdminForm from './AdminForm';
import AdminPermissionsForm from './AdminPermissionsForm';

type AdminPaginatedResponse = {
  data: Admin[];
  total: number;
  current_page: number;
  last_page: number;
  from: number | null;
  to: number | null;
  per_page: number;
};

function initials(name?: string) {
  if (!name) return 'AD';
  return name
    .trim()
    .split(/\s+/)
    .map(p => p[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

export default function AdminAccountManager() {
  const [subView, setSubView] = useState<'list' | 'create' | 'edit' | 'permissions'>('list');
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [permissionAdmin, setPermissionAdmin] = useState<Admin | null>(null);

  const [items, setItems] = useState<Admin[]>([]);
  const [meta, setMeta] = useState<{
    total: number;
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
  }>({
    total: 0,
    current_page: 1,
    last_page: 1,
    from: null,
    to: null,
  });

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [loading, setLoading] = useState(false);
  const [activeMenu, setActiveMenu] = useState<number | null>(null);
  const [loggingInId, setLoggingInId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Close 3-dot menu on outside click
  useEffect(() => {
    function handleClickOutside() {
      setActiveMenu(null);
    }
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api<AdminPaginatedResponse>(
        `/admin-accounts?search=${encodeURIComponent(search)}&page=${page}&per_page=${perPage}`
      );
      setItems(response.data || []);
      setMeta({
        total: response.total ?? (response.data ? response.data.length : 0),
        current_page: response.current_page ?? page,
        last_page: response.last_page ?? 1,
        from: response.from ?? (response.data.length ? (page - 1) * perPage + 1 : 0),
        to: response.to ?? (response.data.length ? (page - 1) * perPage + response.data.length : 0),
      });
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setLoading(false);
    }
  }, [search, page, perPage]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleLoginAs(targetAdmin: Admin) {
    if (!targetAdmin.id) return;
    setActiveMenu(null);
    setLoggingInId(targetAdmin.id);

    try {
      // Store current super admin token safely
      const superTok = getAdminToken();

      const res = await api<{
        success: boolean;
        message?: string;
        data?: {
          token: string;
          super_admin_token?: string;
          super_admin_code?: string;
          redirect?: string;
          admin?: { id: number; name: string; email: string; role: string };
        };
      }>(`/admin-accounts/${targetAdmin.id}/login-as`, { method: 'POST' });

      const targetToken = res?.data?.token;
      if (targetToken) {
        const superCode = res?.data?.super_admin_code || 'R7pQmLxN2VKa';
        const superToken = res?.data?.super_admin_token || superTok;

        // Set target admin token
        setAdminToken(targetToken);

        // Save impersonation flags in storage & cookies
        try {
          localStorage.setItem('super_admin_impersonating', 'true');
          sessionStorage.setItem('super_admin_impersonating', 'true');
          document.cookie = 'super_admin_impersonating=true; path=/; max-age=7776000; SameSite=Lax';

          if (superToken) {
            localStorage.setItem('original_super_admin_token', superToken);
            sessionStorage.setItem('original_super_admin_token', superToken);
            document.cookie = `original_super_admin_token=${encodeURIComponent(superToken)}; path=/; max-age=7776000; SameSite=Lax`;
          }
          localStorage.setItem('original_super_admin_code', superCode);
          sessionStorage.setItem('original_super_admin_code', superCode);
          document.cookie = `original_super_admin_code=${encodeURIComponent(superCode)}; path=/; max-age=7776000; SameSite=Lax`;
        } catch {}

        void toast(res?.message || `Logged in as ${targetAdmin.name}. Redirecting to Admin Panel...`);

        setTimeout(() => {
          window.location.href = res?.data?.redirect || '/XqRkPmVzNt/dashboard';
        }, 300);
      } else {
        void toast('Could not login as admin. Token missing.', 'error');
      }
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setLoggingInId(null);
    }
  }

  async function handleRemove(item: Admin) {
    if (!item.id) return;
    setActiveMenu(null);
    if (!(await confirmDelete(`Are you sure you want to delete administrator "${item.name}"?`))) return;

    setDeletingId(item.id);
    try {
      await api(`/admin-accounts/${item.id}`, { method: 'DELETE' });
      void toast('Admin deleted successfully.');
      await load();
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setDeletingId(null);
    }
  }

  // Render Create Subview
  if (subView === 'create') {
    return (
      <AdminForm
        admin={null}
        onBack={() => setSubView('list')}
        onSaved={() => {
          setSubView('list');
          void load();
        }}
      />
    );
  }

  // Render Edit Subview
  if (subView === 'edit') {
    return (
      <AdminForm
        admin={editingAdmin}
        onBack={() => {
          setSubView('list');
          setEditingAdmin(null);
        }}
        onSaved={() => {
          setSubView('list');
          setEditingAdmin(null);
          void load();
        }}
      />
    );
  }

  // Render Permissions Subview
  if (subView === 'permissions' && permissionAdmin) {
    return (
      <AdminPermissionsForm
        admin={permissionAdmin}
        onBack={() => {
          setSubView('list');
          setPermissionAdmin(null);
        }}
        onSaved={() => {
          setSubView('list');
          setPermissionAdmin(null);
          void load();
        }}
      />
    );
  }

  return (
    <div className="upzet-users-view">
      {/* Top Breadcrumb Header */}
      <div className="upzet-breadcrumb-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 className="page-main-title">Admin Management</h1>
          <p className="card-subtitle" style={{ margin: '4px 0 0', color: 'var(--text-muted)' }}>
            Super Admin can manage administrative accounts, assign roles, and log in to regular admin panels.
          </p>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="upzet-metrics-row metrics-2-col" style={{ marginBottom: '20px' }}>
        <div className="upzet-metric-card">
          <div className="metric-icon-circle blue">
            <Users size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Administrators</span>
            <strong className="metric-value">{meta.total.toLocaleString()}</strong>
            <small className="text-muted">All active staff accounts</small>
          </div>
        </div>

        <div className="upzet-metric-card">
          <div className="metric-icon-circle green">
            <Shield size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Regular Admins</span>
            <strong className="metric-value">{meta.total.toLocaleString()}</strong>
            <small className="text-muted">Standard staff panels</small>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="upzet-card gridjs-table-card">
        {/* Table Header Bar */}
        <div className="card-header-flex">
          <div>
            <h3>Admin Accounts</h3>
            <p className="card-subtitle">Create, monitor, and configure administrator accounts.</p>
          </div>
          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void load()}
              disabled={loading}
              title="Refresh table"
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => {
                setEditingAdmin(null);
                setSubView('create');
              }}
            >
              <Plus size={16} />
              <span>Add New Admin</span>
            </button>
          </div>
        </div>

        {/* Search & Page Size Toolbar */}
        <div className="upzet-table-toolbar">
          <div className="search-input-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search admin name or email…"
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="flex-toolbar-right">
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

        {/* Grid.js Styled Table */}
        <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={loading}>
          <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '30%' }}>Name</th>
                <th style={{ width: '30%' }}>Email</th>
                <th style={{ width: '18%' }}>Role</th>
                <th style={{ width: '12%' }}>Created</th>
                <th className="text-right" style={{ width: '10%' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '40px' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                      <RefreshCw size={16} className="rotating" />
                      <span>Loading admin accounts…</span>
                    </div>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={5}>
                    <div className="upzet-empty-cell" style={{ textAlign: 'center', padding: '40px 20px' }}>
                      <Users size={32} className="text-muted" style={{ margin: '0 auto 8px' }} />
                      <p>No administrators found matching your search.</p>
                      {search && (
                        <button
                          className="upzet-btn-secondary"
                          onClick={() => {
                            setSearch('');
                            setPage(1);
                          }}
                        >
                          Clear search
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                items.map(admin => {
                  const isSuperAdmin = admin.role === 'super_admin';
                  return (
                    <tr key={admin.id ?? admin.email} className="gridjs-table-row">
                      {/* Name + Avatar */}
                      <td>
                        <div className="user-table-cell">
                          <div
                            className="avatar-initials-circle"
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '50%',
                              background: isSuperAdmin
                                ? 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)'
                                : 'linear-gradient(135deg, #0ea5e9 0%, #10b981 100%)',
                              color: '#fff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 700,
                              fontSize: '13px',
                              flexShrink: 0,
                            }}
                          >
                            {initials(admin.name)}
                          </div>
                          <div>
                            <strong className="user-name-title">{admin.name}</strong>
                            <small className="user-id-sub">
                              {isSuperAdmin ? 'Super Administrator' : `ID: #${admin.id ?? '—'}`}
                            </small>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td>
                        <span className="cell-email">{admin.email}</span>
                      </td>

                      {/* Role Badge */}
                      <td>
                        <span
                          className="upzet-badge"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: isSuperAdmin ? 'rgba(168, 85, 247, 0.12)' : 'rgba(14, 165, 233, 0.12)',
                            color: isSuperAdmin ? '#9333ea' : '#0284c7',
                            border: `1px solid ${isSuperAdmin ? 'rgba(168, 85, 247, 0.25)' : 'rgba(14, 165, 233, 0.25)'}`,
                          }}
                        >
                          <span
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '50%',
                              backgroundColor: isSuperAdmin ? '#9333ea' : '#0284c7',
                            }}
                          />
                          <span>{isSuperAdmin ? 'Super Admin' : 'Admin'}</span>
                        </span>
                      </td>

                      {/* Created Date */}
                      <td>
                        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          {admin.created_at ? new Date(admin.created_at).toLocaleDateString('en-IN') : '—'}
                        </span>
                      </td>

                      {/* 3-Dot Action Button with Dropdown */}
                      <td>
                        <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                          <button
                            type="button"
                            className="action-icon-btn"
                            title="Admin Actions"
                            disabled={loggingInId === admin.id || deletingId === admin.id}
                            onClick={e => {
                              e.stopPropagation();
                              if (!admin.id) return;
                              setActiveMenu(activeMenu === admin.id ? null : admin.id);
                            }}
                          >
                            <MoreVertical size={16} />
                          </button>

                          {activeMenu === admin.id && (
                            <div
                              className="upzet-dropdown"
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: '100%',
                                zIndex: 100,
                                minWidth: '170px',
                                boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                                borderRadius: '8px',
                                padding: '6px',
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border-color)',
                              }}
                              onClick={e => e.stopPropagation()}
                            >
                              {!isSuperAdmin ? (
                                <>
                                  {/* 1. Login as (Highlighted Blue Option) */}
                                  <button
                                    type="button"
                                    className="dropdown-menu-item"
                                    style={{
                                      color: '#0284c7',
                                      fontWeight: 600,
                                      background: 'rgba(2, 132, 199, 0.09)',
                                      border: '1px solid rgba(2, 132, 199, 0.2)',
                                      borderRadius: '6px',
                                      marginBottom: '4px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      width: '100%',
                                      textAlign: 'left',
                                      padding: '7px 10px',
                                      transition: 'all 0.15s ease',
                                    }}
                                    onClick={() => handleLoginAs(admin)}
                                    title={`Login as ${admin.name}`}
                                  >
                                    <LogIn size={14} style={{ color: '#0284c7' }} />
                                    <span>Login as</span>
                                  </button>

                                  {/* Permissions Option */}
                                  <button
                                    type="button"
                                    className="dropdown-menu-item"
                                    onClick={() => {
                                      setActiveMenu(null);
                                      setPermissionAdmin(admin);
                                      setSubView('permissions');
                                    }}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      width: '100%',
                                      padding: '7px 10px',
                                      borderRadius: '6px',
                                      color: 'var(--primary-teal)',
                                      fontWeight: 600,
                                      marginBottom: '4px',
                                    }}
                                    title={`Manage permissions for ${admin.name}`}
                                  >
                                    <ShieldCheck size={14} style={{ color: 'var(--primary-teal)' }} />
                                    <span>Permissions</span>
                                  </button>

                                  {/* 2. Edit Admin */}
                                  <button
                                    type="button"
                                    className="dropdown-menu-item"
                                    onClick={() => {
                                      setActiveMenu(null);
                                      setEditingAdmin(admin);
                                      setSubView('edit');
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

                                  {/* 3. Delete Admin */}
                                  <button
                                    type="button"
                                    className="dropdown-menu-item text-danger"
                                    onClick={() => handleRemove(admin)}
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
                                </>
                              ) : (
                                <div
                                  style={{
                                    padding: '8px 10px',
                                    fontSize: '12px',
                                    color: 'var(--text-muted)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                  }}
                                >
                                  <ShieldCheck size={14} style={{ color: '#9333ea' }} />
                                  <span>Super Admin (Protected)</span>
                                </div>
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

        {/* Grid.js Style Pagination Footer matching Users View */}
        <div className="gridjs-footer-pagination">
          <div className="gridjs-results-summary">
            Showing <strong>{meta.from ?? 0}</strong> to <strong>{meta.to ?? 0}</strong> of <strong>{meta.total}</strong> results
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
              const lastPage = meta.last_page || 1;
              const pages: number[] = [];
              const maxButtons = 5;
              let start = Math.max(1, page - 2);
              let end = Math.min(lastPage, start + maxButtons - 1);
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
              disabled={page >= (meta.last_page || 1) || loading}
              onClick={() => setPage(p => Math.min(meta.last_page || 1, p + 1))}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
