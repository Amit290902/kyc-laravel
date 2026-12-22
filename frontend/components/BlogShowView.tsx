'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Calendar,
  User as UserIcon,
  Tag,
  FolderKanban,
  FileText,
  Hash,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast, confirmDelete } from '@/lib/alerts';
import { formatDate } from '@/lib/format';
import type { BlogPost } from '@/lib/types';

interface BlogShowViewProps {
  blog: BlogPost;
  onBack: () => void;
  onEdit: (blog: BlogPost) => void;
  onDelete: (blog: BlogPost) => void;
}

export default function BlogShowView({
  blog,
  onBack,
  onEdit,
  onDelete,
}: BlogShowViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  const handleDelete = async () => {
    const confirmed = await confirmDelete(
      'Delete Blog Post?',
      `Are you sure you want to permanently delete "${blog.title}"?`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await api(`/blogs/${blog.id}`, { method: 'DELETE' });
      void toast('Blog post deleted successfully.');
      onDelete(blog);
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const isActive = blog.status === 'active' || blog.status === 'published';

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">Blog Post: {blog.title}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to Blog Posts"
            aria-label="Back to Blog Posts"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Blog Posts
            </button>
            <span className="crumb-sep">/</span>
            <strong>{blog.title}</strong>
          </div>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="upzet-card" style={{ maxWidth: '880px', margin: '0 auto', width: '100%', padding: '28px' }}>
        {/* Top Badges */}
        <div className="dialog-top-bar" style={{ marginBottom: '20px' }}>
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">RESEARCH ARTICLE</span>
            <span className={`status-pill ${isActive ? 'active' : 'inactive'}`}>
              <span className={`status-dot ${isActive ? 'active' : 'inactive'}`} />
              <span className="capitalize">{isActive ? 'Active / Published' : 'Inactive / Draft'}</span>
            </span>
          </div>
        </div>

        {/* Featured Image Banner or Avatar */}
        {blog.featured_image_url ? (
          <div style={{ width: '100%', maxHeight: '320px', borderRadius: '12px', overflow: 'hidden', marginBottom: '20px', background: 'var(--bg-app)', border: '1px solid var(--border-color)' }}>
            <img
              src={blog.featured_image_url}
              alt={blog.title}
              style={{ width: '100%', height: '320px', objectFit: 'cover' }}
            />
          </div>
        ) : (
          <div className="user-show-profile" style={{ marginBottom: '16px' }}>
            <div className="show-avatar-large">
              <span className="show-avatar-initials">
                <FileText size={28} />
              </span>
            </div>
          </div>
        )}

        {/* Profile Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <h2 className="show-user-name" style={{ fontSize: '22px', fontWeight: 800, marginBottom: '6px', lineHeight: 1.35 }}>
            {blog.title}
          </h2>
          <span className="show-user-role" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Published by {blog.author?.name || 'Research Desk'} {blog.published_at ? `on ${formatDate(blog.published_at)}` : ''}
          </span>
        </div>

        {/* Detail Items List */}
        <div className="user-show-details-list" style={{ marginBottom: '28px' }}>
          {/* Category */}
          <div className="detail-row">
            <div className="detail-label">
              <Tag size={15} />
              <span>Category</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value font-medium">{blog.category?.name || 'Uncategorized'}</span>
            </div>
          </div>

          {/* Author */}
          <div className="detail-row">
            <div className="detail-label">
              <UserIcon size={15} />
              <span>Author</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{blog.author?.name || 'Research Desk'}</span>
            </div>
          </div>

          {/* Slug URL with copy and open button */}
          <div className="detail-row">
            <div className="detail-label">
              <FolderKanban size={15} />
              <span>Slug URL</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">/blog/{blog.slug}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(`/blog/${blog.slug}`, 'Slug URL')}
                title="Copy slug URL"
              >
                {copiedKey === 'Slug URL' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
              <a
                href={`/blog/${blog.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="copy-icon-btn"
                title="View public research article"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              >
                <ExternalLink size={14} />
              </a>
            </div>
          </div>

          {/* Excerpt */}
          {blog.excerpt && (
            <div className="detail-row" style={{ alignItems: 'flex-start' }}>
              <div className="detail-label" style={{ marginTop: '2px' }}>
                <FileText size={15} />
                <span>Excerpt</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value" style={{ fontStyle: 'italic', color: 'var(--text-main)', lineHeight: 1.6 }}>
                  {blog.excerpt}
                </span>
              </div>
            </div>
          )}

          {/* Full Article Content */}
          <div className="detail-row" style={{ alignItems: 'flex-start' }}>
            <div className="detail-label" style={{ marginTop: '2px' }}>
              <FileText size={15} />
              <span>Article Content</span>
            </div>
            <div className="detail-value-wrap" style={{ display: 'block', width: '100%' }}>
              <div
                className="prose show-rendered-html"
                style={{
                  background: 'var(--bg-app)',
                  padding: '18px 20px',
                  borderRadius: '10px',
                  border: '1px solid var(--border-color)',
                  fontSize: '14px',
                  lineHeight: 1.8,
                  maxHeight: '480px',
                  overflowY: 'auto',
                  color: 'var(--text-main)',
                }}
                dangerouslySetInnerHTML={{ __html: blog.content }}
              />
            </div>
          </div>

          {/* SEO Meta Title */}
          {blog.meta_title && (
            <div className="detail-row">
              <div className="detail-label">
                <Sparkles size={15} />
                <span>Meta Title</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value">{blog.meta_title}</span>
              </div>
            </div>
          )}

          {/* SEO Meta Description */}
          {blog.meta_description && (
            <div className="detail-row" style={{ alignItems: 'flex-start' }}>
              <div className="detail-label" style={{ marginTop: '2px' }}>
                <FileText size={15} />
                <span>Meta Description</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value" style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
                  {blog.meta_description}
                </span>
              </div>
            </div>
          )}

          {/* Status */}
          <div className="detail-row">
            <div className="detail-label">
              {isActive ? (
                <CheckCircle2 size={15} className="text-emerald-500" />
              ) : (
                <XCircle size={15} className="text-amber-500" />
              )}
              <span>Status</span>
            </div>
            <div className="detail-value-wrap">
              <span className={`upzet-badge ${isActive ? 'active' : 'inactive'}`}>
                <span className={`status-dot ${isActive ? 'active' : 'inactive'}`} />
                <span>{isActive ? 'Published / Active' : 'Draft / Inactive'}</span>
              </span>
            </div>
          </div>

          {/* Published At */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Published At</span>
            </div>
            <div className="detail-value-wrap">
              <span>{blog.published_at ? formatDate(blog.published_at) : 'Draft / Unpublished'}</span>
            </div>
          </div>

          {/* Record Info */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Record Info</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code">ID: #{blog.id}</code>
              {blog.created_at && (
                <small className="text-muted ml-2">Created: {formatDate(blog.created_at)}</small>
              )}
              {blog.updated_at && (
                <small className="text-muted ml-2">&bull; Updated: {formatDate(blog.updated_at)}</small>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          className="dialog-actions-row"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--border-color)',
            paddingTop: '18px',
          }}
        >
          <button type="button" className="upzet-btn-secondary" onClick={onBack}>
            Back to List
          </button>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => onEdit(blog)}
            >
              <Pencil size={15} />
              <span>Edit Post</span>
            </button>
            <button
              type="button"
              className="action-icon-btn danger"
              onClick={handleDelete}
              title="Delete Post"
              disabled={deleting}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
