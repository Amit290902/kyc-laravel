'use client';

import { useState } from 'react';
import {
  X,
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

interface ProjectShowDialogProps {
  project: Project;
  onClose: () => void;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}

export default function ProjectShowDialog({ project, onClose, onEdit, onDelete }: ProjectShowDialogProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <div className="user-dialog-overlay" onClick={onClose}>
      <div className="user-show-card" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="dialog-top-bar">
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">PROJECT DETAILS</span>
            <span className={`status-pill ${project.status}`}>
              <span className={`status-dot ${project.status}`} />
              <span className="capitalize">{project.status ? project.status.charAt(0).toUpperCase() + project.status.slice(1) : ''}</span>
            </span>
          </div>
          <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Profile Header */}
        <div className="user-show-profile">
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
          <h2 className="show-user-name">{project.title}</h2>
          <span className="show-user-role">
            {[project.client_name, project.category].filter(Boolean).join(' • ') || 'Portfolio Project'}
          </span>
        </div>

        {/* Detail Items Grid */}
        <div className="user-show-details-list">
          {/* Slug */}
          <div className="detail-row">
            <div className="detail-label">
              <Globe size={15} />
              <span>Slug</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code">{project.slug}</code>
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

          {project.deleted_at && (
            <div className="detail-row">
              <div className="detail-label text-danger">
                <Trash2 size={15} />
                <span>Deleted At</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value text-danger">{formatDate(project.deleted_at)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons Footer */}
        <div className="dialog-actions-footer">
          <button
            type="button"
            className="action-pill-btn danger"
            onClick={() => {
              onClose();
              onDelete(project);
            }}
          >
            <Trash2 size={15} />
            <span>Delete Project</span>
          </button>

          <div className="flex-right-actions">
            <button type="button" className="upzet-btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => {
                onClose();
                onEdit(project);
              }}
            >
              <Pencil size={15} />
              <span>Edit Project</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
