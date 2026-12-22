'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  Plus,
  Pencil,
  Trash2,
  Lock,
  RefreshCw,
  Search,
  Globe,
  Layers,
  FolderTree,
  Eye,
  CheckCircle2,
  XCircle,
  Hash,
  Image as ImageIcon,
  MousePointerClick,
  Link as LinkIcon,
  MoreVertical,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import type { ContentType, ContentItem } from '@/lib/types';
import ShimmerTable from './ShimmerTable';

interface WebsiteContentManagerProps {
  reload?: number;
  initialTypeId?: number | null;
  onCreateClick: (typeId?: number | null) => void;
  onEditClick: (item: ContentItem) => void;
  onViewClick: (item: ContentItem) => void;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  canShow?: boolean;
}

export default function WebsiteContentManager({
  reload = 0,
  initialTypeId,
  onCreateClick,
  onEditClick,
  onViewClick,
  canCreate = true,
  canEdit = true,
  canDelete = true,
  canShow = true,
}: WebsiteContentManagerProps) {
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [selectedTypeId, setSelectedTypeId] = useState<number | ''>(initialTypeId ?? '');
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [activeSection, setActiveSection] = useState<string>('all');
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

  // Sync initialTypeId if changed from parent
  useEffect(() => {
    if (initialTypeId !== undefined && initialTypeId !== null) {
      setSelectedTypeId(initialTypeId);
    }
  }, [initialTypeId]);

  // Load Content Types
  useEffect(() => {
    void loadTypes();
  }, []);

  async function loadTypes() {
    setLoadingTypes(true);
    try {
      const res = await api<{ data: { data: ContentType[] } }>('/content-types?per_page=100');
      setContentTypes(res.data.data);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setLoadingTypes(false);
    }
  }

  // Load Content Items
  useEffect(() => {
    void loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTypeId, statusFilter, reload]);

  async function loadItems() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedTypeId) {
        params.append('content_type_id', String(selectedTypeId));
      }
      if (statusFilter !== 'all') {
        params.append('status', statusFilter);
      }
      const queryString = params.toString() ? `?${params.toString()}` : '';
      const res = await api<{ data: { contents: ContentItem[] } } | { data: ContentItem[] }>(`/contents${queryString}`);

      let list: ContentItem[] = [];
      if ('data' in res && res.data) {
        if (Array.isArray(res.data)) {
          list = res.data;
        } else if ('contents' in res.data && Array.isArray(res.data.contents)) {
          list = res.data.contents;
        }
      }
      setItems(list);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(item: ContentItem) {
    if (item.is_protected) {
      void toast('This structural field is protected and cannot be deleted.', 'error');
      return;
    }

    const ok = await confirmDelete(
      `Delete Content Item "${item.label}"?`,
      'This will remove this dynamic section item from the website.'
    );
    if (!ok) return;

    try {
      await api(`/contents/${item.id}`, { method: 'DELETE' });
      void toast('Content item deleted successfully.');
      void loadItems();
      void loadTypes(); // refresh counts
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  }

  // Available sections for current item set
  const sections = useMemo(() => {
    const set = new Set<string>();
    items.forEach(i => {
      if (i.section) set.add(i.section);
    });
    return Array.from(set);
  }, [items]);

  // Client-side filtered list (search & section)
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSection = activeSection === 'all' || item.section === activeSection;
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        item.section.toLowerCase().includes(q) ||
        (item.value && item.value.toLowerCase().includes(q));
      return matchesSection && matchesSearch;
    });
  }, [items, activeSection, search]);

  // Statistics
  const totalCount = items.length;
  const activeCount = items.filter(i => i.status === 'active').length;
  const inactiveCount = items.filter(i => i.status === 'inactive').length;

  return (
    <div className="upzet-users-view">
      {/* 1. TOP METRICS ROW (Matching Project's Consistent Pattern) */}
      <div className="upzet-metrics-row">
        {/* Total Content Items */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'all' ? 'active-blue' : ''}`}
          onClick={() => {
            setStatusFilter('all');
            setActiveSection('all');
          }}
        >
          <div className="metric-icon-circle blue">
            <Globe size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Total Content</span>
            <strong className="metric-value">{totalCount.toLocaleString()}</strong>
            <small className="text-muted">
              {selectedTypeId
                ? `Under ${contentTypes.find(t => t.id === selectedTypeId)?.name ?? 'Selected Page'}`
                : 'Across all website pages'}
            </small>
          </div>
        </div>

        {/* Active Content */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'active' ? 'active-green' : ''}`}
          onClick={() => {
            setStatusFilter('active');
            setActiveSection('all');
          }}
        >
          <div className="metric-icon-circle green">
            <CheckCircle2 size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Active Items</span>
            <strong className="metric-value">{activeCount.toLocaleString()}</strong>
            <small className="text-muted">Published to public website</small>
          </div>
        </div>

        {/* Inactive Content */}
        <div
          className={`upzet-metric-card filter-card-clickable ${statusFilter === 'inactive' ? 'active-orange' : ''}`}
          onClick={() => {
            setStatusFilter('inactive');
            setActiveSection('all');
          }}
        >
          <div className="metric-icon-circle orange">
            <XCircle size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Inactive Items</span>
            <strong className="metric-value">{inactiveCount.toLocaleString()}</strong>
            <small className="text-muted">Hidden or draft content</small>
          </div>
        </div>

        {/* Parent Content Types */}
        <div
          className="upzet-metric-card filter-card-clickable"
          onClick={() => {
            setSelectedTypeId('');
            setStatusFilter('all');
            setActiveSection('all');
          }}
        >
          <div className="metric-icon-circle teal">
            <FolderTree size={22} />
          </div>
          <div className="metric-info">
            <span className="metric-label">Parent Pages</span>
            <strong className="metric-value">{contentTypes.length.toLocaleString()}</strong>
            <small className="text-muted">Content Types defined</small>
          </div>
        </div>
      </div>

      {/* 2. MAIN TABLE CARD */}
      <div className="upzet-card gridjs-table-card">
        {/* Card Header */}
        <div className="card-header-flex">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Layers size={22} className="text-teal-600" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {selectedTypeId
                  ? `${contentTypes.find(t => t.id === selectedTypeId)?.name ?? 'Page'} Contents`
                  : 'Website Contents Management'}
              </h2>
            </div>
            <p className="card-subtitle" style={{ marginTop: '4px' }}>
              Manage website sections, hero banners, text blocks, and images grouped by parent Content Type.
            </p>
          </div>

          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => {
                void loadItems();
                void loadTypes();
              }}
              disabled={loading}
              title="Refresh Content Table"
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
            {canCreate && (
              <button
                type="button"
                className="upzet-btn-primary"
                onClick={() => onCreateClick(selectedTypeId || null)}
              >
                <Plus size={16} />
                <span>Add New Content</span>
              </button>
            )}
          </div>
        </div>

        {/* 3. PARENT CONTENT TYPE TABS (Category Type -> Category pattern) */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            borderBottom: '1px solid var(--border-color)',
            paddingBottom: '12px',
            marginTop: '16px',
            overflowX: 'auto',
          }}
        >
          <button
            type="button"
            onClick={() => {
              setSelectedTypeId('');
              setActiveSection('all');
            }}
            style={{
              padding: '7px 14px',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '13px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              background: selectedTypeId === '' ? 'var(--sidebar-active)' : 'transparent',
              color: selectedTypeId === '' ? '#ffffff' : 'var(--text-muted)',
              border: '1px solid',
              borderColor: selectedTypeId === '' ? 'var(--sidebar-active)' : 'var(--border-color)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            <Globe size={15} />
            <span>All Pages</span>
          </button>

          {contentTypes.map(ct => (
            <button
              key={ct.id}
              type="button"
              onClick={() => {
                setSelectedTypeId(ct.id);
                setActiveSection('all');
              }}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                background: selectedTypeId === ct.id ? 'var(--sidebar-active)' : 'transparent',
                color: selectedTypeId === ct.id ? '#ffffff' : 'var(--text-muted)',
                border: '1px solid',
                borderColor: selectedTypeId === ct.id ? 'var(--sidebar-active)' : 'var(--border-color)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.15s ease',
              }}
            >
              <FileText size={15} />
              <span>{ct.name}</span>
              {ct.contents_count !== undefined && (
                <span
                  style={{
                    fontSize: '11px',
                    padding: '2px 6px',
                    borderRadius: '10px',
                    background: selectedTypeId === ct.id ? 'rgba(255,255,255,0.25)' : 'var(--border-color)',
                    color: selectedTypeId === ct.id ? '#ffffff' : 'var(--text-muted)',
                  }}
                >
                  {ct.contents_count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* 4. TOOLBAR WITH FILTERS */}
        <div className="upzet-table-toolbar" style={{ marginTop: '16px' }}>
          {/* Search */}
          <div className="search-input-box" style={{ maxWidth: '320px' }}>
            <Search size={16} />
            <input
              type="text"
              placeholder="Search title, section, content…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <div className="flex-toolbar-right">
            {/* Parent Content Type Dropdown */}
            <select
              className="upzet-select"
              value={selectedTypeId}
              onChange={e => {
                setSelectedTypeId(e.target.value ? Number(e.target.value) : '');
                setActiveSection('all');
              }}
            >
              <option value="">All Content Types (Pages)</option>
              {contentTypes.map(ct => (
                <option key={ct.id} value={ct.id}>
                  {ct.name}
                </option>
              ))}
            </select>

            {/* Section Filter Dropdown */}
            {sections.length > 0 && (
              <select
                className="upzet-select"
                value={activeSection}
                onChange={e => setActiveSection(e.target.value)}
              >
                <option value="all">All Sections ({items.length})</option>
                {sections.map(s => (
                  <option key={s} value={s}>
                    {s} ({items.filter(i => i.section === s).length})
                  </option>
                ))}
              </select>
            )}

            {/* Status Dropdown */}
            <select
              className="upzet-select"
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* 5. TABLE */}
        <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={loading}>
          <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '45px' }}>S.No</th>
                <th style={{ width: '28%' }}>Section & Content Title</th>
                <th style={{ width: '16%' }}>Parent Page</th>
                <th style={{ width: '11%' }}>Type</th>
                <th style={{ width: '26%' }}>Content Value</th>
                <th style={{ width: '7%' }}>Sort</th>
                <th style={{ width: '10%' }}>Status</th>
                <th className="text-right" style={{ width: '10%' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <ShimmerTable rowCount={5} />
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <Layers size={36} className="text-muted" style={{ margin: '0 auto 12px' }} />
                    <h3 style={{ fontSize: '15px', fontWeight: 600, marginBottom: '6px' }}>No Content Found</h3>
                    <p className="text-muted" style={{ fontSize: '13px', maxWidth: '420px', margin: '0 auto 16px' }}>
                      {search
                        ? 'No content items match your search filter.'
                        : 'There are no content items created for this selection yet.'}
                    </p>
                    {canCreate && (
                      <button
                        type="button"
                        className="upzet-btn-primary"
                        onClick={() => onCreateClick(selectedTypeId || null)}
                      >
                        <Plus size={15} />
                        <span>Add First Content Item</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item, idx) => (
                  <tr key={item.id} className="gridjs-table-row">
                    <td>{idx + 1}</td>
                    <td>
                      <div>
                        <strong className="user-name-title" style={{ fontSize: '13.5px' }}>
                          {item.label}
                        </strong>
                        <small className="text-muted" style={{ display: 'block', fontSize: '11px', marginTop: '2px' }}>
                          {item.section}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <FolderTree size={14} className="text-teal-600" />
                        <span style={{ fontSize: '13px', fontWeight: 600 }}>
                          {item.content_type_name || '—'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="detail-code font-mono uppercase" style={{ fontSize: '11px' }}>
                        {item.type}
                      </span>
                    </td>
                    <td>
                      <div
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--text-main)',
                          maxWidth: '100%',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {item.type === 'image' ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                            <ImageIcon size={14} className="text-teal-600" />
                            <small className="font-mono text-xs">{item.image_path || item.value || 'No image'}</small>
                          </span>
                        ) : item.type === 'button_text' ? (
                          <span className="badge-pill-soft teal">
                            <MousePointerClick size={12} style={{ marginRight: '4px' }} />
                            {item.value || 'Button'}
                          </span>
                        ) : item.type === 'url' ? (
                          <span style={{ color: '#0284c7' }}>
                            <LinkIcon size={12} style={{ display: 'inline', marginRight: '4px' }} />
                            {item.value || '—'}
                          </span>
                        ) : (
                          <span>{item.value ? (item.value.length > 60 ? `${item.value.slice(0, 60)}…` : item.value) : '—'}</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className="detail-code">#{item.sort_order}</span>
                    </td>
                    <td>
                      <span className={`upzet-badge ${item.status}`}>
                        <span className={`status-dot ${item.status}`} />
                        <span className="capitalize">
                          {item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1) : ''}
                        </span>
                      </span>
                    </td>
                    <td>
                      <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="action-icon-btn"
                          title="Content Actions"
                          onClick={e => {
                            e.stopPropagation();
                            setActiveMenu(activeMenu === item.id ? null : item.id);
                          }}
                        >
                          <MoreVertical size={16} />
                        </button>

                        {activeMenu === item.id && (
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
                              <button
                                type="button"
                                className="dropdown-menu-item"
                                onClick={() => {
                                  setActiveMenu(null);
                                  onEditClick(item);
                                }}
                              >
                                <Pencil size={14} />
                                <span>Edit Content</span>
                              </button>
                            )}
                            {canDelete && !item.is_protected && (
                              <>
                                {(canShow || canEdit) && <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />}
                                <button
                                  type="button"
                                  className="dropdown-menu-item text-danger"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    void handleDelete(item);
                                  }}
                                >
                                  <Trash2 size={14} />
                                  <span>Delete</span>
                                </button>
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
      </div>
    </div>
  );
}
