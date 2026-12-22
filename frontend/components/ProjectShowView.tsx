'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Copy,
  Check,
  Pencil,
  Trash2,
  FolderKanban,
  ExternalLink,
  Calendar,
  Hash,
  Key,
  Globe,
  Tag,
  Briefcase,
  FileText,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { Project } from '@/lib/types';

interface ProjectShowViewProps {
  project: Project;
  onBack: () => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}

export default function ProjectShowView({
  project,
  onBack,
  onEdit,
  onDelete,
}: ProjectShowViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">Project: {project.title}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            title="Back to Projects"
            aria-label="Back to Projects"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Projects
            </button>
            <span className="crumb-sep">/</span>
            <strong>{project.title}</strong>
          </div>
        </div>
      </div>

      {/* Main Details Card */}
      <div className="upzet-card" style={{ maxWidth: '840px', margin: '0 auto', width: '100%', padding: '28px' }}>
        {/* Top Badges */}
        <div className="dialog-top-bar" style={{ marginBottom: '16px' }}>
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">PROJECT DETAILS</span>
            <span className={`status-pill ${project.status}`}>
              <span className={`status-dot ${project.status}`} />
              <span className="capitalize">{project.status ? project.status.charAt(0).toUpperCase() + project.status.slice(1) : ''}</span>
            </span>
          </div>
        </div>

        {/* Profile Header */}
        <div className="user-show-profile" style={{ marginBottom: '24px' }}>
          <div className="show-avatar-large">
            {project.thumbnail ? (
              <img
                src={`${project.thumbnail}?v=${encodeURIComponent(project.updated_at)}`}
                alt={project.title}
                className="show-avatar-img"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <span className="show-avatar-initials">
                <FolderKanban size={32} />
              </span>
            )}
          </div>
          <h2 className="show-user-name" style={{ fontSize: '20px' }}>{project.title}</h2>
          <span className="show-user-role">
            {[project.client_name, project.category].filter(Boolean).join(' • ') || 'Portfolio Project'}
          </span>
        </div>

        {/* Detail Items Grid */}
        <div className="user-show-details-list" style={{ marginBottom: '28px' }}>
          {/* Slug */}
          <div className="detail-row">
            <div className="detail-label">
              <Globe size={15} />
              <span>Slug</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{project.slug}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(project.slug, 'Slug')}
                title="Copy slug"
              >
                {copiedKey === 'Slug' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Client Name */}
          <div className="detail-row">
            <div className="detail-label">
              <Briefcase size={15} />
              <span>Client / Partner</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{project.client_name || 'Internal / Confidential'}</span>
              {project.client_name && (
                <button
                  type="button"
                  className="copy-icon-btn"
                  onClick={() => copyToClipboard(project.client_name!, 'Client Name')}
                  title="Copy client name"
                >
                  {copiedKey === 'Client Name' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              )}
            </div>
          </div>

          {/* Category */}
          <div className="detail-row">
            <div className="detail-label">
              <Tag size={15} />
              <span>Category</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{project.category || 'General'}</span>
            </div>
          </div>

          {/* Project URL */}
          {project.project_url && (
            <div className="detail-row">
              <div className="detail-label">
                <ExternalLink size={15} />
                <span>Live Project URL</span>
              </div>
              <div className="detail-value-wrap">
                <a
                  href={project.project_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-500 hover:underline max-w-[200px] truncate block"
                >
                  {project.project_url}
                </a>
                <button
                  type="button"
                  className="copy-icon-btn"
                  onClick={() => copyToClipboard(project.project_url!, 'Project URL')}
                  title="Copy project URL"
                >
                  {copiedKey === 'Project URL' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          )}

          {/* Completion Date */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Completion Date</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{project.completion_date || 'In Progress'}</span>
            </div>
          </div>

          {/* Short Description */}
          {project.short_description && (
            <div className="detail-row">
              <div className="detail-label">
                <FileText size={15} />
                <span>Summary</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value text-xs">{project.short_description}</span>
              </div>
            </div>
          )}

          {/* Record ID */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Record ID</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{encodeSecureId(project.id)}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(encodeSecureId(project.id), 'Record ID')}
                title="Copy Record ID"
              >
                {copiedKey === 'Record ID' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Timestamps */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Created At</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{formatDate(project.created_at)}</span>
            </div>
          </div>

          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Last Updated</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{formatDate(project.updated_at)}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons Footer */}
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
              onClick={() => onEdit(project)}
            >
              <Pencil size={15} />
              <span>Edit Project</span>
            </button>
            <button
              type="button"
              className="action-icon-btn danger"
              onClick={() => onDelete(project)}
              title="Delete Project"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
