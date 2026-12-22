'use client';

import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  FolderKanban,
  Globe,
  Tag,
  Briefcase,
  Calendar,
  ExternalLink,
  UploadCloud,
  Trash2,
  Hash,
  FileText,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, Project, ProjectStatus } from '@/lib/types';

interface ProjectFormProps {
  project: Project | null; // null for Create, Project for Edit
  onBack: () => void;
  onSaved: () => void;
}

export default function ProjectForm({ project, onBack, onSaved }: ProjectFormProps) {
  const isEdit = !!project;

  // Form states
  const [title, setTitle] = useState(project?.title ?? '');
  const [slug, setSlug] = useState(project?.slug ?? '');
  const [shortDescription, setShortDescription] = useState(project?.short_description ?? '');
  const [description, setDescription] = useState(project?.description ?? '');
  const [clientName, setClientName] = useState(project?.client_name ?? '');
  const [category, setCategory] = useState(project?.category ?? '');
  const [projectUrl, setProjectUrl] = useState(project?.project_url ?? '');
  const [completionDate, setCompletionDate] = useState(project?.completion_date ?? '');
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? 'active');
  const [sortOrder, setSortOrder] = useState<number>(project?.sort_order ?? 0);

  // Thumbnail states (matching UserForm profile image upload)
  const [preview, setPreview] = useState<string | null>(project?.thumbnail ?? null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeThumbnail, setRemoveThumbnail] = useState(false);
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

  // Handle thumbnail selection
  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      void toast('Thumbnail image file must be less than 2 MB.', 'error');
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      void toast('Only JPG, PNG and WebP images are allowed.', 'error');
      return;
    }

    setSelectedFile(file);
    setRemoveThumbnail(false);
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
    setRemoveThumbnail(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    void toast('Thumbnail removed. Click save to apply changes.');
  }

  // Form submission
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const formData = new FormData();
    formData.append('title', title);
    if (slug.trim()) formData.append('slug', slug.trim());
    if (shortDescription.trim()) formData.append('short_description', shortDescription.trim());
    if (description.trim()) formData.append('description', description.trim());
    if (clientName.trim()) formData.append('client_name', clientName.trim());
    if (category.trim()) formData.append('category', category.trim());
    if (projectUrl.trim()) formData.append('project_url', projectUrl.trim());
    if (completionDate) formData.append('completion_date', completionDate);
    formData.append('status', status);
    formData.append('sort_order', String(sortOrder));

    if (selectedFile) {
      formData.append('thumbnail', selectedFile);
    }

    if (removeThumbnail) {
      formData.append('remove_thumbnail', '1');
    }

    if (isEdit) {
      formData.append('_method', 'PUT');
    }

    try {
      const endpoint = isEdit ? `/projects/${project.uuid}` : '/projects';
      const result = await api<ApiResult<Project>>(endpoint, {
        method: 'POST',
        body: formData,
      });

      void toast(result.message || (isEdit ? 'Project updated successfully.' : 'Project created successfully.'));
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
        <h1 className="user-form-title">{isEdit ? 'Edit Project' : 'Add New Project'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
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
            <strong>{isEdit ? 'Edit Project' : 'Add New Project'}</strong>
          </div>
        </div>
      </div>

      {/* Main Layout: Left Form Columns */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        <div className="user-form-left">
          {/* Card 1: Project Information */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <FolderKanban size={20} />
              </div>
              <div>
                <h2>Project Information</h2>
                <p>
                  {isEdit
                    ? 'Update project details, client, category, and display order.'
                    : 'Fill in the information to showcase a new portfolio project.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Project Title */}
              <div className="form-field-group">
                <label htmlFor="project-title">
                  Project Title <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <FolderKanban size={16} className="input-lead-icon" />
                  <input
                    id="project-title"
                    type="text"
                    placeholder="e.g. Algorithmic Arbitrage Bot"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    maxLength={255}
                    required
                  />
                </div>
                {errors.title && <small className="field-error-text">{errors.title[0]}</small>}
              </div>

              {/* Slug */}
              <div className="form-field-group">
                <label htmlFor="project-slug">Slug (URL Key)</label>
                <div className="input-icon-wrap">
                  <Globe size={16} className="input-lead-icon" />
                  <input
                    id="project-slug"
                    type="text"
                    placeholder="Auto-generated if left blank"
                    value={slug}
                    onChange={e => setSlug(e.target.value)}
                    maxLength={255}
                  />
                </div>
                {errors.slug && <small className="field-error-text">{errors.slug[0]}</small>}
              </div>

              {/* Client Name */}
              <div className="form-field-group">
                <label htmlFor="project-client">Client / Partner Name</label>
                <div className="input-icon-wrap">
                  <Briefcase size={16} className="input-lead-icon" />
                  <input
                    id="project-client"
                    type="text"
                    placeholder="e.g. Apex Quant Capital"
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    maxLength={255}
                  />
                </div>
                {errors.client_name && <small className="field-error-text">{errors.client_name[0]}</small>}
              </div>

              {/* Category */}
              <div className="form-field-group">
                <label htmlFor="project-cat">Category / Domain</label>
                <div className="input-icon-wrap">
                  <Tag size={16} className="input-lead-icon" />
                  <input
                    id="project-cat"
                    type="text"
                    placeholder="e.g. Automated Trading, Fintech"
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    maxLength={100}
                  />
                </div>
                {errors.category && <small className="field-error-text">{errors.category[0]}</small>}
              </div>

              {/* Status Switcher (Exact same pill button design as UserForm) */}
              <div className="form-field-group">
                <label>
                  Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['active', 'inactive'] as ProjectStatus[]).map(val => (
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
                {errors.status && <small className="field-error-text">{errors.status[0]}</small>}
              </div>

              {/* Sort Order */}
              <div className="form-field-group">
                <label htmlFor="project-order">Sort Order / Priority</label>
                <div className="input-icon-wrap">
                  <Hash size={16} className="input-lead-icon" />
                  <input
                    id="project-order"
                    type="number"
                    min={0}
                    placeholder="0"
                    value={sortOrder}
                    onChange={e => setSortOrder(Number(e.target.value))}
                  />
                </div>
                {errors.sort_order && <small className="field-error-text">{errors.sort_order[0]}</small>}
              </div>
            </div>
          </div>

          {/* Card 2: Thumbnail Upload with Live Preview & Dustbin Remove (Matching UserForm exactly) */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <UploadCloud size={20} />
              </div>
              <div>
                <h2>Project Thumbnail (Optional)</h2>
                <p>Upload a preview cover image for this project. JPG, PNG or WebP, up to 2 MB.</p>
              </div>
            </div>

            <div className="profile-upload-container">
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                id="project-thumbnail-input"
                name="thumbnail"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageChange}
                className="hidden-file-input"
              />

              {!preview ? (
                /* Empty Upload Dropzone */
                <label htmlFor="project-thumbnail-input" className="upload-dropzone">
                  <div className="dropzone-icon-circle">
                    <UploadCloud size={28} className="text-emerald-500" />
                  </div>
                  <strong className="dropzone-text">Upload Project Thumbnail</strong>
                  <span className="dropzone-sub">Click to browse or drag and drop</span>
                  <small className="dropzone-hint">JPG, PNG, WebP (Max 2 MB)</small>
                </label>
              ) : (
                /* Selected Image Preview with Dustbin Remove Icon below it */
                <div className="preview-container-box">
                  <div className="preview-image-wrapper">
                    <img src={preview} alt="Selected Thumbnail" className="preview-image" />
                  </div>

                  {/* DUSTBIN / TRASH ICON BUTTON RIGHT BELOW THE PREVIEW */}
                  <div className="preview-actions-row">
                    <button
                      type="button"
                      className="dustbin-remove-btn"
                      onClick={handleRemoveImage}
                      title="Remove thumbnail"
                    >
                      <Trash2 size={16} />
                      <span>Remove Thumbnail</span>
                    </button>

                    <label htmlFor="project-thumbnail-input" className="change-photo-btn">
                      <UploadCloud size={15} />
                      <span>Change Thumbnail</span>
                    </label>
                  </div>
                </div>
              )}

              {errors.thumbnail && (
                <small className="field-error-text mt-2 block">{errors.thumbnail[0]}</small>
              )}
            </div>
          </div>

          {/* Card 3: Descriptions, URL & Timeline */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge orange">
                <FileText size={20} />
              </div>
              <div>
                <h2>Details & Timeline</h2>
                <p>Provide project summary, full overview, live URL, and completion date.</p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Short Description */}
              <div className="form-field-group col-span-full">
                <label htmlFor="project-short-desc">Short Description (Summary)</label>
                <div className="input-icon-wrap">
                  <input
                    id="project-short-desc"
                    type="text"
                    placeholder="Brief 1-2 sentence overview of this project..."
                    value={shortDescription}
                    onChange={e => setShortDescription(e.target.value)}
                    maxLength={1000}
                  />
                </div>
                {errors.short_description && (
                  <small className="field-error-text">{errors.short_description[0]}</small>
                )}
              </div>

              {/* Full Description */}
              <div className="form-field-group col-span-full">
                <label htmlFor="project-full-desc">Full Project Overview / Technical Notes</label>
                <textarea
                  id="project-full-desc"
                  rows={4}
                  className="upzet-textarea"
                  placeholder="Comprehensive description of technologies, deliverables, and performance metrics..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 8,
                    border: '1px solid var(--border-color)',
                    background: 'var(--bg-input, transparent)',
                    color: 'inherit',
                    fontSize: 14,
                    outline: 'none',
                    resize: 'vertical',
                  }}
                />
                {errors.description && (
                  <small className="field-error-text">{errors.description[0]}</small>
                )}
              </div>

              {/* Project URL */}
              <div className="form-field-group">
                <div className="flex items-center justify-between">
                  <label htmlFor="project-url">Live URL / Demo Link</label>
                  {projectUrl && (
                    <a
                      href={projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-500 hover:underline flex items-center gap-1 mb-1"
                    >
                      <span>Preview Link</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
                <div className="input-icon-wrap">
                  <ExternalLink size={16} className="input-lead-icon" />
                  <input
                    id="project-url"
                    type="url"
                    placeholder="https://client-project.com"
                    value={projectUrl}
                    onChange={e => setProjectUrl(e.target.value)}
                    maxLength={1000}
                  />
                </div>
                {errors.project_url && (
                  <small className="field-error-text">{errors.project_url[0]}</small>
                )}
              </div>

              {/* Completion Date */}
              <div className="form-field-group">
                <label htmlFor="project-date">Completion Date</label>
                <div className="input-icon-wrap">
                  <Calendar size={16} className="input-lead-icon" />
                  <input
                    id="project-date"
                    type="date"
                    value={completionDate}
                    onChange={e => setCompletionDate(e.target.value)}
                  />
                </div>
                {errors.completion_date && (
                  <small className="field-error-text">{errors.completion_date[0]}</small>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions Bar (Matching UserForm exactly) */}
        <div className="user-form-actions-bar">
          <button type="button" className="upzet-btn-secondary" onClick={onBack} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="upzet-btn-primary" disabled={busy}>
            {busy ? (
              <>
                <span className="upzet-spinner-sm" />
                <span>{isEdit ? 'Saving Changes…' : 'Creating Project…'}</span>
              </>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create Project'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
