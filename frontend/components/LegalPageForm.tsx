'use client';

import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Scale,
  Link as LinkIcon,
  Tag,
  Calendar,
  Layers,
  Sparkles,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, LegalPage, LegalPageStatus } from '@/lib/types';
import RichTextEditor from './RichTextEditor';

interface LegalPageFormProps {
  legalPage: LegalPage | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function LegalPageForm({
  legalPage,
  onBack,
  onSaved,
}: LegalPageFormProps) {
  const isEdit = !!legalPage;

  // Form states
  const [title, setTitle] = useState(legalPage?.title ?? '');
  const [slug, setSlug] = useState(legalPage?.slug ?? '');
  const [pageType, setPageType] = useState(legalPage?.page_type ?? 'regulatory');
  const [version, setVersion] = useState(legalPage?.version ?? '1.0');
  const [effectiveDate, setEffectiveDate] = useState(
    legalPage?.effective_date ? legalPage.effective_date.substring(0, 10) : '2026-01-01'
  );
  const [status, setStatus] = useState<LegalPageStatus>(
    legalPage?.status
      ? (['active', 'published'].includes(legalPage.status) ? 'active' : 'inactive')
      : 'active'
  );
  const [content, setContent] = useState(legalPage?.content ?? '');

  // UI & Error states
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEdit) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^\w\s-]/g, '')
          .replace(/[\s_-]+/g, '-')
          .replace(/^-+|-+$/g, '')
      );
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    try {
      const payload: Record<string, any> = {
        title,
        slug,
        page_type: pageType,
        version,
        effective_date: effectiveDate || null,
        status: status === 'active' ? 'published' : 'draft',
        content,
      };

      if (isEdit && legalPage) {
        await api<ApiResult<LegalPage>>(`/legal-pages/${legalPage.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        void toast('Legal page updated successfully.');
      } else {
        await api<ApiResult<LegalPage>>('/legal-pages', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        void toast('Legal page created successfully.');
      }

      onSaved();
    } catch (err) {
      if (err instanceof ApiError && err.status === 422) {
        setErrors(err.errors);
        void toast('Please correct the validation errors in the form.', 'error');
      } else {
        void toast(errorMessage(err), 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">{isEdit ? 'Edit Legal Page' : 'Add New Legal Page'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Legal Pages"
            aria-label="Back to Legal Pages"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Legal Pages
            </button>
            <span className="crumb-sep">/</span>
            <span className="crumb-current">{isEdit ? 'Edit Page' : 'Add Page'}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-sections-stack">
          {/* Card 1: Overview & Identification */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge blue">
                <Scale size={20} />
              </div>
              <div>
                <h2>Document Overview</h2>
                <p>Define the legal title, unique URL slug, classification, and statutory dates.</p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Title */}
              <div className="form-field-group">
                <label htmlFor="legal_title">
                  Document Title <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Scale size={16} className="input-lead-icon" />
                  <input
                    id="legal_title"
                    type="text"
                    placeholder="e.g. Terms of Service, Privacy Policy, Investor Charter"
                    value={title}
                    onChange={e => handleTitleChange(e.target.value)}
                    maxLength={255}
                    required
                  />
                </div>
                {errors.title && (
                  <small className="field-error-text">{errors.title[0]}</small>
                )}
              </div>

              {/* Slug */}
              <div className="form-field-group">
                <label htmlFor="legal_slug">
                  Slug URL <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>(auto-generated if blank)</span>
                </label>
                <div className="input-icon-wrap">
                  <LinkIcon size={16} className="input-lead-icon" />
                  <input
                    id="legal_slug"
                    type="text"
                    placeholder="e.g. terms-of-service, privacy-policy"
                    value={slug}
                    onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    maxLength={255}
                  />
                </div>
                {errors.slug && (
                  <small className="field-error-text">{errors.slug[0]}</small>
                )}
              </div>

              {/* Page Type / Classification */}
              <div className="form-field-group">
                <label htmlFor="legal_type">
                  Page Type / Classification <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Tag size={16} className="input-lead-icon" />
                  <select
                    id="legal_type"
                    className="upzet-select"
                    value={pageType}
                    onChange={e => setPageType(e.target.value)}
                  >
                    <option value="regulatory">Regulatory &amp; Compliance</option>
                    <option value="legal">General Legal &amp; Policy</option>
                    <option value="terms">Terms &amp; Agreements</option>
                    <option value="privacy">Privacy &amp; Data Security</option>
                    <option value="disclaimer">Disclaimers &amp; Risk Warnings</option>
                    <option value="none">None / Uncategorized</option>
                  </select>
                </div>
                {errors.page_type && (
                  <small className="field-error-text">{errors.page_type[0]}</small>
                )}
              </div>

              {/* Version */}
              <div className="form-field-group">
                <label htmlFor="legal_version">Document Version</label>
                <div className="input-icon-wrap">
                  <Layers size={16} className="input-lead-icon" />
                  <input
                    id="legal_version"
                    type="text"
                    placeholder="e.g. 1.0, 2.1"
                    value={version}
                    onChange={e => setVersion(e.target.value)}
                    maxLength={20}
                  />
                </div>
                {errors.version && (
                  <small className="field-error-text">{errors.version[0]}</small>
                )}
              </div>

              {/* Effective Date */}
              <div className="form-field-group">
                <label htmlFor="legal_effective_date">Effective Date</label>
                <div className="input-icon-wrap">
                  <Calendar size={16} className="input-lead-icon" />
                  <input
                    id="legal_effective_date"
                    type="date"
                    value={effectiveDate}
                    onChange={e => setEffectiveDate(e.target.value)}
                  />
                </div>
                {errors.effective_date && (
                  <small className="field-error-text">{errors.effective_date[0]}</small>
                )}
              </div>

              {/* Status Switcher (Pills) */}
              <div className="form-field-group">
                <label>
                  Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['active', 'inactive'] as LegalPageStatus[]).map(val => (
                    <button
                      key={val}
                      type="button"
                      className={`status-pill-btn ${status === val ? `active ${val}` : ''}`}
                      onClick={() => setStatus(val)}
                    >
                      <span className={`status-dot ${val}`} />
                      <span className="capitalize">{val ? val.charAt(0).toUpperCase() + val.slice(1) : ''}</span>
                    </button>
                  ))}
                </div>
                {errors.status && (
                  <small className="field-error-text">{errors.status[0]}</small>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Legal Content (CKEditor) */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge purple">
                <Sparkles size={20} />
              </div>
              <div>
                <h2>Document Content <span className="text-danger">*</span></h2>
                <p>Full statutory text, clauses, obligations, and disclosure statements.</p>
              </div>
            </div>

            <div style={{ marginTop: '14px' }}>
              <RichTextEditor
                value={content}
                onChange={setContent}
                placeholder="Draft or paste legal clauses, policies, and statutory disclosures…"
                minHeight={340}
              />
              {errors.content && (
                <small className="field-error-text mt-2 block">{errors.content[0]}</small>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="user-form-actions-bar">
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={onBack}
            disabled={busy}
          >
            Cancel
          </button>
          <button type="submit" className="upzet-btn-primary" disabled={busy}>
            {busy ? (
              <>
                <span className="upzet-spinner-sm" />
                <span>{isEdit ? 'Saving Changes…' : 'Publishing Document…'}</span>
              </>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create Legal Page'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
