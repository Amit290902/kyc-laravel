'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  FileText,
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
import type { BlogPost, BlogPostList } from '@/lib/types';
import ShimmerTable from './ShimmerTable';

interface BlogManagerProps {
  reload?: number;
  onCreateClick: () => void;
  onEditClick: (blog: BlogPost) => void;
  onViewClick: (blog: BlogPost) => void;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canShow?: boolean;
}

export default function BlogManager({
  reload = 0,
  onCreateClick,
  onEditClick,
  onViewClick,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  canShow = true,
}: BlogManagerProps) {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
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

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const q = new URLSearchParams();
      if (search.trim()) q.set('search', search.trim());
      if (statusFilter) q.set('status', statusFilter);
      q.set('page', String(page));
      q.set('per_page', String(perPage));

      const res = await api<BlogPostList>(`/blogs?${q.toString()}`);
      setBlogs(res.data || []);
      setTotalPages(res.meta?.last_page || 1);
      setTotalRecords(res.meta?.total || 0);
      setFromRecord(res.meta?.from ?? ((page - 1) * perPage + 1));
      setToRecord(res.meta?.to ?? Math.min(page * perPage, res.meta?.total || 0));
      if (res.stats) {
        setStats(res.stats);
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
    void fetchBlogs();
  }, [fetchBlogs, reload]);

  // Toggle Active/Inactive Status
  const handleToggleStatus = async (blog: BlogPost) => {
    const isCurrentlyActive = blog.status === 'active' || blog.status === 'published';
    const nextStatus = isCurrentlyActive ? 'inactive' : 'active';
    setTogglingId(blog.id);
    try {
      await api(`/blogs/${blog.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: nextStatus }),
      });
      void toast(`Post status changed to ${nextStatus}.`);
      void fetchBlogs();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  // Delete Blog Post
  const handleDelete = async (blog: BlogPost) => {
    const confirmed = await confirmDelete(
      'Delete Blog Post?',
      `Are you sure you want to permanently delete "${blog.title}"?`
    );
    if (!confirmed) return;

    try {
      await api(`/blogs/${blog.id}`, { method: 'DELETE' });
      void toast('Blog post deleted successfully.');
      void fetchBlogs();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  };

  // Pagination buttons logic (consistent with other CRUDs)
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
      {/* 1. TOP METRICS ROW (Identical to Users & Services) */}
      <div className="upzet-metrics-row">
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === '' ? 'active-blue' : ''}`}
          onClick={() => {
            setStatusFilter('');
            setPage(1);
          }}
        >
          <div className="metric-icon-circle blue">
            <FileText size={20} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Articles</span>
            <strong className="metric-value">{stats.total.toLocaleString()}</strong>
            <small className="text-muted">Research & blog posts</small>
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
            <span className="metric-label">Active / Published</span>
            <strong className="metric-value">{stats.active.toLocaleString()}</strong>
            <small className="text-muted">Live on website Research</small>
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
            <span className="metric-label">Inactive / Draft</span>
            <strong className="metric-value">{stats.inactive.toLocaleString()}</strong>
            <small className="text-muted">Hidden from public view</small>
          </div>
        </div>
      </div>

      {/* 2. DIRECTORY CARD (Grid.js standard container) */}
      <div className="upzet-card gridjs-table-card">
        {/* Header Bar */}
        <div className="card-header-flex">
          <div>
            <h3>Blog Post Directory</h3>
          </div>
          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void fetchBlogs()}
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
                onClick={onCreateClick}
              >
                <Plus size={16} />
                <span>Add Blog Post</span>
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
              placeholder="Search title, slug, or content…"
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
              <option value="active">Active / Published</option>
              <option value="inactive">Inactive / Draft</option>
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

        {/* 3. TABLE - ALL DATA IN ONE LINE PER ROW */}
        <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={loading}>
          <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '45px' }}>
                  <div className="gridjs-th-content">
                    <span>#</span>
                  </div>
                </th>
                <th style={{ width: '28%' }}>
                  <div className="gridjs-th-content">
                    <span>Title</span>
                  </div>
                </th>
                <th style={{ width: '18%' }}>
                  <div className="gridjs-th-content">
                    <span>Slug</span>
                  </div>
                </th>
                <th style={{ width: '13%' }}>
                  <div className="gridjs-th-content">
                    <span>Category</span>
                  </div>
                </th>
                <th style={{ width: '13%' }}>
                  <div className="gridjs-th-content">
                    <span>Published</span>
                  </div>
                </th>
                <th style={{ width: '14%', minWidth: '120px' }}>
                  <div className="gridjs-th-content">
                    <span>Status</span>
                  </div>
                </th>
                <th style={{ width: '120px', minWidth: '120px', textAlign: 'right', paddingRight: '16px' }}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <ShimmerTable rowCount={Math.min(perPage, 5)} />
              ) : loadError ? (
                <tr>
                  <td colSpan={7}>
                    <div className="upzet-empty-cell error">
                      <XCircle size={32} className="text-danger" />
                      <p>{loadError}</p>
                      <button className="upzet-btn-secondary" onClick={() => void fetchBlogs()}>
                        Try again
                      </button>
                    </div>
                  </td>
                </tr>
              ) : blogs.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="upzet-empty-cell">
                      <FileText size={32} className="text-muted" />
                      <p>No blog posts found matching your criteria.</p>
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
                blogs.map((post) => {
                  const isActive = post.status === 'active' || post.status === 'published';

                  return (
                    <tr key={post.id} className="gridjs-table-row">
                      {/* ID */}
                      <td>
                        <code className="detail-code">#{post.id}</code>
                      </td>

                      {/* Title - ONE LINE with Thumbnail */}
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
                          onClick={() => onViewClick(post)}
                        >
                          {post.featured_image_url ? (
                            <img
                              src={post.featured_image_url}
                              alt={post.title}
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: 6,
                                objectFit: 'cover',
                                border: '1px solid var(--border-color)',
                                flexShrink: 0,
                              }}
                              onError={(e) => {
                                (e.target as HTMLElement).style.display = 'none';
                              }}
                            />
                          ) : (
                            <span
                              className="avatar-xs"
                              style={{
                                background: '#eff6ff',
                                color: '#2563eb',
                                fontSize: 13,
                                fontWeight: 700,
                                flexShrink: 0,
                                width: 34,
                                height: 34,
                              }}
                            >
                              <FileText size={16} />
                            </span>
                          )}
                          <strong
                            className="user-name-title"
                            style={{
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              maxWidth: '380px',
                            }}
                            title={post.title}
                          >
                            {post.title}
                          </strong>
                        </div>
                      </td>

                      {/* Slug - ONE LINE */}
                      <td>
                        <span
                          className="font-mono text-xs text-muted"
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            display: 'block',
                          }}
                          title={`/${post.slug}`}
                        >
                          /{post.slug}
                        </span>
                      </td>

                      {/* Category - ONE LINE */}
                      <td>
                        <span className="badge-pill-soft blue" style={{ whiteSpace: 'nowrap' }}>
                          {post.category?.name || 'General'}
                        </span>
                      </td>

                      {/* Published Date - ONE LINE */}
                      <td>
                        <span className="font-mono text-xs" style={{ whiteSpace: 'nowrap' }}>
                          {post.published_at
                            ? post.published_at.substring(0, 10)
                            : (post.created_at ? post.created_at.substring(0, 10) : '—')}
                        </span>
                      </td>

                      {/* Status - ONE LINE Pill Button */}
                      <td style={{ whiteSpace: 'nowrap', paddingRight: '16px' }}>
                        {canEdit ? (
                          <button
                            type="button"
                            disabled={togglingId === post.id}
                            onClick={() => void handleToggleStatus(post)}
                            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                            title="Click to toggle status"
                          >
                            <span className={`status-pill ${isActive ? 'active' : 'inactive'}`}>
                              <span className={`status-dot ${isActive ? 'active' : 'inactive'}`} />
                              <span className="capitalize">{isActive ? 'Active' : 'Inactive'}</span>
                            </span>
                          </button>
                        ) : (
                          <span className={`status-pill ${isActive ? 'active' : 'inactive'}`}>
                            <span className={`status-dot ${isActive ? 'active' : 'inactive'}`} />
                            <span className="capitalize">{isActive ? 'Active' : 'Inactive'}</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap', paddingLeft: '24px', paddingRight: '16px' }}>
                        <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                          {(canShow || canEdit || canDelete) && (
                            <button
                              type="button"
                              className="action-icon-btn"
                              title="Blog Actions"
                              onClick={e => {
                                e.stopPropagation();
                                setActiveMenu(activeMenu === post.id ? null : post.id);
                              }}
                            >
                              <MoreVertical size={16} />
                            </button>
                          )}

                          {activeMenu === post.id && (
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
                              onClick={e => e.stopPropagation()}
                            >
                              {canShow && (
                                <button
                                  type="button"
                                  className="dropdown-menu-item"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    onViewClick(post);
                                  }}
                                >
                                  <Eye size={14} />
                                  <span>View Post</span>
                                </button>
                              )}
                              {canEdit && (
                                <button
                                  type="button"
                                  className="dropdown-menu-item"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    onEditClick(post);
                                  }}
                                >
                                  <Pencil size={14} />
                                  <span>Edit Post</span>
                                </button>
                              )}
                              {canDelete && (
                                <>
                                  {(canShow || canEdit) && <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />}
                                  <button
                                    type="button"
                                    className="dropdown-menu-item text-danger"
                                    onClick={() => {
                                      setActiveMenu(null);
                                      void handleDelete(post);
                                    }}
                                  >
                                    <Trash2 size={14} />
                                    <span>Delete Post</span>
                                  </button>
                                </>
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

        {/* 4. FOOTER PAGINATION (Standard Grid.js style) */}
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
