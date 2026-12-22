'use client';

import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  Globe,
  FolderTree,
  Hash,
  Type,
  AlignLeft,
  FileCode,
  Image as ImageIcon,
  UploadCloud,
  Trash2,
  Layers,
  Sparkles,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, ContentItem, ContentType } from '@/lib/types';
import RichTextEditor from './RichTextEditor';

interface ContentFormProps {
  content: ContentItem | null; // null for Create, ContentItem for Edit
  initialContentTypeId?: number | null;
  onBack: () => void;
  onSaved: () => void;
}

const SECTION_SUGGESTIONS = [
  'Hero Section',
  'Introduction',
  'Services Section',
  'Why Choose Us',
  'Statistics',
  'CTA Section',
  'About Band',
  'Insights',
  'Testimonials',
  'Bottom Section',
];

export default function ContentForm({
  content,
  initialContentTypeId,
  onBack,
  onSaved,
}: ContentFormProps) {
  const isEdit = !!content;

  // Content types list for dropdown
  const [contentTypes, setContentTypes] = useState<ContentType[]>([]);
  const [loadingTypes, setLoadingTypes] = useState(false);

  // Form states
  const [contentTypeId, setContentTypeId] = useState<number | ''>(
    content?.content_type_id ?? initialContentTypeId ?? ''
  );
  const [section, setSection] = useState(content?.section ?? 'Hero Section');
  const [key, setKey] = useState(content?.key ?? '');
  const [label, setLabel] = useState(content?.label ?? '');
  const [type, setType] = useState<ContentItem['type']>(content?.type ?? 'text');
  const [value, setValue] = useState(content?.value ?? '');
  const [sortOrder, setSortOrder] = useState<number>(content?.sort_order ?? 0);
  const [status, setStatus] = useState<'active' | 'inactive'>(
    (content?.status as 'active' | 'inactive') ?? 'active'
  );

  // Image states
  const [preview, setPreview] = useState<string | null>(content?.image_url ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Cleanup object URLs to avoid memory leaks
  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  // Load Content Types for parent dropdown
  useEffect(() => {
    async function loadTypes() {
      setLoadingTypes(true);
      try {
        const res = await api<{ data: { data: ContentType[] } }>('/content-types?per_page=100');
        const list = res.data.data;
        setContentTypes(list);
        if (!contentTypeId && list.length > 0) {
          setContentTypeId(initialContentTypeId ?? list[0].id);
        }
      } catch (err) {
        void toast(errorMessage(err), 'error');
      } finally {
        setLoadingTypes(false);
      }
    }
    void loadTypes();
  }, [contentTypeId, initialContentTypeId]);

  // Auto-generate key suggestion from label if new
  function handleLabelChange(val: string) {
    setLabel(val);
    if (!isEdit) {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/(^_|_$)+/g, '');
      setKey(generated);
    }
  }

  // Handle image file selection
  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      void toast('Image file must be less than 5 MB.', 'error');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type)) {
      void toast('Only JPG, PNG, WebP, and SVG images are allowed.', 'error');
      return;
    }

    setSelectedFile(file);
    setRemoveImage(false);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
  }

  // Remove image
  function handleRemoveImage() {
    if (preview && preview.startsWith('blob:')) {
      URL.revokeObjectURL(preview);
    }
    setPreview(null);
    setSelectedFile(null);
    setRemoveImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    void toast('Image removed. Save to apply changes.');
  }

  // Form submission
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!contentTypeId) {
      void toast('Please select a parent Content Type.', 'error');
      return;
    }

    if (!label.trim()) {
      void toast('Content title / label is required.', 'error');
      return;
    }

    setBusy(true);
    setErrors({});

    const formData = new FormData();
    formData.append('content_type_id', String(contentTypeId));
    formData.append('section', section.trim());
    formData.append('label', label.trim());
    formData.append('type', type);
    formData.append('value', value ?? '');
    formData.append('sort_order', String(sortOrder));
    formData.append('status', status);

    const generatedKey = key.trim() || label.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)+/g, '') || `content_${Date.now()}`;
    const finalKey = (isEdit && content?.key) ? content.key : generatedKey;
    if (!isEdit || !content?.is_protected) {
      formData.append('key', finalKey);
    }

    if (selectedFile) {
      formData.append('image', selectedFile);
    }

    if (removeImage) {
      formData.append('remove_image', '1');
    }

    if (isEdit) {
      formData.append('_method', 'PUT');
    }

    try {
      const endpoint = isEdit ? `/contents/${content.id}` : '/contents';
      const result = await api<ApiResult<ContentItem>>(endpoint, {
        method: 'POST',
        body: formData,
      });

      void toast(result.message || (isEdit ? 'Content updated successfully.' : 'Content created successfully.'));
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

  const selectedParentType = contentTypes.find(t => t.id === Number(contentTypeId));

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">
          {isEdit ? `Edit Content: ${content.label}` : 'Add New Website Content'}
        </h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Content List"
            aria-label="Back to Content List"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Website Content
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit Content' : 'Add New Content'}</strong>
          </div>
        </div>
      </div>

      {/* Main Layout: Left Form + Right Preview */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        {/* LEFT COLUMN: Input Cards */}
        <div className="user-form-left">
          {/* Card 1: Parent Content Type & Section Classification */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <FolderTree size={20} />
              </div>
              <div>
                <h2>Parent Page & Section Group</h2>
                <p>
                  Every content item belongs to a parent Content Type (e.g. Home, About, Services) and section.
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Parent Content Type Dropdown */}
              <div className="form-field-group">
                <label htmlFor="content-parent-type">
                  Parent Content Type <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Globe size={16} className="input-lead-icon" />
                  <select
                    id="content-parent-type"
                    className="upzet-select"
                    value={contentTypeId}
                    onChange={e => setContentTypeId(Number(e.target.value))}
                    disabled={busy || loadingTypes || (isEdit && content?.is_protected)}
                    required
                  >
                    <option value="">Select Content Type (Page)</option>
                    {contentTypes.map(ct => (
                      <option key={ct.id} value={ct.id}>
                        {ct.name} (/{ct.slug})
                      </option>
                    ))}
                  </select>
                </div>
                {errors.content_type_id && (
                  <small className="field-error-text">{errors.content_type_id[0]}</small>
                )}
                {isEdit && content?.is_protected && (
                  <small className="text-muted" style={{ fontSize: '11px', marginTop: '2px' }}>
                    Protected structural item is anchored to {content.content_type_name || 'parent page'}.
                  </small>
                )}
              </div>

              {/* Section Name */}
              <div className="form-field-group">
                <label htmlFor="content-section">
                  Section Name / Group <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Layers size={16} className="input-lead-icon" />
                  <input
                    id="content-section"
                    type="text"
                    placeholder="e.g. Hero Section, Introduction, CTA Section"
                    value={section}
                    onChange={e => setSection(e.target.value)}
                    maxLength={120}
                    required
                    disabled={busy}
                  />
                </div>
                {errors.section && (
                  <small className="field-error-text">{errors.section[0]}</small>
                )}

                {/* Quick suggestion pills */}
                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '6px' }}>
                  {SECTION_SUGGESTIONS.slice(0, 5).map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSection(s)}
                      style={{
                        fontSize: '11px',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        background: section === s ? 'var(--sidebar-active)' : 'var(--border-color)',
                        color: section === s ? '#ffffff' : 'var(--text-muted)',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: Field Identification & Type */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <FileCode size={20} />
              </div>
              <div>
                <h2>Field Identification & Format</h2>
                <p>
                  Define the display title and the data type for this content item.
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Title / Label */}
              <div className="form-field-group">
                <label htmlFor="content-label">
                  Content Title / Label <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Type size={16} className="input-lead-icon" />
                  <input
                    id="content-label"
                    type="text"
                    placeholder="e.g. Hero Main Heading, Explore Button"
                    value={label}
                    onChange={e => handleLabelChange(e.target.value)}
                    maxLength={150}
                    required
                    disabled={busy}
                  />
                </div>
                {errors.label && (
                  <small className="field-error-text">{errors.label[0]}</small>
                )}
              </div>

              {/* Field Type */}
              <div className="form-field-group">
                <label htmlFor="content-type-select">
                  Field Data Type <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <AlignLeft size={16} className="input-lead-icon" />
                  <select
                    id="content-type-select"
                    className="upzet-select"
                    value={type}
                    onChange={e => setType(e.target.value as ContentItem['type'])}
                    disabled={busy}
                  >
                    <option value="text">Single Line Text</option>
                    <option value="textarea">Multi-line Text</option>
                    <option value="rich_text">Rich Text (HTML / WYSIWYG)</option>
                    <option value="button_text">Button Label</option>
                    <option value="url">Link / URL</option>
                    <option value="image">Image Asset</option>
                  </select>
                </div>
                {errors.type && (
                  <small className="field-error-text">{errors.type[0]}</small>
                )}
              </div>

              {/* Sort Order */}
              <div className="form-field-group">
                <label htmlFor="content-sort-order">Sort Order</label>
                <div className="input-icon-wrap">
                  <Hash size={16} className="input-lead-icon" />
                  <input
                    id="content-sort-order"
                    type="number"
                    min={0}
                    max={9999}
                    value={sortOrder}
                    onChange={e => setSortOrder(Number(e.target.value))}
                    disabled={busy}
                  />
                </div>
                {errors.sort_order && (
                  <small className="field-error-text">{errors.sort_order[0]}</small>
                )}
              </div>
            </div>
          </div>

          {/* Card 3: Content Value / Body */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge blue">
                <Type size={20} />
              </div>
              <div>
                <h2>Content Value / Text</h2>
                <p>The actual content rendered on the public website for this section.</p>
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              {type === 'rich_text' ? (
                <div>
                  <RichTextEditor
                    value={value}
                    onChange={setValue}
                    placeholder="Enter formatted rich text with bold, lists, links, paragraphs..."
                  />
                </div>
              ) : type === 'textarea' ? (
                <textarea
                  rows={5}
                  className="upzet-input"
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-app)',
                    resize: 'vertical',
                    fontSize: '13.5px',
                    lineHeight: '1.6',
                  }}
                  placeholder="Enter multi-line text or paragraph content..."
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  disabled={busy}
                />
              ) : (
                <input
                  type="text"
                  className="upzet-input"
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-app)',
                    fontSize: '14px',
                  }}
                  placeholder={
                    type === 'button_text'
                      ? 'e.g. Start KYC Now'
                      : type === 'url'
                      ? 'e.g. /kyc or https://...'
                      : 'Enter text value...'
                  }
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  disabled={busy}
                />
              )}
              {errors.value && (
                <small className="field-error-text">{errors.value[0]}</small>
              )}
            </div>
          </div>

          {/* Card 4: Optional Image Attachment */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge purple">
                <ImageIcon size={20} />
              </div>
              <div>
                <h2>Image Asset (Optional)</h2>
                <p>Upload a background image, section banner, or graphic asset for this section.</p>
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                style={{ display: 'none' }}
                onChange={handleImageChange}
              />

              {preview ? (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-app)',
                  }}
                >
                  <img
                    src={preview}
                    alt="Section preview"
                    style={{
                      width: '90px',
                      height: '60px',
                      objectFit: 'cover',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <strong style={{ fontSize: '13px', display: 'block' }}>
                      {selectedFile ? selectedFile.name : content?.image_path ?? 'Attached Image'}
                    </strong>
                    <small className="text-muted" style={{ fontSize: '11px' }}>
                      {selectedFile
                        ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                        : 'Stored on public asset disk'}
                    </small>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      className="upzet-btn-secondary"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={busy}
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      className="action-icon-btn danger"
                      onClick={handleRemoveImage}
                      disabled={busy}
                      title="Remove image"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: '2px dashed var(--border-color)',
                    borderRadius: '8px',
                    padding: '24px',
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: 'var(--bg-app)',
                    transition: 'border-color 0.15s ease',
                  }}
                >
                  <UploadCloud size={32} className="text-muted" style={{ margin: '0 auto 8px' }} />
                  <p style={{ margin: 0, fontSize: '13px', fontWeight: 600 }}>
                    Click to upload section image or banner
                  </p>
                  <small className="text-muted" style={{ fontSize: '11px', marginTop: '4px', display: 'block' }}>
                    JPG, PNG, WebP or SVG up to 5 MB
                  </small>
                </div>
              )}
              {errors.image && (
                <small className="field-error-text">{errors.image[0]}</small>
              )}
            </div>
          </div>

          {/* Card 5: Publication Status */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge green">
                <Sparkles size={20} />
              </div>
              <div>
                <h2>Publication Status</h2>
                <p>Only active content items are published to the public website API.</p>
              </div>
            </div>

            <div style={{ marginTop: '12px' }}>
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
              {errors.status && (
                <small className="field-error-text">{errors.status[0]}</small>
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
            <span>{busy ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Content Item'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
