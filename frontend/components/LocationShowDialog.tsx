'use client';

import { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Pencil,
  Trash2,
  MapPin,
  Mail,
  Phone,
  Calendar,
  Hash,
  Key,
  Globe,
  Navigation,
  ExternalLink,
  Compass,
} from 'lucide-react';
import { formatDate } from '@/lib/format';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import type { Location } from '@/lib/types';

interface LocationShowDialogProps {
  location: Location;
  onClose: () => void;
  onEdit: (location: Location) => void;
  onDelete: (location: Location) => void;
}

export default function LocationShowDialog({ location, onClose, onEdit, onDelete }: LocationShowDialogProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  function copyToClipboard(text: string, label: string) {
    void navigator.clipboard.writeText(text);
    setCopiedKey(label);
    void toast(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  const coordinatesDisplay =
    location.latitude !== null && location.longitude !== null
      ? `${location.latitude}, ${location.longitude}`
      : null;

  const geoMapLink = coordinatesDisplay
    ? `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`
    : location.map_url;

  return (
    <div className="user-dialog-overlay" onClick={onClose}>
      <div className="user-show-card" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="dialog-top-bar">
          <div className="dialog-badge-group">
            <span className="dialog-eyebrow">LOCATION DETAILS</span>
            <span className={`status-pill ${location.status}`}>
              <span className={`status-dot ${location.status}`} />
              <span className="capitalize">{location.status ? location.status.charAt(0).toUpperCase() + location.status.slice(1) : ''}</span>
            </span>
          </div>
          <button type="button" className="dialog-close-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        {/* Profile Header */}
        <div className="user-show-profile">
          <div className="show-avatar-large">
            <span className="show-avatar-initials">
              <MapPin size={32} />
            </span>
          </div>
          <h2 className="show-user-name">{location.name}</h2>
          <span className="show-user-role">
            {[location.city, location.state, location.country].filter(Boolean).join(', ') || 'Physical Office Location'}
          </span>
        </div>

        {/* Detail Items Grid */}
        <div className="user-show-details-list">
          {/* Slug */}
          <div className="detail-row">
            <div className="detail-label">
              <Globe size={15} />
              <span>Slug</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code">{location.slug}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(location.slug, 'Slug')}
                title="Copy slug"
              >
                {copiedKey === 'Slug' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Full Address */}
          <div className="detail-row">
            <div className="detail-label">
              <Navigation size={15} />
              <span>Street Address</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{location.address || 'Not specified'}</span>
            </div>
          </div>

          {/* City / State / Country / Pincode */}
          <div className="detail-row">
            <div className="detail-label">
              <MapPin size={15} />
              <span>City & State</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">
                {[location.city, location.state].filter(Boolean).join(', ') || '—'}
              </span>
            </div>
          </div>

          <div className="detail-row">
            <div className="detail-label">
              <Globe size={15} />
              <span>Country & Pincode</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">
                {[location.country, location.pincode].filter(Boolean).join(' - ') || '—'}
              </span>
            </div>
          </div>

          {/* Coordinates */}
          <div className="detail-row">
            <div className="detail-label">
              <Compass size={15} />
              <span>Coordinates</span>
            </div>
            <div className="detail-value-wrap">
              {coordinatesDisplay ? (
                <>
                  <code className="detail-code">{coordinatesDisplay}</code>
                  {geoMapLink && (
                    <a
                      href={geoMapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="copy-icon-btn"
                      title="Open on Google Maps"
                    >
                      <ExternalLink size={14} />
                    </a>
                  )}
                </>
              ) : (
                <span className="detail-value text-muted">Not specified</span>
              )}
            </div>
          </div>

          {/* Phone */}
          <div className="detail-row">
            <div className="detail-label">
              <Phone size={15} />
              <span>Phone Number</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{location.phone || 'Not provided'}</span>
              {location.phone && (
                <button
                  type="button"
                  className="copy-icon-btn"
                  onClick={() => copyToClipboard(location.phone!, 'Phone')}
                  title="Copy phone"
                >
                  {copiedKey === 'Phone' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              )}
            </div>
          </div>

          {/* Email */}
          <div className="detail-row">
            <div className="detail-label">
              <Mail size={15} />
              <span>Email Address</span>
            </div>
            <div className="detail-value-wrap">
              <strong className="detail-value">{location.email || 'Not provided'}</strong>
              {location.email && (
                <button
                  type="button"
                  className="copy-icon-btn"
                  onClick={() => copyToClipboard(location.email!, 'Email')}
                  title="Copy email"
                >
                  {copiedKey === 'Email' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              )}
            </div>
          </div>

          {/* Map URL */}
          {location.map_url && (
            <div className="detail-row">
              <div className="detail-label">
                <ExternalLink size={15} />
                <span>Map URL</span>
              </div>
              <div className="detail-value-wrap">
                <a
                  href={location.map_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-blue-500 hover:underline max-w-[200px] truncate block"
                >
                  {location.map_url}
                </a>
                <button
                  type="button"
                  className="copy-icon-btn"
                  onClick={() => copyToClipboard(location.map_url!, 'Map URL')}
                  title="Copy Map URL"
                >
                  {copiedKey === 'Map URL' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          )}

          {/* Record ID */}
          <div className="detail-row">
            <div className="detail-label">
              <Hash size={15} />
              <span>Record ID</span>
            </div>
            <div className="detail-value-wrap">
              <code className="detail-code font-mono">{encodeSecureId(location.id)}</code>
              <button
                type="button"
                className="copy-icon-btn"
                onClick={() => copyToClipboard(encodeSecureId(location.id), 'Record ID')}
                title="Copy Record ID"
              >
                {copiedKey === 'Record ID' ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          {/* Timestamps */}
          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Created At</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{formatDate(location.created_at)}</span>
            </div>
          </div>

          <div className="detail-row">
            <div className="detail-label">
              <Calendar size={15} />
              <span>Last Updated</span>
            </div>
            <div className="detail-value-wrap">
              <span className="detail-value">{formatDate(location.updated_at)}</span>
            </div>
          </div>

          {location.deleted_at && (
            <div className="detail-row">
              <div className="detail-label text-danger">
                <Trash2 size={15} />
                <span>Deleted At</span>
              </div>
              <div className="detail-value-wrap">
                <span className="detail-value text-danger">{formatDate(location.deleted_at)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons Footer */}
        <div className="dialog-actions-footer">
          <button
            type="button"
            className="action-pill-btn danger"
            onClick={() => {
              onClose();
              onDelete(location);
            }}
          >
            <Trash2 size={15} />
            <span>Delete Location</span>
          </button>

          <div className="flex-right-actions">
            <button type="button" className="upzet-btn-secondary" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={() => {
                onClose();
                onEdit(location);
              }}
            >
              <Pencil size={15} />
              <span>Edit Location</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
