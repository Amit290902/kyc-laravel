'use client';

import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  MapPin,
  Mail,
  Phone,
  Globe,
  Navigation,
  ExternalLink,
  Compass,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { ApiResult, FieldErrors, Location, LocationStatus } from '@/lib/types';

interface LocationFormProps {
  location: Location | null; // null for Create, Location for Edit
  onBack: () => void;
  onSaved: () => void;
}

export default function LocationForm({ location, onBack, onSaved }: LocationFormProps) {
  const isEdit = !!location;

  // Form states
  const [name, setName] = useState(location?.name ?? '');
  const [slug, setSlug] = useState(location?.slug ?? '');
  const [address, setAddress] = useState(location?.address ?? '');
  const [city, setCity] = useState(location?.city ?? '');
  const [state, setState] = useState(location?.state ?? '');
  const [country, setCountry] = useState(location?.country ?? 'India');
  const [pincode, setPincode] = useState(location?.pincode ?? '');
  const [latitude, setLatitude] = useState(location?.latitude !== null && location?.latitude !== undefined ? String(location.latitude) : '');
  const [longitude, setLongitude] = useState(location?.longitude !== null && location?.longitude !== undefined ? String(location.longitude) : '');
  const [phone, setPhone] = useState(location?.phone ?? '');
  const [email, setEmail] = useState(location?.email ?? '');
  const [mapUrl, setMapUrl] = useState(location?.map_url ?? '');
  const [status, setStatus] = useState<LocationStatus>(location?.status ?? 'active');

  // Submission & Validation
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});

  // Auto-generate slug suggestion from name if slug not explicitly edited
  function handleNameChange(val: string) {
    setName(val);
    if (!isEdit && !slug) {
      // Keep blank or auto suggest
    }
  }

  // Form submission
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setErrors({});

    const payload: Record<string, unknown> = {
      name,
      status,
      address: address.trim() || null,
      city: city.trim() || null,
      state: state.trim() || null,
      country: country.trim() || 'India',
      pincode: pincode.trim() || null,
      phone: phone.trim() || null,
      email: email.trim() || null,
      map_url: mapUrl.trim() || null,
      latitude: latitude.trim() ? parseFloat(latitude) : null,
      longitude: longitude.trim() ? parseFloat(longitude) : null,
    };

    if (slug.trim()) {
      payload.slug = slug.trim();
    }

    try {
      const endpoint = isEdit ? `/locations/${location.uuid}` : '/locations';
      const method = isEdit ? 'PUT' : 'POST';

      const result = await api<ApiResult<Location>>(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      void toast(result.message || (isEdit ? 'Location updated successfully.' : 'Location created successfully.'));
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
        <h1 className="user-form-title">{isEdit ? 'Edit Location' : 'Add New Location'}</h1>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={busy}
            title="Back to Locations"
            aria-label="Back to Locations"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Locations
            </button>
            <span className="crumb-sep">/</span>
            <strong>{isEdit ? 'Edit Location' : 'Add New Location'}</strong>
          </div>
        </div>
      </div>

      {/* Main Layout: Left Form Columns */}
      <form onSubmit={handleSubmit} className="user-form-grid">
        <div className="user-form-left">
          {/* Card 1: Basic & Contact Information */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge">
                <MapPin size={20} />
              </div>
              <div>
                <h2>Location Information</h2>
                <p>
                  {isEdit
                    ? 'Update office details, branch name, and contact information.'
                    : 'Fill in the details to add a new physical branch or office location.'}
                </p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Location Name */}
              <div className="form-field-group">
                <label htmlFor="loc-name">
                  Location / Branch Name <span className="text-danger">*</span>
                </label>
                <div className="input-icon-wrap">
                  <MapPin size={16} className="input-lead-icon" />
                  <input
                    id="loc-name"
                    type="text"
                    placeholder="e.g. Mumbai Corporate Office"
                    value={name}
                    onChange={e => handleNameChange(e.target.value)}
                    maxLength={255}
                    required
                  />
                </div>
                {errors.name && <small className="field-error-text">{errors.name[0]}</small>}
              </div>

              {/* Slug */}
              <div className="form-field-group">
                <label htmlFor="loc-slug">Slug (URL Key)</label>
                <div className="input-icon-wrap">
                  <Globe size={16} className="input-lead-icon" />
                  <input
                    id="loc-slug"
                    type="text"
                    placeholder="Auto-generated if left blank"
                    value={slug}
                    onChange={e => setSlug(e.target.value)}
                    maxLength={255}
                  />
                </div>
                {errors.slug && <small className="field-error-text">{errors.slug[0]}</small>}
              </div>

              {/* Status Switcher (Exact same pill button design as UserForm) */}
              <div className="form-field-group">
                <label>
                  Status <span className="text-danger">*</span>
                </label>
                <div className="status-toggle-row">
                  {(['active', 'inactive'] as LocationStatus[]).map(val => (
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

              {/* Phone Number with Country Code */}
              <div className="form-field-group">
                <label htmlFor="loc-phone">Phone Number</label>
                <div className="input-phone-combo">
                  <div className="country-code-pill">
                    <span className="country-flag">🇮🇳</span>
                    <span className="code-text">+91</span>
                  </div>
                  <div className="input-icon-wrap flex-1">
                    <Phone size={15} className="input-lead-icon" />
                    <input
                      id="loc-phone"
                      type="tel"
                      placeholder="Enter branch contact phone"
                      value={phone}
                      onChange={e => setPhone(e.target.value)}
                      maxLength={25}
                    />
                  </div>
                </div>
                {errors.phone && <small className="field-error-text">{errors.phone[0]}</small>}
              </div>

              {/* Email Address */}
              <div className="form-field-group">
                <label htmlFor="loc-email">Email Address</label>
                <div className="input-icon-wrap">
                  <Mail size={16} className="input-lead-icon" />
                  <input
                    id="loc-email"
                    type="email"
                    placeholder="e.g. branch@trading.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    maxLength={255}
                  />
                </div>
                {errors.email && <small className="field-error-text">{errors.email[0]}</small>}
              </div>
            </div>
          </div>

          {/* Card 2: Address & Geolocation */}
          <div className="upzet-card form-section-card">
            <div className="form-card-header">
              <div className="section-icon-badge teal">
                <Navigation size={20} />
              </div>
              <div>
                <h2>Address & Geolocation</h2>
                <p>Physical street location, city, state, postal code, and map coordinates.</p>
              </div>
            </div>

            <div className="form-fields-grid">
              {/* Full Address */}
              <div className="form-field-group col-span-full">
                <label htmlFor="loc-address">Street Address</label>
                <div className="input-icon-wrap">
                  <MapPin size={16} className="input-lead-icon" />
                  <input
                    id="loc-address"
                    type="text"
                    placeholder="Building, Street, Area, Floor number..."
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    maxLength={1000}
                  />
                </div>
                {errors.address && <small className="field-error-text">{errors.address[0]}</small>}
              </div>

              {/* City */}
              <div className="form-field-group">
                <label htmlFor="loc-city">City</label>
                <div className="input-icon-wrap">
                  <Navigation size={16} className="input-lead-icon" />
                  <input
                    id="loc-city"
                    type="text"
                    placeholder="e.g. Mumbai"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    maxLength={100}
                  />
                </div>
                {errors.city && <small className="field-error-text">{errors.city[0]}</small>}
              </div>

              {/* State */}
              <div className="form-field-group">
                <label htmlFor="loc-state">State / Province</label>
                <div className="input-icon-wrap">
                  <Navigation size={16} className="input-lead-icon" />
                  <input
                    id="loc-state"
                    type="text"
                    placeholder="e.g. Maharashtra"
                    value={state}
                    onChange={e => setState(e.target.value)}
                    maxLength={100}
                  />
                </div>
                {errors.state && <small className="field-error-text">{errors.state[0]}</small>}
              </div>

              {/* Country */}
              <div className="form-field-group">
                <label htmlFor="loc-country">Country</label>
                <div className="input-icon-wrap">
                  <Globe size={16} className="input-lead-icon" />
                  <input
                    id="loc-country"
                    type="text"
                    placeholder="e.g. India"
                    value={country}
                    onChange={e => setCountry(e.target.value)}
                    maxLength={100}
                  />
                </div>
                {errors.country && <small className="field-error-text">{errors.country[0]}</small>}
              </div>

              {/* Pincode */}
              <div className="form-field-group">
                <label htmlFor="loc-pincode">Pincode / Postal Code</label>
                <div className="input-icon-wrap">
                  <Compass size={16} className="input-lead-icon" />
                  <input
                    id="loc-pincode"
                    type="text"
                    placeholder="e.g. 400051"
                    value={pincode}
                    onChange={e => setPincode(e.target.value)}
                    maxLength={20}
                  />
                </div>
                {errors.pincode && <small className="field-error-text">{errors.pincode[0]}</small>}
              </div>

              {/* Latitude */}
              <div className="form-field-group">
                <label htmlFor="loc-lat">Latitude (-90 to +90)</label>
                <div className="input-icon-wrap">
                  <Compass size={16} className="input-lead-icon" />
                  <input
                    id="loc-lat"
                    type="number"
                    step="any"
                    placeholder="e.g. 19.065712"
                    value={latitude}
                    onChange={e => setLatitude(e.target.value)}
                  />
                </div>
                {errors.latitude && <small className="field-error-text">{errors.latitude[0]}</small>}
              </div>

              {/* Longitude */}
              <div className="form-field-group">
                <label htmlFor="loc-long">Longitude (-180 to +180)</label>
                <div className="input-icon-wrap">
                  <Compass size={16} className="input-lead-icon" />
                  <input
                    id="loc-long"
                    type="number"
                    step="any"
                    placeholder="e.g. 72.868234"
                    value={longitude}
                    onChange={e => setLongitude(e.target.value)}
                  />
                </div>
                {errors.longitude && <small className="field-error-text">{errors.longitude[0]}</small>}
              </div>

              {/* Map URL */}
              <div className="form-field-group col-span-full">
                <div className="flex items-center justify-between">
                  <label htmlFor="loc-map">Google Maps Link / Embed URL</label>
                  {mapUrl && (
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-500 hover:underline flex items-center gap-1 mb-1"
                    >
                      <span>Preview Map</span>
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
                <div className="input-icon-wrap">
                  <ExternalLink size={16} className="input-lead-icon" />
                  <input
                    id="loc-map"
                    type="text"
                    placeholder="https://maps.google.com/?q=..."
                    value={mapUrl}
                    onChange={e => setMapUrl(e.target.value)}
                    maxLength={1000}
                  />
                </div>
                {errors.map_url && <small className="field-error-text">{errors.map_url[0]}</small>}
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
                <span>{isEdit ? 'Saving Changes…' : 'Creating Location…'}</span>
              </>
            ) : (
              <span>{isEdit ? 'Save Changes' : 'Create Location'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
