'use client';

import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Tag,
  UploadCloud,
  Trash2,
  Hash,
  FileText,
  Layers,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, AboutSection, AboutSectionStatus } from '@/lib/types';

interface AboutSectionFormProps {
  aboutSection: AboutSection | null; // null for Create, AboutSection for Edit
  onBack: () => void;
  onSaved: () => void;
}

const SECTION_TYPE_SUGGESTIONS = [
  { value: 'general', label: 'General / Overview' },
  { value: 'mission', label: 'Our Mission' },
  { value: 'vision', label: 'Our Vision' },
  { value: 'values', label: 'Core Values' },
  { value: 'history', label: 'Our History / Journey' },
  { value: 'team', label: 'Executive Team' },
  { value: 'why_us', label: 'Why Choose Us' },
];

export default function AboutSectionForm({ aboutSection, onBack, onSaved }: AboutSectionFormProps) {
  const isEdit = !!aboutSection;

  // Form states
  const [title, setTitle] = useState(aboutSection?.title ?? '');
  const [slug, setSlug] = useState(aboutSection?.slug ?? '');
  const [content, setContent] = useState(aboutSection?.content ?? '');
  const [sectionType, setSectionType] = useState(aboutSection?.section_type ?? 'general');
  const [status, setStatus] = useState<AboutSectionStatus>(aboutSection?.status ?? 'active');
  const [sortOrder, setSortOrder] = useState<number>(aboutSection?.sort_order ?? 0);

  // Image states (matching UserForm / ProjectForm)
  const [preview, setPreview] = useState<string | null>(aboutSection?.image ?? null);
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

  // Handle image selection
  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      void toast('Image file must be less than 2 MB.', 'error');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      void toast('Only JPG, PNG and WebP images are allowed.', 'error');
      return;
    }

    setSelectedFile(file);
    setRemoveImage(false);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
  }

  // Remove selected image (dustbin remove icon button)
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
    void toast('Image removed. Click save to apply changes.');
  }

  // Form submission
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const formData = new FormData();
    formData.append('title', title);
    if (slug.trim()) formData.append('slug', slug.trim());
    if (content.trim()) formData.append('content', content.trim());
    if (sectionType.trim()) formData.append('section_type', sectionType.trim());
    formData.append('status', status);
    formData.append('sort_order', String(sortOrder));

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
      const endpoint = isEdit ? `/about-sections/${aboutSection.uuid}` : '/about-sections';
      const result = await api<ApiResult<AboutSection>>(endpoint, {
        method: 'POST',
        body: formData,
      });

      void toast(result.message || (isEdit ? 'About section updated successfully.' : 'About section created successfully.'));
      onSaved();
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors);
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
        <h1 className="user-form-title">{isEdit ? 'Edit About Section' : 'Create New About Section'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to About Sections"
            aria-label="Back to About Sections"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              About Sections
            </button>
            <span className="crumb-sep">/</span>
            <span className="crumb-current">{isEdit ? 'Edit Section' : 'Add Section'}</span>
          </div>
        </div>
      </div>

      {/* Main Form Content */}
      <form id="about-section-form" onSubmit={handleSubmit} noValidate>
        <div className="form-cards-grid">
          {/* Card 1: Essential Information */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="card-header-icon-wrap">
                <BookOpen size={18} />
              </div>
              <div>
                <h3>Section Details</h3>
                <small>Core information and placement order</small>
              </div>
            </div>

            <div className="card-fields-stack">
              {/* Title */}
              <div className="form-field-group">
                <label htmlFor="about-title">
                  Section Title <span className="field-required">*</span>
                </label>
                <div className="input-icon-wrap">
                  <FileText size={16} className="input-lead-icon" />
                  <input
                    id="about-title"
                    type="text"
                    placeholder="e.g. Our Mission and Core Purpose"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    required
                    maxLength={255}
                  />
                </div>
                {errors.title && (
                  <small className="field-error-text">{errors.title[0]}</small>
                )}
              </div>

              {/* Slug */}
              <div className="form-field-group">
                <label htmlFor="about-slug">
                  URL Slug <span className="field-optional">(Optional, auto-generated)</span>
                </label>
                <div className="input-icon-wrap">
                  <Tag size={16} className="input-lead-icon" />
                  <input
                    id="about-slug"
                    type="text"
                    placeholder="e.g. our-mission-and-core-purpose"
                    value={slug}
                    onChange={e => setSlug(e.target.value)}
                    maxLength={255}
                  />
                </div>
                <small className="field-hint">Leave blank to auto-generate from section title</small>
                {errors.slug && (
                  <small className="field-error-text">{errors.slug[0]}</small>
                )}
              </div>

              {/* Section Type */}
              <div className="form-field-group">
                <label htmlFor="about-section-type">
                  Section Type / Category
                </label>
                <div className="input-icon-wrap">
                  <Layers size={16} className="input-lead-icon" />
                  <input
                    id="about-section-type"
                    type="text"
                    list="section-type-list"
                    placeholder="e.g. mission, vision, history, team"
                    value={sectionType}
                    onChange={e => setSectionType(e.target.value)}
                    maxLength={100}
                  />
                  <datalist id="section-type-list">
                    {SECTION_TYPE_SUGGESTIONS.map(item => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </datalist>
                </div>
                <small className="field-hint">Select a preset or type custom identifier</small>
                {errors.section_type && (
                  <small className="field-error-text">{errors.section_type[0]}</small>
                )}
              </div>

              {/* Sort Order */}
              <div className="form-field-group">
                <label htmlFor="about-sort-order">Display Sort Order</label>
                <div className="input-icon-wrap">
                  <Hash size={16} className="input-lead-icon" />
                  <input
                    id="about-sort-order"
                    type="number"
                    min={0}
                    max={999999}
                    placeholder="0"
                    value={sortOrder}
                    onChange={e => setSortOrder(parseInt(e.target.value, 10) || 0)}
                  />
                </div>
                <small className="field-hint">Lower numbers display first (0, 1, 2...)</small>
                {errors.sort_order && (
                  <small className="field-error-text">{errors.sort_order[0]}</small>
                )}
              </div>

              {/* Status */}
              <div className="form-field-group">
                <label>Publication Status</label>
                <div className="status-radio-group">
                  <label className={`status-option-label ${status === 'active' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="about_status"
                      value="active"
                      checked={status === 'active'}
                      onChange={() => setStatus('active')}
                    />
                    <span className="status-dot active" />
                    <span>Active / Published</span>
                  </label>
                  <label className={`status-option-label ${status === 'inactive' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="about_status"
                      value="inactive"
                      checked={status === 'inactive'}
                      onChange={() => setStatus('inactive')}
                    />
                    <span className="status-dot inactive" />
                    <span>Inactive / Draft</span>
                  </label>
                </div>
                {errors.status && (
                  <small className="field-error-text">{errors.status[0]}</small>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Section Image (Matching User / Project photo upload) */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="card-header-icon-wrap">
                <UploadCloud size={18} />
              </div>
              <div>
                <h3>Section Image</h3>
                <small>Optional illustration, graphic or banner</small>
              </div>
            </div>

            <div className="card-fields-stack">
              <input
                ref={fileInputRef}
                id="about-image-input"
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden-file-input"
              />

              {!preview ? (
                /* Empty Upload Dropzone */
                <label htmlFor="about-image-input" className="upload-dropzone">
                  <div className="dropzone-icon-circle">
                    <UploadCloud size={28} className="text-emerald-500" />
                  </div>
                  <strong className="dropzone-text">Upload Section Image</strong>
                  <span className="dropzone-sub">Click to browse or drag and drop</span>
                  <small className="dropzone-hint">JPG, PNG, WebP (Max 2 MB)</small>
                </label>
              ) : (
                /* Selected Image Preview with Dustbin Remove Icon below it */
                <div className="preview-container-box">
                  <div className="preview-image-wrapper">
                    <img src={preview} alt="Selected Section Image" className="preview-image" />
                  </div>

                  {/* DUSTBIN / TRASH ICON BUTTON RIGHT BELOW THE PREVIEW */}
                  <div className="preview-actions-row">
                    <button
                      type="button"
                      className="dustbin-remove-btn"
                      onClick={handleRemoveImage}
                      title="Remove image"
                    >
                      <Trash2 size={16} />
                      <span>Remove Photo</span>
                    </button>

                    <label htmlFor="about-image-input" className="change-photo-btn">
                      <UploadCloud size={15} />
                      <span>Change Photo</span>
                    </label>
                  </div>
                </div>
              )}

              {errors.image && (
                <small className="field-error-text mt-2 block">{errors.image[0]}</small>
              )}
            </div>
          </div>

          {/* Card 3: Section Content */}
          <div className="upzet-card form-section-card full-width">
            <div className="form-card-header">
              <div className="card-header-icon-wrap">
                <FileText size={18} />
              </div>
              <div>
                <h3>Detailed Content</h3>
                <small>Full section description, paragraphs, or bullet points</small>
              </div>
            </div>

            <div className="card-fields-stack">
              <div className="form-field-group">
                <label htmlFor="about-content">Content Body</label>
                <textarea
                  id="about-content"
                  rows={8}
                  placeholder="Enter detailed content for this about section..."
                  value={content}
                  onChange={e => setContent(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: 8,
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-input, transparent)',
                    color: 'inherit',
                    fontSize: 14,
                    lineHeight: 1.6,
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
                {errors.content && (
                  <small className="field-error-text">{errors.content[0]}</small>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar */}
        <div className="form-bottom-actions">
          <button type="button" className="form-cancel-btn" onClick={onBack} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="upzet-btn-primary form-submit-btn" disabled={busy}>
            {busy ? (
              <span className="btn-spinner-wrap">
                <span className="spinner-dots" />
                <span>Saving...</span>
              </span>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create Section'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
