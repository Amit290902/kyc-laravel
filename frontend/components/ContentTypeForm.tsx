'use client';

import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  FolderTree,
  Hash,
  AlignLeft,
  SortAsc,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, ContentType } from '@/lib/types';

interface ContentTypeFormProps {
  contentType: ContentType | null; // null = Create, ContentType = Edit
  onBack: () => void;
  onSaved: () => void;
}

export default function ContentTypeForm({ contentType, onBack, onSaved }: ContentTypeFormProps) {
  const isEdit = !!contentType;

  // Form states
  const [name, setName] = useState(contentType?.name ?? '');
  const [slug, setSlug] = useState(contentType?.slug ?? '');
  const [description, setDescription] = useState(contentType?.description ?? '');
  const [sortOrder, setSortOrder] = useState<number>(contentType?.sort_order ?? 0);
  const [status, setStatus] = useState<'active' | 'inactive'>(
    (contentType?.status as 'active' | 'inactive') ?? 'active'
  );

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Auto-generate slug from name on create
  function handleNameChange(val: string) {
    setName(val);
    if (!isEdit) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      );
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const payload = {
      name: name.trim(),
      slug: slug.trim() || undefined,
      description: description.trim() || null,
      sort_order: sortOrder,
      status,
    };

    try {
      const endpoint = isEdit ? `/content-types/${contentType.id}` : '/content-types';
      const method = isEdit ? 'PUT' : 'POST';

      const result = await api<ApiResult<ContentType>>(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      void toast(result.message || (isEdit ? 'Content type updated.' : 'Content type created.'));
      onSaved();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors ?? {});
      }
      void toast(errorMessage(error), 'error');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">
          {isEdit ? 'Edit Content Type' : 'Add New Content Type'}
        </h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Content Types"
            aria-label="Back to Content Types"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Content Types
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit Content Type' : 'Add New Content Type'}</strong>
          </div>
        </div>
      </div>

      {/* Main form layout */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        <div className="user-form-left">

          {/* Card 1: Content Type Information */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <FolderTree size={20} />
              </div>
              <div>
                <h2>Content Type Information</h2>
                <p>
                  {isEdit
                    ? 'Update the name, slug, description, and display order of this content group.'
                    : 'Define a new page or content group (e.g. Home, About, Pricing).'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Name */}
              <div className="form-field-group">
                <label htmlFor="ct-name">
                  Name <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <FolderTree size={16} className="input-lead-icon" />
                  <input
                    id="ct-name"
                    type="text"
                    placeholder="e.g. Home Page, About Us, Pricing"
                    value={name}
                    onChange={e => handleNameChange(e.target.value)}
                    maxLength={120}
                    required
                    disabled={busy}
                  />
                </div>
                {errors.name && <small className="field-error-text">{errors.name[0]}</small>}
              </div>

              {/* Slug */}
              <div className="form-field-group">
                <label htmlFor="ct-slug">
                  Slug <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>(auto-generated if blank)</span>
                </label>
                <div className="input-icon-wrap">
                  <Hash size={16} className="input-lead-icon" />
                  <input
                    id="ct-slug"
                    type="text"
                    placeholder="e.g. home, about, pricing"
                    value={slug}
                    onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    maxLength={120}
                    disabled={busy}
                    className="font-mono"
                  />
                </div>
                {errors.slug && <small className="field-error-text">{errors.slug[0]}</small>}
              </div>

              {/* Description */}
              <div className="form-field-group" style={{ gridColumn: '1 / -1' }}>
                <label htmlFor="ct-desc">Description</label>
                <div className="input-icon-wrap" style={{ alignItems: 'flex-start' }}>
                  <AlignLeft size={16} className="input-lead-icon" style={{ marginTop: '10px' }} />
                  <textarea
                    id="ct-desc"
                    rows={3}
                    placeholder="Brief note about what content this page/group governs…"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    maxLength={500}
                    disabled={busy}
                    style={{ resize: 'vertical', minHeight: '80px' }}
                  />
                </div>
                {errors.description && <small className="field-error-text">{errors.description[0]}</small>}
              </div>

              {/* Sort Order */}
              <div className="form-field-group">
                <label htmlFor="ct-sort">Sort Order</label>
                <div className="input-icon-wrap">
                  <SortAsc size={16} className="input-lead-icon" />
                  <input
                    id="ct-sort"
                    type="number"
                    min={0}
                    max={9999}
                    value={sortOrder}
                    onChange={e => setSortOrder(Number(e.target.value))}
                    disabled={busy}
                  />
                </div>
                {errors.sort_order && <small className="field-error-text">{errors.sort_order[0]}</small>}
              </div>

              {/* Status */}
              <div className="form-field-group">
                <label>
                  Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['active', 'inactive'] as const).map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`status-pill-btn ${status === val ? `active ${val}` : ''}`}
                      onClick={() => setStatus(val)}
                      disabled={busy}
                    >
                      {val.charAt(0).toUpperCase() + val.slice(1)}
                    </button>
                  ))}
                </div>
                {errors.status && <small className="field-error-text">{errors.status[0]}</small>}
              </div>
            </div>
          </div>

        </div>

        {/* Submit Actions */}
        <div className="user-form-actions-bar">
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={onBack}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="upzet-btn-primary"
            disabled={busy}
          >
            <span>{busy ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Content Type'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
