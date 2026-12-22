'use client';

import { useState, useRef, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  FileText,
  Link as LinkIcon,
  FolderTree,
  UploadCloud,
  Trash2,
  Calendar,
  Sparkles,
  AlignLeft,
  Search,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, BlogPost, BlogPostStatus } from '@/lib/types';
import RichTextEditor from './RichTextEditor';

interface BlogFormProps {
  blog: BlogPost | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function BlogForm({ blog, onBack, onSaved }: BlogFormProps) {
  const isEdit = !!blog;

  // Form states
  const [title, setTitle] = useState(blog?.title ?? '');
  const [slug, setSlug] = useState(blog?.slug ?? '');
  const [categoryId, setCategoryId] = useState<number | string>(blog?.category_id ?? '');
  const [excerpt, setExcerpt] = useState(blog?.excerpt ?? '');
  const [content, setContent] = useState(blog?.content ?? '');
  const [status, setStatus] = useState<BlogPostStatus>(
    blog?.status ? (['active', 'published'].includes(blog.status) ? 'active' : 'inactive') : 'active'
  );
  const [publishedAt, setPublishedAt] = useState(
    blog?.published_at ? blog.published_at.substring(0, 10) : ''
  );
  const [metaTitle, setMetaTitle] = useState(blog?.meta_title ?? '');
  const [metaDescription, setMetaDescription] = useState(blog?.meta_description ?? '');

  // Image states
  const [preview, setPreview] = useState<string | null>(blog?.featured_image_url ?? null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Categories list
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);

  // UI & Error states
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Auto-generate slug on title change during Create mode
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

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.match(/^image\/(jpeg|png|jpg|webp|svg\+xml)$/)) {
      void toast('Please select a valid image file (JPG, PNG, WebP, SVG).', 'error');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      void toast('Image file size must be less than 2 MB.', 'error');
      return;
    }

    setImageFile(file);
    setRemoveImage(false);

    const reader = new FileReader();
    reader.onload = ev => {
      setPreview(ev.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = () => {
    setImageFile(null);
    setPreview(null);
    setRemoveImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    try {
      const fd = new FormData();
      fd.append('title', title);
      fd.append('slug', slug);
      if (categoryId) {
        fd.append('category_id', String(categoryId));
      }
      if (excerpt) {
        fd.append('excerpt', excerpt);
      }
      fd.append('content', content);
      fd.append('status', status);
      if (publishedAt) {
        fd.append('published_at', publishedAt);
      }
      if (metaTitle) {
        fd.append('meta_title', metaTitle);
      }
      if (metaDescription) {
        fd.append('meta_description', metaDescription);
      }

      if (imageFile) {
        fd.append('featured_image', imageFile);
      } else if (removeImage) {
        fd.append('remove_image', '1');
      }

      if (isEdit && blog) {
        // Laravel PUT with FormData via POST + _method
        fd.append('_method', 'PUT');
        await api<ApiResult<BlogPost>>(`/blogs/${blog.id}`, {
          method: 'POST',
          body: fd,
        });
        void toast('Blog post updated successfully.');
      } else {
        await api<ApiResult<BlogPost>>('/blogs', {
          method: 'POST',
          body: fd,
        });
        void toast('Blog post created successfully.');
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
        <h1 className="user-form-title">{isEdit ? 'Edit Blog Post' : 'Add New Blog Post'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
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
            <span className="crumb-current">{isEdit ? 'Edit Post' : 'Add Post'}</span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-sections-stack">
          {/* Card 1: Primary Details */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge blue">
                <FileText size={20} />
              </div>
              <div>
                <h2>Post Overview</h2>
                <p>Configure the title, URL slug, status, and concise summary.</p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Title */}
              <div className="form-field-group">
                <label htmlFor="blog_title">
                  Post Title <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <FileText size={16} className="input-lead-icon" />
                  <input
                    id="blog_title"
                    type="text"
                    placeholder="e.g. Market Outlook – High-Conviction Opportunities in 2026"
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
                <label htmlFor="blog_slug">
                  Slug URL <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 400 }}>(auto-generated if blank)</span>
                </label>
                <div className="input-icon-wrap">
                  <LinkIcon size={16} className="input-lead-icon" />
                  <input
                    id="blog_slug"
                    type="text"
                    placeholder="e.g. market-outlook-high-conviction-2026"
                    value={slug}
                    onChange={e => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    maxLength={255}
                  />
                </div>
                {errors.slug && (
                  <small className="field-error-text">{errors.slug[0]}</small>
                )}
              </div>

              {/* Status Switcher (Pills) */}
              <div className="form-field-group">
                <label>
                  Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['active', 'inactive'] as BlogPostStatus[]).map(val => (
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

              {/* Published Date */}
              <div className="form-field-group">
                <label htmlFor="blog_pub_date">Published Date</label>
                <div className="input-icon-wrap">
                  <Calendar size={16} className="input-lead-icon" />
                  <input
                    id="blog_pub_date"
                    type="date"
                    value={publishedAt}
                    onChange={e => setPublishedAt(e.target.value)}
                  />
                </div>
                {errors.published_at && (
                  <small className="field-error-text">{errors.published_at[0]}</small>
                )}
              </div>

              {/* Excerpt */}
              <div className="form-field-group full-span">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label htmlFor="blog_excerpt" style={{ marginBottom: 0 }}>
                    Short Summary / Excerpt
                  </label>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {excerpt ? excerpt.length : 0}/1000 characters
                  </span>
                </div>
                <div className="input-icon-wrap" style={{ alignItems: 'flex-start' }}>
                  <AlignLeft size={16} className="input-lead-icon" style={{ marginTop: '12px' }} />
                  <textarea
                    id="blog_excerpt"
                    rows={3}
                    className="upzet-textarea"
                    placeholder="Brief 1-2 sentence hook for cards and search snippets…"
                    value={excerpt}
                    onChange={e => setExcerpt(e.target.value)}
                    maxLength={1000}
                    style={{ minHeight: '85px', resize: 'vertical' }}
                  />
                </div>
                {errors.excerpt && (
                  <small className="field-error-text">{errors.excerpt[0]}</small>
                )}
              </div>
            </div>
          </div>

          {/* Card 2: Featured Image */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <UploadCloud size={20} />
              </div>
              <div>
                <h2>Featured Image (Optional)</h2>
                <p>Upload a banner or thumbnail for this post displayed on the Research page.</p>
              </div>
            </div>

            <div className="profile-upload-container">
              <input
                ref={fileInputRef}
                id="blog_image"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                onChange={handleImageChange}
                className="hidden-file-input"
              />

              {!preview ? (
                <label htmlFor="blog_image" className="upload-dropzone">
                  <div className="dropzone-icon-circle">
                    <UploadCloud size={28} className="text-emerald-500" />
                  </div>
                  <strong className="dropzone-text">Upload Featured Image</strong>
                  <span className="dropzone-sub">Click to browse or drag and drop</span>
                  <small className="dropzone-hint">JPG, PNG, WebP, SVG (Max 2 MB)</small>
                </label>
              ) : (
                <div className="preview-container-box">
                  <div className="preview-image-wrapper">
                    <img src={preview} alt="Featured Post" className="preview-image" />
                  </div>

                  <div className="preview-actions-row">
                    <button
                      type="button"
                      className="dustbin-remove-btn"
                      onClick={handleRemovePhoto}
                      title="Remove image"
                    >
                      <Trash2 size={16} />
                      <span>Remove Photo</span>
                    </button>

                    <label htmlFor="blog_image" className="change-photo-btn">
                      <UploadCloud size={15} />
                      <span>Change Photo</span>
                    </label>
                  </div>
                </div>
              )}

              {errors.featured_image && (
                <small className="field-error-text mt-2 block">
                  {errors.featured_image[0]}
                </small>
              )}
            </div>
          </div>

          {/* Card 3: Post Content (CKEditor) */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge purple">
                <Sparkles size={20} />
              </div>
              <div>
                <h2>Article Content <span className="text-danger">*</span></h2>
                <p>Comprehensive market analysis, charts, technical indicators, and sector breakdown.</p>
              </div>
            </div>

            <div style={{ marginTop: '14px' }}>
              <RichTextEditor
                value={content}
                onChange={setContent}
                placeholder="Write full market analysis, setup targets, and technical notes here…"
                minHeight={320}
              />
              {errors.content && (
                <small className="field-error-text mt-2 block">{errors.content[0]}</small>
              )}
            </div>
          </div>

          {/* Card 4: SEO Metadata (Optional) */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge orange">
                <Search size={20} />
              </div>
              <div>
                <h2>SEO &amp; Search Engine Optimization (Optional)</h2>
                <p>Customize meta title and description for search engines and social sharing.</p>
              </div>
            </div>

            <div className="form-fields-grid">
              <div className="form-field-group">
                <label htmlFor="blog_meta_title">Meta Title</label>
                <div className="input-icon-wrap">
                  <FileText size={16} className="input-lead-icon" />
                  <input
                    id="blog_meta_title"
                    type="text"
                    placeholder="Custom SEO title (defaults to post title)"
                    value={metaTitle}
                    onChange={e => setMetaTitle(e.target.value)}
                    maxLength={255}
                  />
                </div>
              </div>

              <div className="form-field-group">
                <label htmlFor="blog_meta_desc">Meta Description</label>
                <div className="input-icon-wrap">
                  <AlignLeft size={16} className="input-lead-icon" />
                  <input
                    id="blog_meta_desc"
                    type="text"
                    placeholder="Brief 150-160 char summary for Google snippets"
                    value={metaDescription}
                    onChange={e => setMetaDescription(e.target.value)}
                    maxLength={1000}
                  />
                </div>
              </div>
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
                <span>{isEdit ? 'Saving Changes…' : 'Publishing Post…'}</span>
              </>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create Blog Post'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
