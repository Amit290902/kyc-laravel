'use client';

import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  Briefcase,
  FolderKanban,
  Sparkles,
  Plus,
  Trash2,
  UploadCloud,
  SlidersHorizontal,
  Check,
  AlignLeft,
  Link as LinkIcon,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type {
  ApiResult,
  FieldErrors,
  Service,
  ServiceCategory,
  ServiceCategoryList,
  ServiceStatus,
} from '@/lib/types';
import RichTextEditor from './RichTextEditor';

interface ServiceFormProps {
  service: Service | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function ServiceForm({ service, onBack, onSaved }: ServiceFormProps) {
  const isEdit = !!service;

  // Form states
  const [categoryId, setCategoryId] = useState<number | ''>(service?.category_id ?? '');
  const [name, setName] = useState(service?.name ?? '');
  const [slug, setSlug] = useState(service?.slug ?? '');
  const [shortDesc, setShortDesc] = useState(service?.short_description ?? '');
  const [description, setDescription] = useState(service?.description ?? '');
  const [status, setStatus] = useState<ServiceStatus>(service?.status ?? 'active');
  const [sortOrder, setSortOrder] = useState<number>(service?.sort_order ?? 0);

  // Features list
  const [features, setFeatures] = useState<string[]>(
    service?.features && Array.isArray(service.features) && service.features.length > 0
      ? service.features
      : ['']
  );

  // Categories for dropdown
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [loadingCats, setLoadingCats] = useState(false);

  // Image states
  const [preview, setPreview] = useState<string | null>(service?.image ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Fetch categories
  useEffect(() => {
    let active = true;
    async function loadCategories() {
      setLoadingCats(true);
      try {
        const res = await api<ServiceCategoryList>('/service-categories?per_page=100');
        if (active) {
          setCategories(res.data);
        }
      } catch (err) {
        if (active) {
          void toast(errorMessage(err), 'error');
        }
      } finally {
        if (active) {
          setLoadingCats(false);
        }
      }
    }
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  // Cleanup preview URL
  useEffect(() => {
    return () => {
      if (preview && preview.startsWith('blob:')) {
        URL.revokeObjectURL(preview);
      }
    };
  }, [preview]);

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

  // Feature item handlers
  function handleAddFeature() {
    setFeatures([...features, '']);
  }

  function handleFeatureChange(index: number, val: string) {
    const updated = [...features];
    updated[index] = val;
    setFeatures(updated);
  }

  function handleRemoveFeature(index: number) {
    const updated = features.filter((_, i) => i !== index);
    setFeatures(updated.length > 0 ? updated : ['']);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const cleanFeatures = features.map(f => f.trim()).filter(Boolean);

    const formData = new FormData();
    if (categoryId) formData.append('category_id', String(categoryId));
    formData.append('name', name.trim());
    if (slug) formData.append('slug', slug.trim());
    if (shortDesc) formData.append('short_description', shortDesc.trim());
    if (description) formData.append('description', description.trim());
    formData.append('status', status);
    formData.append('sort_order', String(sortOrder));

    cleanFeatures.forEach((feat, i) => {
      formData.append(`features[${i}]`, feat);
    });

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
      const endpoint = isEdit ? `/services/${service.uuid}` : '/services';
      const result = await api<ApiResult<Service>>(endpoint, {
        method: 'POST',
        body: formData,
      });

      void toast(
        result.message ||
          (isEdit ? 'Service updated successfully.' : 'Service created successfully.')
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
          {isEdit ? 'Edit Service' : 'Add New Service'}
        </h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Services"
            aria-label="Back to Services"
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
            <strong>{isEdit ? 'Edit Service' : 'Add Service'}</strong>
          </div>
        </div>
      </div>

      {/* Main Centered Form Container */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        <div className="user-form-left">
          {/* Card 1: Basic Service Information */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <Briefcase size={20} />
              </div>
              <div>
                <h2>Service Information</h2>
                <p>
                  {isEdit
                    ? 'Update service pricing, category assignment, and details.'
                    : 'Fill in the information to publish a new trading service package.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Category Dropdown */}
              <div className="form-field-group">
                <label htmlFor="service_category_id">Service Category</label>
                <div className="input-icon-wrap">
                  <FolderKanban size={16} className="input-lead-icon" />
                  <select
                    id="service_category_id"
                    value={categoryId}
                    onChange={e => setCategoryId(e.target.value ? Number(e.target.value) : '')}
                    className="upzet-select-full"
                  >
                    <option value="">
                      {loadingCats ? 'Loading categories…' : '— Uncategorized / None —'}
                    </option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.category_id && (
                  <small className="field-error-text">{errors.category_id[0]}</small>
                )}
              </div>

              {/* Status Switcher (Pill buttons) */}
              <div className="form-field-group">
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

              {/* Service Name */}
              <div className="form-field-group">
                <label htmlFor="svc_name">
                  Service Name <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Briefcase size={16} className="input-lead-icon" />
                  <input
                    id="svc_name"
                    type="text"
                    placeholder="e.g. Bank Nifty Options Intraday"
                    value={name}
                    onChange={e => handleNameChange(e.target.value)}
                    maxLength={150}
                    required
                  />
                </div>
                {errors.name && (
                  <small className="field-error-text">{errors.name[0]}</small>
                )}
              </div>

              {/* Slug */}
              <div className="form-field-group">
                <label htmlFor="svc_slug">
                  Slug URL <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>(auto-generated if blank)</span>
                </label>
                <div className="input-icon-wrap">
                  <LinkIcon size={16} className="input-lead-icon" />
                  <input
                    id="svc_slug"
                    type="text"
                    placeholder="e.g. bank-nifty-options-intraday"
                    value={slug}
                    onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    maxLength={170}
                  />
                </div>
                {errors.slug && (
                  <small className="field-error-text">{errors.slug[0]}</small>
                )}
              </div>



              {/* Sort Order */}
              <div className="form-field-group">
                <label htmlFor="svc_sort_order">Sort Order</label>
                <div className="input-icon-wrap">
                  <SlidersHorizontal size={16} className="input-lead-icon" />
                  <input
                    id="svc_sort_order"
                    type="number"
                    min="0"
                    placeholder="0"
                    value={sortOrder}
                    onChange={e => setSortOrder(Number(e.target.value))}
                  />
                </div>
                {errors.sort_order && (
                  <small className="field-error-text">{errors.sort_order[0]}</small>
                )}
              </div>

              {/* Short Description (col-6, paired with Sort Order) */}
              <div className="form-field-group">
                <label htmlFor="svc_short_desc">Short Summary / Tagline</label>
                <div className="input-icon-wrap">
                  <AlignLeft size={16} className="input-lead-icon" />
                  <input
                    id="svc_short_desc"
                    type="text"
                    placeholder="Brief 1-line hook or highlight for cards and banners…"
                    value={shortDesc}
                    onChange={e => setShortDesc(e.target.value)}
                    maxLength={255}
                  />
                </div>
                {errors.short_description && (
                  <small className="field-error-text">{errors.short_description[0]}</small>
                )}
              </div>

              {/* Full Description (col-12 full-span) */}
              <div className="form-field-group full-span">
                <label htmlFor="svc_desc">Description</label>
                <RichTextEditor
                  value={description}
                  onChange={setDescription}
                  placeholder="Complete description of the service, trading methodology, risk parameters, and guidelines…"
                />
                {errors.description && (
                  <small className="field-error-text">{errors.description[0]}</small>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Features & Deliverables List */}
          <div className="upzet-card form-section-card">
            <div
              className="form-card-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                gap: '12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div className="section-icon-badge teal">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Features &amp; Deliverables</h2>
                  <p style={{ margin: '2px 0 0 0', fontSize: '13px', color: 'var(--text-muted)' }}>
                    Bullet points showcased on the service pricing card.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={handleAddFeature}
                style={{
                  padding: '7px 14px',
                  fontSize: '12.5px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  whiteSpace: 'nowrap',
                }}
              >
                <Plus size={14} />
                <span>Add Feature</span>
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {features.map((feat, idx) => (
                <div
                  key={idx}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                >
                  <div className="input-icon-wrap" style={{ flex: 1 }}>
                    <Check size={15} className="input-lead-icon text-emerald-500" />
                    <input
                      type="text"
                      placeholder={`Feature #${idx + 1} (e.g. 2-3 daily high probability signals)`}
                      value={feat}
                      onChange={e => handleFeatureChange(idx, e.target.value)}
                      maxLength={255}
                    />
                  </div>
                  {features.length > 1 && (
                    <button
                      type="button"
                      className="action-icon-btn danger"
                      onClick={() => handleRemoveFeature(idx)}
                      title="Remove feature"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Card 3: Service Image / Media */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <UploadCloud size={20} />
              </div>
              <div>
                <h2>Service Image / Thumbnail (Optional)</h2>
                <p>Upload a promotional graphic or badge for this service.</p>
              </div>
            </div>

            <div className="profile-upload-container">
              <input
                ref={fileInputRef}
                id="svc_image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                onChange={handleImageChange}
                className="hidden-file-input"
              />

              {!preview ? (
                <label htmlFor="svc_image" className="upload-dropzone">
                  <div className="dropzone-icon-circle">
                    <UploadCloud size={28} className="text-emerald-500" />
                  </div>
                  <strong className="dropzone-text">Upload Service Image</strong>
                  <span className="dropzone-sub">Click to browse or drag and drop</span>
                  <small className="dropzone-hint">JPG, PNG, WebP, SVG (Max 2 MB)</small>
                </label>
              ) : (
                <div className="preview-container-box">
                  <div className="preview-image-wrapper">
                    <img src={preview} alt="Selected Service" className="preview-image" />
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

                    <label htmlFor="svc_image" className="change-photo-btn">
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
                <span>{isEdit ? 'Saving Changes…' : 'Creating Service…'}</span>
              </>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create Service'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
