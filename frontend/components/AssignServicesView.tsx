'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Search,
  CheckCircle2,
  PackageCheck,
  Tag,
  Clock,
  Layers,
  Sparkles,
  RefreshCw,
  AlertCircle,
  X,
  User as UserIcon,
  Mail,
  Phone,
  ShieldCheck,
  Check,
  Calendar,
  CalendarDays,
} from 'lucide-react';
import { api, ApiError, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import { encodeSecureId } from '@/lib/secureId';
import { initials } from '@/lib/format';
import type { User, AvailableService, UserServicesResponse, AssignedUserService } from '@/lib/types';

interface AssignServicesViewProps {
  user: User;
  onBack: () => void;
  onAssigned?: () => void;
}

interface ServiceAssignmentConfig {
  service_id: number;
  service_pricing_id: number | null;
  start_date: string;
  end_date: string;
}

const ServiceAssignmentOverlapMessage = 'This service is already assigned to the client. Please remove the existing service selection and select the required services again.';

function calculateEndDate(startDateStr: string, durationStr: string): string {
  if (!startDateStr) return '';
  const d = new Date(startDateStr);
  if (isNaN(d.getTime())) return '';
  const dur = (durationStr || '').toLowerCase();

  if (dur.includes('1 year') || dur.includes('12 month') || dur.includes('annual') || dur.includes('1 yr')) {
    d.setFullYear(d.getFullYear() + 1);
  } else if (dur.includes('6 month') || dur.includes('half')) {
    d.setMonth(d.getMonth() + 6);
  } else if (dur.includes('3 month') || dur.includes('quarter')) {
    d.setMonth(d.getMonth() + 3);
  } else if (dur.includes('2 month')) {
    d.setMonth(d.getMonth() + 2);
  } else if (dur.includes('month')) {
    d.setMonth(d.getMonth() + 1);
  } else if (dur.includes('week')) {
    d.setDate(d.getDate() + 7);
  } else if (dur.includes('day')) {
    d.setDate(d.getDate() + 1);
  } else {
    // Default 1 month
    d.setMonth(d.getMonth() + 1);
  }
  return d.toISOString().split('T')[0];
}

export default function AssignServicesView({ user, onBack, onAssigned }: AssignServicesViewProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentUser, setCurrentUser] = useState<User>(user);
  const [availableServices, setAvailableServices] = useState<AvailableService[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [serviceConfigs, setServiceConfigs] = useState<Record<number, ServiceAssignmentConfig>>({});
  const [initialAssignedIds, setInitialAssignedIds] = useState<number[]>([]);
  const [initialAssignments, setInitialAssignments] = useState<Record<number, AssignedUserService>>({});

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const userIdentifier = user.secure_id || encodeSecureId(user.id) || String(user.id);
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Fetch services tagged in the service pricing module and current assignments
  async function loadData() {
    setLoading(true);
    try {
      const res = await api<{ success: boolean; data: UserServicesResponse }>(
        `/users/${userIdentifier}/services`
      );

      if (res?.data) {
        if (res.data.user) {
          setCurrentUser(res.data.user);
        }
        const avail = res.data.available_services || [];
        setAvailableServices(avail);

        const configs: Record<number, ServiceAssignmentConfig> = {};
        const originals: Record<number, AssignedUserService> = {};
        const assignedIds: number[] = [];

        if (res.data.assigned_services && res.data.assigned_services.length > 0) {
          res.data.assigned_services.forEach(as => {
            assignedIds.push(as.service_id);
            originals[as.service_id] = as;
            configs[as.service_id] = {
              service_id: as.service_id,
              service_pricing_id: as.service_pricing_id || null,
              start_date: as.start_date || todayStr,
              end_date: as.end_date || '',
            };
          });
        } else if (res.data.assigned_service_ids && res.data.assigned_service_ids.length > 0) {
          res.data.assigned_service_ids.forEach(id => {
            assignedIds.push(id);
            const s = avail.find(x => x.id === id);
            const firstP = s?.pricings?.[0];
            configs[id] = {
              service_id: id,
              service_pricing_id: firstP?.id || null,
              start_date: todayStr,
              end_date: firstP ? calculateEndDate(todayStr, firstP.duration) : '',
            };
          });
        }

        setSelectedServiceIds(assignedIds);
        setServiceConfigs(configs);
        setInitialAssignedIds(assignedIds);
        setInitialAssignments(originals);
      }
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [user.id]);

  // Unique categories for filter pills
  const categories = useMemo(() => {
    const set = new Set<string>();
    availableServices.forEach(s => {
      if (s.category_name) set.add(s.category_name);
    });
    return Array.from(set);
  }, [availableServices]);

  // Filtered services
  const filteredServices = useMemo(() => {
    return availableServices.filter(service => {
      const matchesCategory =
        selectedCategory === 'all' || service.category_name === selectedCategory;

      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const inName = service.name.toLowerCase().includes(q);
      const inCategory = service.category_name?.toLowerCase().includes(q);
      const inDescription = service.short_description?.toLowerCase().includes(q);
      const inPricing = service.pricings?.some(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.duration.toLowerCase().includes(q) ||
          (p.price_display && p.price_display.toLowerCase().includes(q))
      );

      return inName || inCategory || inDescription || inPricing;
    });
  }, [availableServices, selectedCategory, searchQuery]);

  // Toggle service selection
  function toggleService(service: AvailableService) {
    const serviceId = service.id;
    setSelectedServiceIds(prev => {
      if (prev.includes(serviceId)) {
        return prev.filter(id => id !== serviceId);
      } else {
        if (service.has_open_ended_assignment) {
          void toast(ServiceAssignmentOverlapMessage, 'error');
          return prev;
        }
        setServiceConfigs(prevCfgs => {
          const firstP = service.pricings?.[0];
          const startDate = service.next_available_start_date || todayStr;
          return {
            ...prevCfgs,
            [serviceId]: {
              service_id: serviceId,
              service_pricing_id: firstP?.id || null,
              start_date: startDate,
              end_date: firstP ? calculateEndDate(startDate, firstP.duration) : '',
            },
          };
        });
        return [...prev, serviceId];
      }
    });
  }

  // Update specific service plan / date configuration
  function updateConfig(serviceId: number, updates: Partial<ServiceAssignmentConfig>) {
    setServiceConfigs(prev => ({
      ...prev,
      [serviceId]: {
        ...(prev[serviceId] || {
          service_id: serviceId,
          service_pricing_id: null,
          start_date: todayStr,
          end_date: '',
        }),
        ...updates,
      },
    }));
  }

  // Quick preset button for End Date
  function applyEndDatePreset(serviceId: number, monthsToAdd: number) {
    const current = serviceConfigs[serviceId];
    const baseDate = current?.start_date ? new Date(current.start_date) : new Date();
    if (isNaN(baseDate.getTime())) return;
    baseDate.setMonth(baseDate.getMonth() + monthsToAdd);
    updateConfig(serviceId, { end_date: baseDate.toISOString().split('T')[0] });
  }

  // Select all filtered services
  function selectAllFiltered() {
    const idsToAdd = filteredServices
      .filter(s => !s.has_open_ended_assignment || selectedServiceIds.includes(s.id))
      .map(s => s.id);
    if (idsToAdd.length < filteredServices.length) {
      void toast(ServiceAssignmentOverlapMessage, 'error');
    }
    setSelectedServiceIds(prev => {
      const merged = Array.from(new Set([...prev, ...idsToAdd]));
      setServiceConfigs(prevCfgs => {
        const next = { ...prevCfgs };
        filteredServices.forEach(s => {
          if (!next[s.id] || !selectedServiceIds.includes(s.id)) {
            const firstP = s.pricings?.[0];
            const startDate = s.next_available_start_date || todayStr;
            next[s.id] = {
              service_id: s.id,
              service_pricing_id: firstP?.id || null,
              start_date: startDate,
              end_date: firstP ? calculateEndDate(startDate, firstP.duration) : '',
            };
          }
        });
        return next;
      });
      return merged;
    });
  }

  // Deselect all filtered services
  function deselectAllFiltered() {
    const idsToRemove = new Set(filteredServices.map(s => s.id));
    setSelectedServiceIds(prev => prev.filter(id => !idsToRemove.has(id)));
  }

  // Handle Save / Assign
  async function handleAssign() {
    for (const id of selectedServiceIds) {
      const service = availableServices.find(item => item.id === id);
      if (service?.has_open_ended_assignment && !initialAssignedIds.includes(id)) {
        void toast(ServiceAssignmentOverlapMessage, 'error');
        return;
      }
    }

    setSaving(true);
    try {
      const servicesPayload = selectedServiceIds.map(id => {
        const cfg = serviceConfigs[id];
        const s = availableServices.find(x => x.id === id);
        const p = s?.pricings?.find(x => x.id === cfg?.service_pricing_id) || s?.pricings?.[0];
        const startDate = cfg?.start_date || todayStr;
        const endDate = cfg?.end_date || (p ? calculateEndDate(startDate, p.duration) : null);
        return {
          service_id: id,
          service_pricing_id: cfg?.service_pricing_id || p?.id || null,
          start_date: startDate,
          end_date: endDate,
        };
      });

      const res = await api<{ success: boolean; message: string; data?: any }>(
        `/users/${userIdentifier}/services`,
        {
          method: 'POST',
          body: JSON.stringify({
            service_ids: selectedServiceIds,
            services: servicesPayload,
          }),
        }
      );

      const successMsg =
        res?.message || `Services assigned successfully to ${currentUser.name}.`;
      void toast(successMsg);

      setInitialAssignedIds([...selectedServiceIds]);

      if (onAssigned) {
        onAssigned();
      }
    } catch (err) {
      void toast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="upzet-user-form-page" style={{ maxWidth: '1180px', margin: '0 auto' }}>
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <div>
          <h1 className="user-form-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PackageCheck size={26} style={{ color: '#10b981' }} />
            <span>Assign Services</span>
          </h1>
          <p className="text-muted" style={{ fontSize: '13px', marginTop: '3px', margin: 0 }}>
            Configure pricing plans, start dates, and end dates for client <strong>{currentUser.name}</strong>
          </p>
        </div>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={saving}
            title="Back to Users"
            aria-label="Back to Users"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Users
            </button>
            <span className="crumb-sep">/</span>
            <strong>Assign Services</strong>
          </div>
        </div>
      </div>

      {/* Client Profile Card */}
      <div
        className="upzet-card"
        style={{
          padding: '18px 24px',
          borderRadius: '12px',
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border-color, #e2e8f0)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #10b981, #059669)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              fontWeight: 700,
              boxShadow: '0 3px 8px rgba(16, 185, 129, 0.3)',
            }}
          >
            {initials(currentUser.name)}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--text-main, #1e293b)' }}>
                {currentUser.name}
              </h3>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  textTransform: 'uppercase',
                  padding: '2px 8px',
                  borderRadius: '10px',
                  background:
                    currentUser.status === 'active'
                      ? 'rgba(16, 185, 129, 0.12)'
                      : 'rgba(239, 68, 68, 0.12)',
                  color: currentUser.status === 'active' ? '#10b981' : '#ef4444',
                }}
              >
                {currentUser.status || 'Active'}
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                marginTop: '4px',
                fontSize: '12px',
                color: 'var(--text-muted, #64748b)',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Mail size={13} /> {currentUser.email}
              </span>
              {currentUser.phone && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <Phone size={13} /> {currentUser.phone}
                </span>
              )}
              {currentUser.sos && (
                <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <ShieldCheck size={13} style={{ color: '#0284c7' }} /> SOS: {currentUser.sos}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Counter Badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              background: selectedServiceIds.length > 0 ? 'rgba(16, 185, 129, 0.1)' : 'var(--bg-app, #f8fafc)',
              border: `1px solid ${selectedServiceIds.length > 0 ? 'rgba(16, 185, 129, 0.3)' : 'var(--border-color, #e2e8f0)'}`,
              color: selectedServiceIds.length > 0 ? '#10b981' : 'var(--text-muted, #64748b)',
              fontSize: '13px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <CheckCircle2 size={16} />
            <span>
              {selectedServiceIds.length}{' '}
              {selectedServiceIds.length === 1 ? 'Service Selected' : 'Services Selected'}
            </span>
          </div>

          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={loadData}
            disabled={loading || saving}
            title="Reload services"
            style={{ padding: '6px 10px', fontSize: '12px' }}
          >
            <RefreshCw size={13} className={loading ? 'rotating' : ''} />
          </button>
        </div>
      </div>

      {/* Filter & Search Controls */}
      <div
        className="upzet-card"
        style={{
          padding: '16px 20px',
          borderRadius: '12px',
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border-color, #e2e8f0)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          {/* Search Input */}
          <div
            style={{
              position: 'relative',
              flex: '1 1 280px',
              maxWidth: '420px',
            }}
          >
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              placeholder="Search services or pricing plans..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                borderRadius: '8px',
                border: '1px solid var(--border-color, #cbd5e1)',
                background: 'var(--bg-app, #f8fafc)',
                fontSize: '13px',
                color: 'var(--text-main, #1e293b)',
                outline: 'none',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Quick Select Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={selectAllFiltered}
              disabled={filteredServices.length === 0}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              Select All
            </button>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={deselectAllFiltered}
              disabled={selectedServiceIds.length === 0}
              style={{ fontSize: '12px', padding: '6px 12px' }}
            >
              Deselect All
            </button>
          </div>
        </div>

        {/* Category Pills Bar */}
        {categories.length > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '14px',
              overflowX: 'auto',
              paddingBottom: '2px',
            }}
          >
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              style={{
                fontSize: '12px',
                fontWeight: 600,
                padding: '5px 12px',
                borderRadius: '20px',
                border: '1px solid',
                borderColor: selectedCategory === 'all' ? '#10b981' : 'var(--border-color, #e2e8f0)',
                background: selectedCategory === 'all' ? '#10b981' : 'transparent',
                color: selectedCategory === 'all' ? '#ffffff' : 'var(--text-muted, #64748b)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap',
              }}
            >
              All Categories ({availableServices.length})
            </button>
            {categories.map(cat => {
              const count = availableServices.filter(s => s.category_name === cat).length;
              const isSelected = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    fontSize: '12px',
                    fontWeight: 600,
                    padding: '5px 12px',
                    borderRadius: '20px',
                    border: '1px solid',
                    borderColor: isSelected ? '#10b981' : 'var(--border-color, #e2e8f0)',
                    background: isSelected ? '#10b981' : 'transparent',
                    color: isSelected ? '#ffffff' : 'var(--text-muted, #64748b)',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Services Grid (Bubble Format with Plan, Start Date, End Date) */}
      {loading ? (
        <div
          className="upzet-card"
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            borderRadius: '12px',
            color: 'var(--text-muted, #64748b)',
          }}
        >
          <div
            className="upzet-spinner"
            style={{
              width: '32px',
              height: '32px',
              border: '3px solid rgba(16, 185, 129, 0.2)',
              borderTopColor: '#10b981',
              borderRadius: '50%',
              margin: '0 auto 12px',
              animation: 'spin 0.8s linear infinite',
            }}
          />
          <p style={{ margin: 0, fontSize: '14px', fontWeight: 500 }}>
            Loading available pricing services…
          </p>
        </div>
      ) : filteredServices.length === 0 ? (
        <div
          className="upzet-card"
          style={{
            padding: '48px 24px',
            textAlign: 'center',
            borderRadius: '12px',
            color: 'var(--text-muted, #64748b)',
          }}
        >
          <AlertCircle size={36} style={{ color: '#94a3b8', margin: '0 auto 12px' }} />
          <h4 style={{ margin: '0 0 6px', fontSize: '16px', color: 'var(--text-main, #1e293b)' }}>
            No Services Found
          </h4>
          <p style={{ margin: 0, fontSize: '13px' }}>
            {searchQuery
              ? `No services match "${searchQuery}". Try clearing search filters.`
              : 'No pricing services are available or configured in the Service Pricing module.'}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
            gap: '16px',
          }}
        >
          {filteredServices.map(service => {
            const isSelected = selectedServiceIds.includes(service.id);
            const cfg = serviceConfigs[service.id] || {
              service_id: service.id,
              service_pricing_id: service.pricings?.[0]?.id || null,
              start_date: todayStr,
              end_date: service.pricings?.[0] ? calculateEndDate(todayStr, service.pricings[0].duration) : '',
            };

            const selectedPlan = service.pricings?.find(p => p.id === cfg.service_pricing_id) || service.pricings?.[0];

            // Validity calculation
            const isPlanActive = !cfg.end_date || cfg.end_date >= todayStr;

            return (
              <div
                key={service.id}
                style={{
                  position: 'relative',
                  borderRadius: '14px',
                  background: isSelected ? 'rgba(16, 185, 129, 0.03)' : 'var(--bg-card, #ffffff)',
                  border: isSelected
                    ? '1px solid #10b981'
                    : '1px solid var(--border-color, #e2e8f0)',
                  boxShadow: isSelected
                    ? '0 0 0 1px #10b981, 0 6px 20px rgba(16, 185, 129, 0.15)'
                    : '0 1px 3px rgba(0, 0, 0, 0.04)',
                  padding: '18px 20px',
                  transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                {/* Bubble Top Row: Checkbox, Category, Selected Badge */}
                <div
                  onClick={() => toggleService(service)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {/* Custom Styled Checkbox Bubble */}
                    <div
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '6px',
                        border: isSelected ? '2px solid #10b981' : '2px solid #cbd5e1',
                        background: isSelected ? '#10b981' : '#ffffff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        transition: 'all 0.15s ease',
                        flexShrink: 0,
                      }}
                    >
                      {isSelected && <Check size={14} strokeWidth={3} />}
                    </div>

                    {/* Category Badge */}
                    {service.category_name && (
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          padding: '2px 8px',
                          borderRadius: '12px',
                          background: 'rgba(2, 132, 199, 0.08)',
                          color: '#0284c7',
                          border: '1px solid rgba(2, 132, 199, 0.2)',
                        }}
                      >
                        {service.category_name}
                      </span>
                    )}
                  </div>

                  {/* Selected Indicator Pill */}
                  {isSelected && (
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: '#10b981',
                        background: 'rgba(16, 185, 129, 0.12)',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                    >
                      <Check size={11} strokeWidth={3} />
                      <span>Assigned</span>
                    </span>
                  )}
                </div>

                {/* Service Name & Short Description */}
                <div onClick={() => toggleService(service)} style={{ cursor: 'pointer' }}>
                  <h4
                    style={{
                      margin: '0 0 4px',
                      fontSize: '15px',
                      fontWeight: 700,
                      color: isSelected ? '#065f46' : 'var(--text-main, #1e293b)',
                      lineHeight: 1.3,
                    }}
                  >
                    {service.name}
                  </h4>
                  {service.short_description && (
                    <p
                      style={{
                        margin: 0,
                        fontSize: '12px',
                        color: 'var(--text-muted, #64748b)',
                        lineHeight: 1.4,
                      }}
                    >
                      {service.short_description}
                    </p>
                  )}
                </div>

                {/* WHEN SELECTED: Dedicated Plan, Start Date, End Date Configuration Panel */}
                {isSelected ? (
                  <div
                    style={{
                      marginTop: '6px',
                      padding: '14px',
                      borderRadius: '10px',
                      background: 'var(--bg-app, #f8fafc)',
                      border: '1px solid rgba(16, 185, 129, 0.25)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                    onClick={e => e.stopPropagation()}
                  >
                    {/* Plan / Pricing Selector */}
                    <div>
                      <div
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: '#065f46',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '5px',
                          marginBottom: '8px',
                        }}
                      >
                        <Tag size={12} style={{ color: '#10b981' }} />
                        <span>Select Plan / Package *</span>
                      </div>

                      {service.pricings && service.pricings.length > 0 ? (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {service.pricings.map(plan => {
                            const isPlanChosen = cfg.service_pricing_id === plan.id;
                            return (
                              <button
                                key={plan.id}
                                type="button"
                                onClick={() => {
                                  const original = initialAssignments[service.id];
                                  const isChangingExisting = Boolean(original && plan.id !== cfg.service_pricing_id);
                                  if (isChangingExisting && service.has_open_ended_assignment) {
                                    void toast(ServiceAssignmentOverlapMessage, 'error');
                                    return;
                                  }
                                  const startDate = isChangingExisting
                                    ? (service.next_available_start_date || todayStr)
                                    : (cfg.start_date || todayStr);
                                  const autoEndDate = calculateEndDate(startDate, plan.duration);
                                  updateConfig(service.id, {
                                    service_pricing_id: plan.id,
                                    start_date: startDate,
                                    end_date: autoEndDate,
                                  });
                                }}
                                style={{
                                  padding: '6px 10px',
                                  borderRadius: '8px',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  border: isPlanChosen ? '1px solid #10b981' : '1px solid var(--border-color, #cbd5e1)',
                                  boxShadow: isPlanChosen ? '0 0 0 1px #10b981' : 'none',
                                  background: isPlanChosen ? '#10b981' : '#ffffff',
                                  color: isPlanChosen ? '#ffffff' : 'var(--text-main, #334155)',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                <span>{plan.duration || plan.name}</span>
                                <span
                                  style={{
                                    fontWeight: 600,
                                    opacity: isPlanChosen ? 0.95 : 0.75,
                                  }}
                                >
                                  {plan.price_display || `₹${plan.price}`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                          Default Plan
                        </span>
                      )}
                    </div>

                    {/* Start Date & End Date Row */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '10px',
                        marginTop: '2px',
                      }}
                    >
                      {/* Start Date */}
                      <div>
                        <label
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            color: 'var(--text-muted, #64748b)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            marginBottom: '4px',
                          }}
                        >
                          <Calendar size={11} style={{ color: '#10b981' }} />
                          <span>Start Date</span>
                        </label>
                        <input
                          type="date"
                          value={cfg.start_date || todayStr}
                          min={service.next_available_start_date || undefined}
                          onChange={e => {
                            const newStart = e.target.value;
                            const currentPlan = service.pricings?.find(p => p.id === cfg.service_pricing_id);
                            const updatedEnd = currentPlan
                              ? calculateEndDate(newStart, currentPlan.duration)
                              : cfg.end_date;
                            updateConfig(service.id, {
                              start_date: newStart,
                              end_date: updatedEnd,
                            });
                          }}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            background: '#ffffff',
                            fontSize: '12px',
                            color: 'var(--text-main, #1e293b)',
                            outline: 'none',
                          }}
                        />
                      </div>

                      {/* End Date */}
                      <div>
                        <label
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            color: 'var(--text-muted, #64748b)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            marginBottom: '4px',
                          }}
                        >
                          <CalendarDays size={11} style={{ color: '#0284c7' }} />
                          <span>End Date</span>
                        </label>
                        <input
                          type="date"
                          value={cfg.end_date || ''}
                          min={cfg.start_date || todayStr}
                          onChange={e => updateConfig(service.id, { end_date: e.target.value })}
                          style={{
                            width: '100%',
                            padding: '6px 8px',
                            borderRadius: '6px',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            background: '#ffffff',
                            fontSize: '12px',
                            color: 'var(--text-main, #1e293b)',
                            outline: 'none',
                          }}
                        />
                      </div>
                    </div>

                    {/* Quick Validity Presets & Status */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '6px',
                        paddingTop: '6px',
                        borderTop: '1px dashed var(--border-color, #e2e8f0)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <span style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600 }}>Quick:</span>
                        {[
                          { label: '+1M', months: 1 },
                          { label: '+3M', months: 3 },
                          { label: '+6M', months: 6 },
                          { label: '+1Y', months: 12 },
                        ].map(preset => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => applyEndDatePreset(service.id, preset.months)}
                            style={{
                              fontSize: '10px',
                              padding: '2px 6px',
                              borderRadius: '4px',
                              border: '1px solid var(--border-color, #cbd5e1)',
                              background: '#ffffff',
                              color: 'var(--text-muted, #64748b)',
                              cursor: 'pointer',
                            }}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      {/* Status indicator */}
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: isPlanActive ? '#10b981' : '#ef4444',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                        }}
                      >
                        {isPlanActive ? '● Plan Active' : '● Expired'}
                      </span>
                    </div>
                  </div>
                ) : (
                  /* WHEN NOT SELECTED: Preview of Available Plans */
                  service.pricings && service.pricings.length > 0 && (
                    <div
                      onClick={() => toggleService(service)}
                      style={{
                        marginTop: '4px',
                        paddingTop: '10px',
                        borderTop: '1px dashed var(--border-color, #e2e8f0)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: '#64748b',
                          textTransform: 'uppercase',
                          letterSpacing: '0.5px',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                        }}
                      >
                        <Tag size={11} style={{ color: '#10b981' }} />
                        <span>Available Pricing Plans ({service.pricings.length})</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        {service.pricings.map(plan => (
                          <div
                            key={plan.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '6px 10px',
                              borderRadius: '8px',
                              background: 'var(--bg-app, #f8fafc)',
                              border: '1px solid var(--border-color, #e2e8f0)',
                              fontSize: '12px',
                            }}
                          >
                            <span
                              style={{
                                fontWeight: 500,
                                color: 'var(--text-main, #334155)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              <Clock size={12} style={{ color: '#0284c7' }} />
                              <span>{plan.duration}</span>
                            </span>

                            <span
                              style={{
                                fontWeight: 700,
                                color: '#10b981',
                                fontSize: '12px',
                              }}
                            >
                              {plan.price_display || `₹${plan.price}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Sticky Action Bar */}
      <div
        className="user-form-actions-bar"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: '12px',
          padding: '16px 20px',
          borderRadius: '12px',
          background: 'var(--bg-card, #ffffff)',
          border: '1px solid var(--border-color, #e2e8f0)',
          boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={onBack}
            disabled={saving}
          >
            Cancel
          </button>
          <span style={{ fontSize: '13px', color: 'var(--text-muted, #64748b)' }}>
            {selectedServiceIds.length} of {availableServices.length} services selected
          </span>
        </div>

        {/* GREEN ASSIGN BUTTON */}
        <button
          type="button"
          onClick={handleAssign}
          disabled={saving || loading}
          style={{
            background: saving ? '#059669' : '#10b981',
            borderColor: '#10b981',
            color: '#ffffff',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 28px',
            borderRadius: '8px',
            fontSize: '14px',
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.35)',
            transition: 'all 0.15s ease',
            border: 'none',
          }}
          title={`Assign selected services to ${currentUser.name}`}
        >
          {saving ? (
            <>
              <span
                style={{
                  width: '14px',
                  height: '14px',
                  border: '2px solid rgba(255,255,255,0.4)',
                  borderTopColor: '#ffffff',
                  borderRadius: '50%',
                  display: 'inline-block',
                  animation: 'spin 0.8s linear infinite',
                }}
              />
              <span>Assigning…</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={16} />
              <span>Assign</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
