'use client';

import { useState, useEffect } from 'react';
import {
  FolderTree,
  Plus,
  Pencil,
  Trash2,
  RefreshCw,
  Search,
  FileText,
  Layers,
  MoreVertical,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import type { ContentType } from '@/lib/types';
import ShimmerTable from './ShimmerTable';

interface ContentTypeManagerProps {
  onCreateClick: () => void;
  onEditClick: (ct: ContentType) => void;
  onManageContents?: (ct: ContentType) => void;
  reload?: number;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}

export default function ContentTypeManager({
  onCreateClick,
  onEditClick,
  onManageContents,
  reload = 0,
  canCreate = true,
  canEdit = true,
  canDelete = true,
}: ContentTypeManagerProps) {
  const [types, setTypes] = useState<ContentType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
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

  useEffect(() => {
    void loadTypes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload]);

  async function loadTypes() {
    setLoading(true);
    try {
      const res = await api<{ data: { data: ContentType[]; meta: { total: number } } }>('/content-types?per_page=100');
      setTypes(res.data.data);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(ct: ContentType) {
    const ok = await confirmDelete(
      `Delete Content Type "${ct.name}"?`,
      'This will also delete all associated content fields under this type.'
    );
    if (!ok) return;

    try {
      await api(`/content-types/${ct.id}`, { method: 'DELETE' });
      void toast('Content type deleted.');
      void loadTypes();
    } catch (err) {
      void toast(errorMessage(err), 'error');
    }
  }

  const filteredTypes = types.filter(t => {
    const q = search.toLowerCase();
    return !q || t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q);
  });

  return (
    <div className="upzet-users-view">
      <div className="upzet-card gridjs-table-card">
        <div className="card-header-flex">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FolderTree size={22} className="text-teal-600" />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Content Types</h2>
            </div>
            <p className="card-subtitle" style={{ marginTop: '4px' }}>
              Manage website pages and content groups (e.g. Home, About, Services, Pricing, Contact).
            </p>
          </div>

          <div className="flex-gap-buttons">
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={() => void loadTypes()}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? 'rotating' : ''} />
              <span>Refresh</span>
            </button>
            {canCreate && (
              <button type="button" className="upzet-btn-primary" onClick={onCreateClick}>
                <Plus size={16} />
                <span>Add Content Type</span>
              </button>
            )}
          </div>
        </div>

        {/* Toolbar */}
        <div className="upzet-table-toolbar">
          <div className="search-input-box" style={{ maxWidth: '320px' }}>
            <Search size={15} />
            <input
              type="text"
              placeholder="Search content type name or slug…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* Table */}
        <div className="upzet-table-scroll gridjs-table-wrapper" aria-busy={loading}>
          <table className="upzet-table gridjs-table" style={{ tableLayout: 'fixed', width: '100%' }}>
            <thead>
              <tr>
                <th style={{ width: '50px' }}>S.No</th>
                <th style={{ width: '25%' }}>Name / Label</th>
                <th style={{ width: '16%' }}>Slug</th>
                <th style={{ width: '28%' }}>Description</th>
                <th style={{ width: '10%' }}>Fields</th>
                <th style={{ width: '11%' }}>Status</th>
                <th className="text-right" style={{ width: '10%' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <ShimmerTable rowCount={5} />
              ) : filteredTypes.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '32px' }}>
                    <p className="text-muted">No content types found.</p>
                  </td>
                </tr>
              ) : (
                filteredTypes.map((ct, idx) => (
                  <tr key={ct.id} className="gridjs-table-row">
                    <td>{idx + 1}</td>
                    <td>
                      <div
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: onManageContents ? 'pointer' : 'default' }}
                        onClick={() => onManageContents?.(ct)}
                        title={onManageContents ? `View & Manage ${ct.name} Contents` : undefined}
                      >
                        <FileText size={16} className="text-teal-600" />
                        <strong style={{ color: onManageContents ? 'var(--text-main)' : undefined }}>
                          {ct.name}
                        </strong>
                      </div>
                    </td>
                    <td>
                      <code className="font-mono text-xs" style={{ background: 'var(--bg-app)', padding: '2px 6px', borderRadius: '4px' }}>
                        /{ct.slug}
                      </code>
                    </td>
                    <td>
                      <span className="text-muted">{ct.description || '—'}</span>
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={() => onManageContents?.(ct)}
                        title={`Manage ${ct.contents_count ?? 0} contents for ${ct.name}`}
                        style={{
                          padding: '2px 8px',
                          borderRadius: '10px',
                          background: 'rgba(14, 165, 233, 0.1)',
                          color: '#0284c7',
                          fontWeight: 600,
                          fontSize: '12px',
                          border: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        {ct.contents_count ?? 0} items
                      </button>
                    </td>
                    <td>
                      <span className={`upzet-badge ${ct.status}`}>
                        <span className={`status-dot ${ct.status}`} />
                        <span className="capitalize">
                          {ct.status ? ct.status.charAt(0).toUpperCase() + ct.status.slice(1) : ''}
                        </span>
                      </span>
                    </td>
                    <td>
                      <div style={{ position: 'relative', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="action-icon-btn"
                          title="Type Actions"
                          onClick={e => {
                            e.stopPropagation();
                            setActiveMenu(activeMenu === ct.id ? null : ct.id);
                          }}
                        >
                          <MoreVertical size={16} />
                        </button>

                        {activeMenu === ct.id && (
                          <div
                            className="upzet-dropdown"
                            style={{
                              position: 'absolute',
                              right: 0,
                              top: '100%',
                              zIndex: 100,
                              minWidth: '160px',
                              boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                              borderRadius: '8px',
                              padding: '6px',
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border-color)',
                            }}
                            onClick={e => e.stopPropagation()}
                          >
                            {onManageContents && (
                              <button
                                type="button"
                                className="dropdown-menu-item"
                                onClick={() => {
                                  setActiveMenu(null);
                                  onManageContents(ct);
                                }}
                              >
                                <Layers size={14} className="text-teal-600" />
                                <span>Manage Contents</span>
                              </button>
                            )}
                            {canEdit && (
                              <button
                                type="button"
                                className="dropdown-menu-item"
                                onClick={() => {
                                  setActiveMenu(null);
                                  onEditClick(ct);
                                }}
                              >
                                <Pencil size={14} />
                                <span>Edit Type</span>
                              </button>
                            )}
                            {canDelete && (
                              <>
                                {(onManageContents || canEdit) && <hr style={{ margin: '4px 0', borderColor: 'var(--border-color)' }} />}
                                <button
                                  type="button"
                                  className="dropdown-menu-item text-danger"
                                  onClick={() => {
                                    setActiveMenu(null);
                                    void handleDelete(ct);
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
