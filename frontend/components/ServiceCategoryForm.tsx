'use client';

import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  FolderKanban,
  UploadCloud,
  Trash2,
  SlidersHorizontal,
  Link as LinkIcon,
  AlignLeft,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, ServiceCategory, ServiceCategoryType, ServiceStatus } from '@/lib/types';

interface ServiceCategoryFormProps {
  category: ServiceCategory | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function ServiceCategoryForm({
  category,
  onBack,
  onSaved,
}: ServiceCategoryFormProps) {
  const isEdit = !!category;

  // Form states
  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [serviceCategoryTypeId, setServiceCategoryTypeId] = useState<number | ''>(category?.service_category_type_id ?? '');
  const [categoryTypes, setCategoryTypes] = useState<ServiceCategoryType[]>([]);
  const [description, setDescription] = useState(category?.description ?? '');
  const [status, setStatus] = useState<ServiceStatus>(category?.status ?? 'active');
  const [sortOrder, setSortOrder] = useState<number>(category?.sort_order ?? 0);

  // Image states
  const [preview, setPreview] = useState<string | null>(category?.image ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Cleanup object URLs
  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

  useEffect(() => {
    async function loadTypes() {
      try {
        const res = await api<{ data: ServiceCategoryType[] }>('/service-category-types');
        setCategoryTypes(res.data);
      } catch (err) {
        console.error('Failed to load category types', err);
      }
    }
    void loadTypes();
  }, []);

  function handleNameChange(val: string) {
    setName(val);
    if (!isEdit && !slug) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '')
      );
    }
  }

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      void toast('Image file must be less than 2 MB.', 'error');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'].includes(file.type)) {
      void toast('Only JPG, PNG, WebP and SVG images are allowed.', 'error');
      return;
    }

    setSelectedFile(file);
    setRemoveImage(false);
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
  }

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
    void toast('Image marked for removal.');
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const formData = new FormData();
    formData.append('name', name);
    if (slug) formData.append('slug', slug);
    if (serviceCategoryTypeId) formData.append('service_category_type_id', String(serviceCategoryTypeId));
    if (description) formData.append('description', description);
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
      const endpoint = isEdit
        ? `/service-categories/${category.uuid}`
        : '/service-categories';

      const result = await api<ApiResult<ServiceCategory>>(endpoint, {
        method: 'POST',
        body: formData,
      });

      void toast(
        result.message ||
          (isEdit
            ? 'Service category updated successfully.'
            : 'Service category created successfully.')
      );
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
        <h1 className="user-form-title">
          {isEdit ? 'Edit Service Category' : 'Add New Service Category'}
        </h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Categories"
            aria-label="Back to Categories"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Services & Categories
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit Category' : 'Add Category'}</strong>
          </div>
        </div>
      </div>

      {/* Main Centered Form Container */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        <div className="user-form-left">
          {/* Card 1: Category Details */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <FolderKanban size={20} />
              </div>
              <div>
                <h2>Category Information</h2>
                <p>
                  {isEdit
                    ? 'Update service category name, slug, and status.'
                    : 'Create a new category to group related trading services.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Category Name */}
              <div className="form-field-group">
                <label htmlFor="cat_name">
                  Category Name <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <FolderKanban size={16} className="input-lead-icon" />
                  <input
                    id="cat_name"
                    type="text"
                    placeholder="e.g. Equity Advisory, Crypto, Forex"
                    value={name}
                    onChange={e => handleNameChange(e.target.value)}
                    maxLength={120}
                    required
                  />
                </div>
                {errors.name && (
                  <small className="field-error-text">{errors.name[0]}</small>
                )}
              </div>

              {/* Slug URL */}
              <div className="form-field-group">
                <label htmlFor="cat_slug">
                  Slug URL <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>(auto-generated if blank)</span>
                </label>
                <div className="input-icon-wrap">
                  <LinkIcon size={16} className="input-lead-icon" />
                  <input
                    id="cat_slug"
                    type="text"
                    placeholder="e.g. equity-advisory"
                    value={slug}
                    onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    maxLength={140}
                  />
                </div>
                {errors.slug && (
                  <small className="field-error-text">{errors.slug[0]}</small>
                )}
              </div>

              {/* Category Type (Money Mantra / Express Services) */}
              <div className="form-field-group">
                <label htmlFor="cat_type">Category Type (Audience)</label>
                <select
                  id="cat_type"
                  className="upzet-select"
                  value={serviceCategoryTypeId}
                  onChange={e => setServiceCategoryTypeId(e.target.value ? Number(e.target.value) : '')}
                >
                  <option value="">General / None</option>
                  {categoryTypes.map(ct => (
                    <option key={ct.id} value={ct.id}>
                      {ct.name}
                    </option>
                  ))}
                </select>
                <small className="text-muted" style={{ fontSize: '11px', marginTop: '2px', display: 'block' }}>
                  Groups this category under "Money Mantra" or "Express Services" on the public website.
                </small>
              </div>

              {/* Sort Order */}
              <div className="form-field-group">
                <label htmlFor="cat_sort_order">Sort Order</label>
                <div className="input-icon-wrap">
                  <SlidersHorizontal size={16} className="input-lead-icon" />
                  <input
                    id="cat_sort_order"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={sortOrder}
                    onChange={e => setSortOrder(Number(e.target.value))}
                  />
                </div>
                {errors.sort_order && (
                  <small className="field-error-text">
                    {errors.sort_order[0]}
                  </small>
                )}
              </div>

              {/* Status Switcher (Pills) */}
              <div className="form-field-group full-span">
                <label>
                  Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['active', 'inactive'] as ServiceStatus[]).map(val => (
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

              {/* Description */}
              <div className="form-field-group full-span">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label htmlFor="cat_desc" style={{ marginBottom: 0 }}>
                    Description
                  </label>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {description ? description.length : 0}/1000 characters
                  </span>
                </div>
                <div className="input-icon-wrap" style={{ alignItems: 'flex-start' }}>
                  <AlignLeft size={16} className="input-lead-icon" style={{ marginTop: '12px' }} />
                  <textarea
                    id="cat_desc"
                    rows={4}
                    className="upzet-textarea"
                    placeholder="Optional description about this service category…"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    maxLength={1000}
                    style={{ minHeight: '105px', resize: 'vertical' }}
                  />
                </div>
                {errors.description && (
                  <small className="field-error-text">
                    {errors.description[0]}
                  </small>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Image / Banner */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <UploadCloud size={20} />
              </div>
              <div>
                <h2>Category Image / Banner (Optional)</h2>
                <p>Upload a thumbnail or promotional banner for this category.</p>
              </div>
            </div>

            <div className="profile-upload-container">
              <input
                ref={fileInputRef}
                id="cat_image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                onChange={handleImageChange}
                className="hidden-file-input"
              />

              {!preview ? (
                <label htmlFor="cat_image" className="upload-dropzone">
                  <div className="dropzone-icon-circle">
                    <UploadCloud size={28} className="text-emerald-500" />
                  </div>
                  <strong className="dropzone-text">Upload Category Image</strong>
                  <span className="dropzone-sub">
                    Click to browse or drag and drop
                  </span>
                  <small className="dropzone-hint">
                    JPG, PNG, WebP, SVG (Max 2 MB)
                  </small>
                </label>
              ) : (
                <div className="preview-container-box">
                  <div className="preview-image-wrapper">
                    <img
                      src={preview}
                      alt="Selected Category"
                      className="preview-image"
                    />
                  </div>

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

                    <label htmlFor="cat_image" className="change-photo-btn">
                      <UploadCloud size={15} />
                      <span>Change Photo</span>
                    </label>
                  </div>
                </div>
              )}

              {errors.image && (
                <small className="field-error-text mt-2 block">
                  {errors.image[0]}
                </small>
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
                <span>
                  {isEdit ? 'Saving Changes…' : 'Creating Category…'}
                </span>
              </>
            ) : (
              <span>
                {isEdit ? 'Save Changes' : 'Create Service Category'}
              </span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
