'use client';

import { useState, useEffect, type FormEvent } from 'react';
import {
  ArrowLeft,
  Briefcase,
  FolderKanban,
  CreditCard,
  Clock,
  Sparkles,
  Plus,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
  Tag,
  FileText,
  X,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type {
  ApiResult,
  FieldErrors,
  Service,
  ServiceCategory,
  ServiceCategoryList,
  ServicePricing,
  ServiceStatus,
} from '@/lib/types';

interface ServicePricingFormProps {
  pricing: ServicePricing | null;
  onBack: () => void;
  onSaved: () => void;
}

export default function ServicePricingForm({ pricing, onBack, onSaved }: ServicePricingFormProps) {
  const isEdit = !!pricing;

  // Form states
  const [categoryId, setCategoryId] = useState<number | ''>(
    pricing?.service_category_id || (pricing?.service?.category?.id ?? '')
  );
  const [serviceId, setServiceId] = useState<number | ''>(
    pricing?.service_id ?? ''
  );
  const [name, setName] = useState(pricing?.name ?? '');
  const [duration, setDuration] = useState(pricing?.duration ?? '1 Month');
  const [price, setPrice] = useState<string>(
    pricing?.price !== null && pricing?.price !== undefined ? String(pricing.price) : ''
  );
  const [priceDisplay, setPriceDisplay] = useState(pricing?.price_display ?? '');
  const [description, setDescription] = useState(pricing?.description ?? '');
  const [gstApplicable, setGstApplicable] = useState(pricing?.gst_applicable ?? true);
  const [features, setFeatures] = useState<string[]>(
    Array.isArray(pricing?.features) && pricing.features.length > 0 ? pricing.features : []
  );
  const [newFeatureInput, setNewFeatureInput] = useState('');
  const [sortOrder, setSortOrder] = useState<number>(pricing?.sort_order ?? 0);
  const [status, setStatus] = useState<ServiceStatus>(pricing?.status ?? 'active');

  // Categories & Services list
  const [categories, setCategories] = useState<ServiceCategory[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loadingCats, setLoadingCats] = useState(false);
  const [loadingServices, setLoadingServices] = useState(false);

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Auto-generate display price if empty
  useEffect(() => {
    if (!isEdit && price && !priceDisplay) {
      const num = Number(price);
      if (!isNaN(num)) {
        const gstText = gstApplicable ? ' + 18% GST' : '';
        setPriceDisplay(`Rs. ${num.toLocaleString('en-IN')}${gstText}`);
      }
    }
  }, [price, gstApplicable, isEdit, priceDisplay]);

  // Load categories and all services for dropdown
  useEffect(() => {
    let active = true;
    async function loadData() {
      setLoadingCats(true);
      setLoadingServices(true);
      try {
        const [catRes, srvRes] = await Promise.all([
          api<ServiceCategoryList>('/service-categories?per_page=100'),
          api<{ data: Service[] }>('/services?per_page=100'),
        ]);
        if (active) {
          setCategories(catRes.data);
          const allServices = Array.isArray(srvRes.data) ? srvRes.data : [];
          setServices(allServices);

          if (!categoryId && catRes.data.length > 0 && !isEdit) {
            setCategoryId(catRes.data[0].id);
          }

          if (isEdit && !serviceId && pricing?.name) {
            const matchedSvc = allServices.find(s => s.name.trim().toLowerCase() === pricing.name.trim().toLowerCase());
            if (matchedSvc) {
              setServiceId(matchedSvc.id);
            }
          }
        }
      } catch (err) {
        if (active) {
          void toast(errorMessage(err), 'error');
        }
      } finally {
        if (active) {
          setLoadingCats(false);
          setLoadingServices(false);
        }
      }
    }
    void loadData();
    return () => {
      active = false;
    };
  }, []);

  function addFeature() {
    const trimmed = newFeatureInput.trim();
    if (!trimmed) return;
    if (!features.includes(trimmed)) {
      setFeatures(prev => [...prev, trimmed]);
    }
    setNewFeatureInput('');
  }

  function removeFeature(index: number) {
    setFeatures(prev => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const numericPrice = parseFloat(price);
    if (isNaN(numericPrice) || numericPrice < 0) {
      setErrors({ price: ['Please enter a valid numeric price (0 or greater).'] });
      setBusy(false);
      return;
    }

    if (!categoryId) {
      setErrors({ service_category_id: ['Please select a Service Category.'] });
      setBusy(false);
      return;
    }

    const finalName = name.trim() || (services.find(s => s.id === Number(serviceId))?.name ?? '').trim();

    if (!serviceId || !finalName) {
      setErrors({ service_id: ['Please select a Plan / Package Name.'] });
      setBusy(false);
      return;
    }

    const payload = {
      service_category_id: categoryId,
      service_id: Number(serviceId),
      name: finalName,
      duration: duration.trim(),
      price: numericPrice,
      price_display: priceDisplay.trim() || null,
      description: description.trim() || null,
      features: features.filter(Boolean),
      gst_applicable: gstApplicable,
      sort_order: sortOrder,
      status,
    };

    try {
      const endpoint = isEdit ? `/service-pricings/${pricing.id}` : '/service-pricings';
      const result = await api<ApiResult<ServicePricing>>(endpoint, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });

      void toast(result.message || (isEdit ? 'Pricing plan updated successfully.' : 'Pricing plan created successfully.'));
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

  // Filter services belonging to the selected category (or all if not matched)
  const availableServices = categoryId
    ? services.filter(s => Number(s.category_id) === Number(categoryId) || (serviceId && Number(s.id) === Number(serviceId)))
    : services;

  const selectedCategoryName = categories.find(c => c.id === Number(categoryId))?.name || 'Unassigned';
  const selectedServiceName = services.find(s => s.id === Number(serviceId))?.name || '';

  return (
    <div className="upzet-user-form-page">
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <h1 className="user-form-title">{isEdit ? 'Edit Pricing Plan' : 'Add New Pricing Plan'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Service Pricing"
            aria-label="Back to Service Pricing"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Service Pricing
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit Plan' : 'Add Plan'}</strong>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Form Columns + Right Sticky Summary Card */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        {/* LEFT COLUMN */}
        <div className="user-form-left">
          {/* Card 1: Plan Details */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <CreditCard size={20} />
              </div>
              <div>
                <h2>Plan Details &amp; Pricing</h2>
                <p>
                  {isEdit
                    ? 'Update duration validity, fee amount, and category assignment.'
                    : 'Configure a subscription pricing tier linked to a Service Category.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Service Category */}
              <div className="form-field-group">
                <label htmlFor="plan_cat">
                  Service Category <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <FolderKanban size={16} className="input-lead-icon" />
                  <select
                    id="plan_cat"
                    value={categoryId}
                    onChange={e => {
                      const newCatId = e.target.value ? Number(e.target.value) : '';
                      setCategoryId(newCatId);
                      // Reset selected service when category changes
                      setServiceId('');
                      setName('');
                    }}
                    className="upzet-select-full"
                    required
                  >
                    <option value="">{loadingCats ? 'Loading categories…' : '— Select Service Category —'}</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name} {cat.category_type ? `(${cat.category_type.name})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.service_category_id && (
                  <small className="field-error-text">{errors.service_category_id[0]}</small>
                )}
              </div>

              {/* Status Switcher */}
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
                {errors.status && <small className="field-error-text">{errors.status[0]}</small>}
              </div>

              {/* Plan / Package Name Dropdown (Populated by services of selected category) */}
              <div className="form-field-group">
                <label htmlFor="plan_service_select">
                  Plan / Package Name <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Briefcase size={16} className="input-lead-icon" />
                  <select
                    id="plan_service_select"
                    value={serviceId}
                    onChange={e => {
                      const val = e.target.value ? Number(e.target.value) : '';
                      setServiceId(val);
                      const matched = services.find(s => s.id === val);
                      if (matched) {
                        setName(matched.name);
                        // Also auto-select category if not selected
                        if (matched.category_id && (!categoryId || categoryId !== matched.category_id)) {
                          setCategoryId(matched.category_id);
                        }
                      } else {
                        setName('');
                      }
                    }}
                    className="upzet-select-full"
                    required
                  >
                    <option value="">
                      {loadingServices
                        ? 'Loading services…'
                        : availableServices.length === 0
                        ? '— No services found for this category —'
                        : '— Select Plan / Package Name —'}
                    </option>
                    {availableServices.map(svc => (
                      <option key={svc.id} value={svc.id}>
                        {svc.name}
                      </option>
                    ))}
                  </select>
                </div>
                {errors.name && <small className="field-error-text">{errors.name[0]}</small>}
                {errors.service_id && <small className="field-error-text">{errors.service_id[0]}</small>}
              </div>

              {/* Duration / Validity with Interactive Bubble Buttons */}
              <div className="form-field-group">
                <label htmlFor="plan_dur">
                  Duration / Validity <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <Clock size={16} className="input-lead-icon" />
                  <input
                    id="plan_dur"
                    type="text"
                    placeholder="e.g. 1 Month, 3 Months, 1 Year"
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                    maxLength={120}
                    required
                  />
                </div>
                {/* Interactive Duration Bubble Buttons */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                  {['1 Month', '3 Months', '6 Months', '1 Year', 'Lifetime'].map(preset => {
                    const isSelected = duration.trim().toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setDuration(preset)}
                        style={{
                          padding: '6px 14px',
                          fontSize: '12px',
                          fontWeight: 600,
                          borderRadius: '20px',
                          border: isSelected
                            ? '1.5px solid var(--primary-teal, #10b981)'
                            : '1px solid var(--border-color, #e2e8f0)',
                          background: isSelected ? 'var(--primary-teal, #10b981)' : 'var(--bg-card, #ffffff)',
                          color: isSelected ? '#ffffff' : 'var(--text-main, #334155)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 2px 6px rgba(16, 185, 129, 0.3)' : 'none',
                        }}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                {errors.duration && <small className="field-error-text">{errors.duration[0]}</small>}
              </div>

              {/* Price (₹) */}
              <div className="form-field-group">
                <label htmlFor="plan_price">
                  Price (₹) <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <CreditCard size={16} className="input-lead-icon" />
                  <input
                    id="plan_price"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="e.g. 14999.00"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    required
                  />
                </div>
                {errors.price && <small className="field-error-text">{errors.price[0]}</small>}
              </div>

              {/* Price Display */}
              <div className="form-field-group">
                <label htmlFor="plan_display">
                  Display Price Text <small className="text-muted">(Optional)</small>
                </label>
                <div className="input-icon-wrap">
                  <Tag size={16} className="input-lead-icon" />
                  <input
                    id="plan_display"
                    type="text"
                    placeholder="e.g. Rs. 15,000 + 18% GST"
                    value={priceDisplay}
                    onChange={e => setPriceDisplay(e.target.value)}
                    maxLength={120}
                  />
                </div>
                {errors.price_display && (
                  <small className="field-error-text">{errors.price_display[0]}</small>
                )}
              </div>

              {/* GST Applicable Checkbox */}
              <div className="form-field-group full-span" style={{ marginTop: '4px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={gstApplicable}
                    onChange={e => setGstApplicable(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'var(--primary-teal, #0d9488)', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--text-main, #1e293b)' }}>
                    GST Applicable (18% Goods &amp; Services Tax applies to this subscription)
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Card 2: Description & Features */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge blue">
                <FileText size={20} />
              </div>
              <div>
                <h2>Plan Description &amp; Features</h2>
                <p>Highlight advisory calls, frequency, relationship managers, and subscription benefits.</p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Description */}
              <div className="form-field-group full-span">
                <label htmlFor="plan_desc">Plan Description / Scope</label>
                <textarea
                  id="plan_desc"
                  rows={4}
                  placeholder="Outline the scope of recommendations, intraday vs positional calls, risk appetite..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="upzet-input"
                />
                {errors.description && (
                  <small className="field-error-text">{errors.description[0]}</small>
                )}
              </div>

              {/* Features Builder */}
              <div className="form-field-group full-span">
                <label>Key Features &amp; Deliverables ({features.length})</label>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                  <input
                    type="text"
                    placeholder="e.g. Daily 2-3 High Conviction Calls, Dedicated RM..."
                    value={newFeatureInput}
                    onChange={e => setNewFeatureInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addFeature();
                      }
                    }}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={addFeature}
                    className="upzet-btn-secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}
                  >
                    <Plus size={15} />
                    <span>Add</span>
                  </button>
                </div>

                {features.length === 0 ? (
                  <p style={{ fontSize: '12px', color: '#94a3b8', fontStyle: 'italic', margin: '4px 0' }}>
                    No features added yet. Add bullet points above to display on pricing comparison cards.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {features.map((feat, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '8px 12px',
                          background: '#f8fafc',
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <CheckCircle2 size={15} className="text-teal-600" />
                          <span style={{ fontSize: '13px', color: '#334155' }}>{feat}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFeature(idx)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#94a3b8',
                            cursor: 'pointer',
                            padding: '2px',
                          }}
                          title="Remove feature"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Sticky Summary & Action Card */}
        <div className="user-form-right">
          <div className="upzet-card" style={{ position: 'sticky', top: '24px' }}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid var(--border-color, #e2e8f0)' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 700, margin: 0 }}>Plan Summary</h3>
              <p style={{ fontSize: '12px', color: '#64748b', marginTop: '2px', marginBottom: 0 }}>
                Live overview of your pricing tier.
              </p>
            </div>

            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Category Pill */}
              <div>
                <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: '#94a3b8' }}>
                  Assigned Category
                </span>
                <div style={{ marginTop: '4px', fontSize: '13.5px', fontWeight: 600, color: 'var(--text-main, #1e293b)' }}>
                  {selectedCategoryName}
                </div>
              </div>

              {/* Linked Service */}
              {selectedServiceName && (
                <div>
                  <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: '#94a3b8' }}>
                    Linked Service / Product
                  </span>
                  <div style={{ marginTop: '4px', fontSize: '13.5px', fontWeight: 600, color: 'var(--primary-teal, #0d9488)' }}>
                    {selectedServiceName}
                  </div>
                </div>
              )}

              {/* Price Preview */}
              <div>
                <span style={{ fontSize: '11px', fontWeight: 600, textTransform: 'uppercase', color: '#94a3b8' }}>
                  Fee / Cost
                </span>
                <div style={{ marginTop: '4px', fontSize: '18px', fontWeight: 800, color: '#0d9488' }}>
                  ₹{price ? Number(price).toLocaleString('en-IN') : '0.00'}
                  <span style={{ fontSize: '12px', fontWeight: 500, color: '#64748b', marginLeft: '6px' }}>
                    / {duration || 'duration'}
                  </span>
                </div>
                {gstApplicable && (
                  <span style={{ fontSize: '11px', color: '#059669', display: 'block', marginTop: '2px' }}>
                    + 18% GST Applicable
                  </span>
                )}
              </div>

              {/* Sort Order Input */}
              <div className="form-field-group">
                <label htmlFor="plan_sort_order">Sort Order</label>
                <div className="input-icon-wrap">
                  <SlidersHorizontal size={16} className="input-lead-icon" />
                  <input
                    id="plan_sort_order"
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

              {/* Submit Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '8px' }}>
                <button
                  type="submit"
                  className="upzet-btn-primary"
                  disabled={busy}
                  style={{ width: '100%', justifyContent: 'center', height: '42px', fontSize: '13.5px' }}
                >
                  <span>{busy ? 'Saving Plan…' : isEdit ? 'Update Pricing Plan' : 'Publish Pricing Plan'}</span>
                </button>
                <button
                  type="button"
                  className="upzet-btn-secondary"
                  onClick={onBack}
                  disabled={busy}
                  style={{ width: '100%', justifyContent: 'center', height: '40px', fontSize: '13px' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
