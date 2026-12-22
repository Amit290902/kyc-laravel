'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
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
  Calendar,
  Check,
  ChevronDown,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import { initials } from '@/lib/format';
import type { User, AvailableService } from '@/lib/types';

interface AssignServicesFormProps {
  initialUser?: User | null;
  onBack: () => void;
  onAssigned?: () => void;
}

export default function AssignServicesForm({
  initialUser = null,
  onBack,
  onAssigned,
}: AssignServicesFormProps) {
  const [saving, setSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(true);

  // Clients & Select2 Dropdown Search
  const [clients, setClients] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(initialUser);
  const [clientSearch, setClientSearch] = useState('');
  const [clientDropdownOpen, setClientDropdownOpen] = useState(false);
  const [searchingClients, setSearchingClients] = useState(false);
  const clientDropdownRef = useRef<HTMLDivElement>(null);

  // Services & Categories
  const [availableServices, setAvailableServices] = useState<AvailableService[]>([]);
  const [selectedServiceIds, setSelectedServiceIds] = useState<number[]>([]);
  const [serviceSearch, setServiceSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [customizePrice, setCustomizePrice] = useState(false);
  const [customPrices, setCustomPrices] = useState<Record<number, { price: string; gst_applicable: boolean }>>({});

  // Dates & Status (single start_date & end_date for all selected services)
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [startDate, setStartDate] = useState<string>(todayStr);
  const [endDate, setEndDate] = useState<string>(() => {
    // Default to 3 months from now
    const d = new Date();
    d.setMonth(d.getMonth() + 3);
    return d.toISOString().split('T')[0];
  });
  const minimumStartDate = useMemo(() => {
    const minimums = selectedServiceIds
      .map(id => availableServices.find(service => service.id === id)?.next_available_start_date)
      .filter((value): value is string => Boolean(value));
    return minimums.length ? minimums.sort()[minimums.length - 1] || todayStr : todayStr;
  }, [selectedServiceIds, availableServices, todayStr]);
  const selectedHasOpenEndedAssignment = selectedServiceIds.some(
    id => availableServices.find(service => service.id === id)?.has_open_ended_assignment
  );
  const [status, setStatus] = useState<'active' | 'pending' | 'inactive'>('active');
  const [notes, setNotes] = useState('');

  // Close client dropdown when clicking outside or pressing Escape
  useEffect(() => {
    function handleClickOutside(e: MouseEvent | TouchEvent) {
      if (clientDropdownRef.current && !clientDropdownRef.current.contains(e.target as Node)) {
        setClientDropdownOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setClientDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Instant in-memory client filtering for lightning-fast dropdown search
  const displayedClients = useMemo(() => {
    const q = clientSearch.toLowerCase().trim();
    if (!q) return clients;
    return clients.filter(c => {
      const name = c.name ? c.name.toLowerCase() : '';
      const email = c.email ? c.email.toLowerCase() : '';
      const phone = c.phone || '';
      return name.includes(q) || email.includes(q) || phone.includes(q);
    });
  }, [clients, clientSearch]);

  // Fetch initial clients and available pricing services
  useEffect(() => {
    async function init() {
      setLoadingData(true);
      try {
        const [clientsRes, servicesRes] = await Promise.all([
          api<{ success: boolean; data: User[] }>('/user-services/clients'),
          api<{ success: boolean; data: AvailableService[] }>('/user-services/available-services'),
        ]);

        if (clientsRes?.data) {
          setClients(clientsRes.data);
          if (!selectedUser && clientsRes.data.length > 0 && initialUser) {
            setSelectedUser(initialUser);
          }
        }

        if (servicesRes?.data) {
          setAvailableServices(servicesRes.data);
        }
      } catch (err) {
        void toast(errorMessage(err), 'error');
      } finally {
        setLoadingData(false);
      }
    }

    void init();
  }, [initialUser]);

  useEffect(() => {
    if (!selectedUser) return;
    setSelectedServiceIds([]);
    setCustomPrices({});
    let cancelled = false;
    void api<{ success: boolean; data: AvailableService[] }>(
      `/user-services/available-services?user_id=${selectedUser.id}`
    ).then(res => {
      if (!cancelled && res?.data) setAvailableServices(res.data);
    }).catch(err => {
      if (!cancelled) void toast(errorMessage(err), 'error');
    });
    return () => { cancelled = true; };
  }, [selectedUser?.id]);

  useEffect(() => {
    if (!selectedServiceIds.length || startDate >= minimumStartDate) return;
    const start = new Date(`${startDate}T00:00:00`);
    const minimum = new Date(`${minimumStartDate}T00:00:00`);
    const shiftDays = Math.ceil((minimum.getTime() - start.getTime()) / 86400000);
    setStartDate(minimumStartDate);
    if (endDate) {
      const shiftedEnd = new Date(`${endDate}T00:00:00`);
      shiftedEnd.setDate(shiftedEnd.getDate() + shiftDays);
      setEndDate(shiftedEnd.toISOString().split('T')[0]);
    }
  }, [selectedServiceIds, minimumStartDate]);

  // Background search for queries with 2+ characters to seamlessly find any clients beyond initial load
  useEffect(() => {
    const query = clientSearch.trim();
    if (query.length < 2) {
      setSearchingClients(false);
      return;
    }

    setSearchingClients(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api<{ success: boolean; data: User[] }>(
          `/user-services/clients?search=${encodeURIComponent(query)}`
        );
        if (res?.data && res.data.length > 0) {
          setClients(prev => {
            const map = new Map<number, User>();
            res.data.forEach(c => map.set(c.id, c));
            prev.forEach(c => {
              if (!map.has(c.id)) map.set(c.id, c);
            });
            return Array.from(map.values());
          });
        }
      } catch {} finally {
        setSearchingClients(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      setSearchingClients(false);
    };
  }, [clientSearch]);

  // Quick preset end date helpers
  function setDurationMonths(months: number) {
    const base = startDate ? new Date(startDate) : new Date();
    base.setMonth(base.getMonth() + months);
    setEndDate(base.toISOString().split('T')[0]);
  }

  // Categories list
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

      if (!serviceSearch.trim()) return true;

      const q = serviceSearch.toLowerCase();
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
  }, [availableServices, selectedCategory, serviceSearch]);

  // Pre-fill service-wise price & GST defaults whenever selected services change
  useEffect(() => {
    setCustomPrices(prev => {
      const next: Record<number, { price: string; gst_applicable: boolean }> = {};
      selectedServiceIds.forEach(id => {
        if (prev[id]) {
          next[id] = prev[id];
        } else {
          const svc = availableServices.find(s => s.id === id);
          const primary = svc?.pricings?.[0];
          const rawPrice = Number(primary?.price ?? svc?.price ?? 0);
          const defaultGst = primary?.gst_applicable !== undefined ? Boolean(primary.gst_applicable) : true;
          next[id] = {
            price: Number.isFinite(rawPrice) ? String(rawPrice) : '0',
            gst_applicable: defaultGst,
          };
        }
      });
      return next;
    });
  }, [selectedServiceIds, availableServices]);

  // Toggle service selection
  function toggleService(serviceId: number) {
    setSelectedServiceIds(prev =>
      prev.includes(serviceId) ? prev.filter(id => id !== serviceId) : [...prev, serviceId]
    );
  }

  // Select all filtered services
  function selectAllFiltered() {
    const idsToAdd = filteredServices.map(s => s.id);
    setSelectedServiceIds(prev => Array.from(new Set([...prev, ...idsToAdd])));
  }

  // Deselect all filtered services
  function deselectAllFiltered() {
    const idsToRemove = new Set(filteredServices.map(s => s.id));
    setSelectedServiceIds(prev => prev.filter(id => !idsToRemove.has(id)));
  }

  // Form Submission
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!selectedUser) {
      void toast('Please select a client account from the dropdown.', 'error');
      return;
    }

    if (selectedServiceIds.length === 0) {
      void toast('Please select at least one service to assign.', 'error');
      return;
    }

    if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
      void toast('End date cannot be earlier than start date.', 'error');
      return;
    }

    if (selectedHasOpenEndedAssignment || startDate < minimumStartDate) {
      void toast('This service is already assigned to the client. Please remove the existing service selection and select the required services again.', 'error');
      return;
    }

    setSaving(true);
    try {
      const customPricesPayload: Record<number, { price: number; gst_applicable: boolean }> = {};
      if (customizePrice) {
        for (const sId of selectedServiceIds) {
          const entry = customPrices[sId];
          const numPrice = Number(entry?.price ?? 0);
          if (!Number.isFinite(numPrice) || numPrice < 0) {
            void toast('Please enter a valid non-negative custom price for all selected services.', 'error');
            setSaving(false);
            return;
          }
          customPricesPayload[sId] = {
            price: Math.round(numPrice * 100) / 100,
            gst_applicable: entry?.gst_applicable ?? true,
          };
        }
      }

      const payload: Record<string, any> = {
        user_id: selectedUser.id,
        service_ids: selectedServiceIds,
        start_date: startDate || null,
        end_date: endDate || null,
        status: status,
        notes: notes.trim() || null,
      };
      if (customizePrice) {
        payload.custom_prices = customPricesPayload;
      }

      const res = await api<{ success: boolean; message: string; data?: any }>(
        '/user-services',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      );

      const msg = res?.message || `${selectedServiceIds.length} services successfully assigned to ${selectedUser.name}.`;
      void toast(msg);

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
    <div className="upzet-user-form-page" style={{ maxWidth: '1180px', margin: '0 auto', width: '100%' }}>
      {/* Top Header & Breadcrumb */}
      <div className="user-form-header-row">
        <div>
          <h1 className="user-form-title" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PackageCheck size={26} style={{ color: '#10b981' }} />
            <span>Assign Services</span>
          </h1>
          <p className="text-muted" style={{ fontSize: '13px', marginTop: '2px', margin: 0 }}>
            Select a client, set validity dates, and assign pricing services in bubble format.
          </p>
        </div>

        <div className="user-form-header-right">
          <button
            type="button"
            className="form-back-btn"
            onClick={onBack}
            disabled={saving}
            title="Back to Assigned Services"
            aria-label="Back to Assigned Services"
          >
            <ArrowLeft size={16} />
          </button>
          <div className="user-form-breadcrumb">
            <span>Dashboard</span>
            <span className="crumb-sep">/</span>
            <button type="button" className="crumb-link" onClick={onBack}>
              Assign Services
            </button>
            <span className="crumb-sep">/</span>
            <strong>New Assignment</strong>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* CARD 1: CLIENT ACCOUNT & SERVICE VALIDITY (4 INPUT FIELDS IN COL-6 COL-6) */}
        <div className="upzet-card" style={{ padding: '22px', borderRadius: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '8px',
                background: 'rgba(2, 132, 199, 0.1)',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <UserIcon size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
                1. Select Client Account &amp; Service Validity <span className="text-danger">*</span>
              </h3>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#64748b' }}>
                Select client account, set validity dates, and specify initial access status.
              </p>
            </div>
          </div>

          {/* 4 Input Fields Grid: 2 Columns on Desktop (Row 1: Client & Status, Row 2: Start & End Date) */}
          <div className="form-fields-grid" style={{ gap: '20px' }}>
            {/* ROW 1 - COL 6 LEFT: 1. SELECT CLIENT ACCOUNT */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                Select Client Account <span className="text-danger">*</span>
              </label>

              {/* Select2-Style Searchable Combobox */}
              <div ref={clientDropdownRef} style={{ position: 'relative', width: '100%' }}>
                {!selectedUser ? (
                  <div style={{ position: 'relative' }}>
                    <div
                      onClick={() => setClientDropdownOpen(prev => !prev)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 14px',
                        borderRadius: '8px',
                        border: clientDropdownOpen ? '1px solid #0284c7' : '1px solid var(--border-color, #cbd5e1)',
                        background: 'var(--bg-app, #f8fafc)',
                        cursor: 'pointer',
                        boxShadow: clientDropdownOpen ? '0 0 0 3px rgba(2, 132, 199, 0.12)' : 'none',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b', fontSize: '13px' }}>
                        <Search size={15} />
                        <span>Click to search & select a client...</span>
                      </div>
                      <ChevronDown
                        size={16}
                        style={{
                          color: '#94a3b8',
                          transform: clientDropdownOpen ? 'rotate(180deg)' : 'none',
                          transition: 'transform 0.2s ease',
                        }}
                      />
                    </div>

                    {clientDropdownOpen && (
                      <div
                        style={{
                          position: 'absolute',
                          top: 'calc(100% + 4px)',
                          left: 0,
                          right: 0,
                          background: 'var(--bg-card, #ffffff)',
                          border: '1px solid var(--border-color, #cbd5e1)',
                          borderRadius: '8px',
                          boxShadow: '0 10px 28px rgba(0,0,0,0.15)',
                          zIndex: 100,
                          overflow: 'hidden',
                        }}
                      >
                        {/* Live Search Input with Instant Clear & Explicit Close (X) */}
                        <div style={{ padding: '8px', borderBottom: '1px solid var(--border-color, #e2e8f0)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div style={{ position: 'relative', flex: 1 }}>
                            <Search
                              size={14}
                              style={{
                                position: 'absolute',
                                left: '10px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                color: '#94a3b8',
                              }}
                            />
                            <input
                              type="text"
                              autoFocus
                              placeholder="Type name, email, or phone..."
                              value={clientSearch}
                              onChange={e => setClientSearch(e.target.value)}
                              style={{
                                width: '100%',
                                padding: '8px 28px 8px 30px',
                                borderRadius: '6px',
                                border: '1px solid var(--border-color, #cbd5e1)',
                                fontSize: '13px',
                                outline: 'none',
                              }}
                            />
                            {clientSearch && (
                              <button
                                type="button"
                                onClick={() => setClientSearch('')}
                                style={{
                                  position: 'absolute',
                                  right: '8px',
                                  top: '50%',
                                  transform: 'translateY(-50%)',
                                  background: 'none',
                                  border: 'none',
                                  padding: 0,
                                  cursor: 'pointer',
                                  color: '#94a3b8',
                                }}
                                title="Clear search"
                              >
                                <X size={14} />
                              </button>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setClientDropdownOpen(false);
                            }}
                            style={{
                              background: 'rgba(100, 116, 139, 0.08)',
                              border: '1px solid var(--border-color, #cbd5e1)',
                              borderRadius: '6px',
                              padding: '7px 8px',
                              cursor: 'pointer',
                              color: '#64748b',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                            title="Close dropdown"
                            aria-label="Close dropdown"
                          >
                            <X size={14} />
                          </button>
                        </div>

                        {/* Fast Results List without SOS Code */}
                        <div style={{ maxHeight: '250px', overflowY: 'auto' }}>
                          {displayedClients.length === 0 ? (
                            <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: '#64748b' }}>
                              No clients found.
                            </div>
                          ) : (
                            displayedClients.map(client => (
                              <div
                                key={client.id}
                                onClick={() => {
                                  setSelectedUser(client);
                                  setClientDropdownOpen(false);
                                  setClientSearch('');
                                }}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  padding: '10px 14px',
                                  cursor: 'pointer',
                                  borderBottom: '1px solid var(--border-color, #f1f5f9)',
                                  transition: 'background 0.1s ease',
                                }}
                                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = 'rgba(2, 132, 199, 0.05)')}
                                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  <div
                                    style={{
                                      width: '32px',
                                      height: '32px',
                                      borderRadius: '50%',
                                      background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                                      color: '#ffffff',
                                      fontWeight: 700,
                                      fontSize: '12px',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      flexShrink: 0,
                                    }}
                                  >
                                    {client.profile_image ? (
                                      <img
                                        src={client.profile_image}
                                        alt={client.name}
                                        style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                                      />
                                    ) : (
                                      initials(client.name)
                                    )}
                                  </div>
                                  <div>
                                    <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>
                                      {client.name}
                                    </div>
                                    <div style={{ fontSize: '11px', color: '#64748b' }}>
                                      {client.email} {client.phone ? `• ${client.phone}` : ''}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Selected Client Banner */
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      background: 'rgba(16, 185, 129, 0.06)',
                      border: '1px solid rgba(16, 185, 129, 0.3)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '34px',
                          height: '34px',
                          borderRadius: '50%',
                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                          color: '#ffffff',
                          fontWeight: 700,
                          fontSize: '13px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {selectedUser.profile_image ? (
                          <img
                            src={selectedUser.profile_image}
                            alt={selectedUser.name}
                            style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                          />
                        ) : (
                          initials(selectedUser.name)
                        )}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <strong style={{ fontSize: '13px', color: 'var(--text-main)' }}>{selectedUser.name}</strong>
                          <span className="badge badge-success" style={{ fontSize: '10px', textTransform: 'capitalize' }}>
                            {selectedUser.status}
                          </span>
                        </div>
                        <div style={{ fontSize: '11px', color: '#64748b', marginTop: '1px' }}>
                          {selectedUser.email} {selectedUser.phone ? ` • ${selectedUser.phone}` : ''}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="upzet-btn-secondary"
                      onClick={() => {
                        setSelectedUser(null);
                        setClientDropdownOpen(true);
                      }}
                      style={{ fontSize: '11px', padding: '4px 10px' }}
                    >
                      Change
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* ROW 1 - COL 6 RIGHT: INITIAL STATUS */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                Initial Status
              </label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as any)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid var(--border-color, #cbd5e1)',
                  background: 'var(--bg-app, #f8fafc)',
                  fontSize: '13px',
                  color: 'var(--text-main)',
                  outline: 'none',
                  cursor: 'pointer',
                }}
              >
                <option value="active">Active (Immediate access)</option>
                <option value="pending">Pending (Awaiting start)</option>
                <option value="inactive">Inactive (Paused)</option>
              </select>
            </div>

            {/* ROW 2 - COL 6 LEFT: START DATE */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                Start Date <span className="text-danger">*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  min={minimumStartDate}
                  required
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    height: '42px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    background: 'var(--bg-app, #f8fafc)',
                    fontSize: '13px',
                    color: 'var(--text-main)',
                    outline: 'none',
                  }}
                />
              </div>
            </div>

            {/* ROW 2 - COL 6 RIGHT: END DATE (EXPIRY) */}
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, marginBottom: '6px', color: 'var(--text-main)' }}>
                End Date (Expiry)
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="date"
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  min={startDate || undefined}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    height: '42px',
                    borderRadius: '8px',
                    border: '1px solid var(--border-color, #cbd5e1)',
                    background: 'var(--bg-app, #f8fafc)',
                    fontSize: '13px',
                    color: 'var(--text-main)',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Quick Duration Preset Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>Quick:</span>
                {[
                  { label: '1M', months: 1 },
                  { label: '3M', months: 3 },
                  { label: '6M', months: 6 },
                  { label: '1Y', months: 12 },
                ].map(p => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setDurationMonths(p.months)}
                    style={{
                      background: 'rgba(2, 132, 199, 0.08)',
                      border: '1px solid rgba(2, 132, 199, 0.2)',
                      borderRadius: '4px',
                      padding: '2px 6px',
                      fontSize: '11px',
                      color: '#0284c7',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    +{p.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setEndDate('')}
                  style={{
                    background: 'rgba(100, 116, 139, 0.08)',
                    border: '1px solid rgba(100, 116, 139, 0.2)',
                    borderRadius: '4px',
                    padding: '2px 6px',
                    fontSize: '11px',
                    color: '#64748b',
                    cursor: 'pointer',
                  }}
                >
                  No Expiry
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* CARD 2: SELECT SERVICES IN BUBBLE FORMAT */}
        <div className="upzet-card" style={{ padding: '20px', borderRadius: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: 'rgba(16, 185, 129, 0.1)',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Layers size={18} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
                  2. Select Services ({selectedServiceIds.length} Selected) <span className="text-danger">*</span>
                </h3>
                <p style={{ margin: 0, fontSize: '12px', color: '#64748b' }}>
                  Pick one or multiple services. Each selected service will be recorded with the specified dates.
                </p>
              </div>
            </div>

            {/* Quick Select Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={selectAllFiltered}
                disabled={filteredServices.length === 0}
                style={{ fontSize: '12px', padding: '5px 12px' }}
              >
                Select All
              </button>
              <button
                type="button"
                className="upzet-btn-secondary"
                onClick={deselectAllFiltered}
                disabled={selectedServiceIds.length === 0}
                style={{ fontSize: '12px', padding: '5px 12px' }}
              >
                Deselect All
              </button>
            </div>
          </div>

          {/* Search & Category Filter Toolbar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              paddingBottom: '14px',
              borderBottom: '1px solid var(--border-color, #e2e8f0)',
              marginBottom: '16px',
            }}
          >
            {/* Search Input */}
            <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '380px' }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: '#94a3b8',
                }}
              />
              <input
                type="text"
                placeholder="Search services or pricing plans..."
                value={serviceSearch}
                onChange={e => setServiceSearch(e.target.value)}
                style={{
                  width: '100%',
                  padding: '7px 12px 7px 34px',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color, #cbd5e1)',
                  background: 'var(--bg-app, #f8fafc)',
                  fontSize: '13px',
                  outline: 'none',
                }}
              />
              {serviceSearch && (
                <button
                  type="button"
                  onClick={() => setServiceSearch('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    color: '#94a3b8',
                    cursor: 'pointer',
                  }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Category Pills */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflowX: 'auto' }}>
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                style={{
                  fontSize: '11px',
                  fontWeight: 600,
                  padding: '4px 10px',
                  borderRadius: '16px',
                  border: '1px solid',
                  borderColor: selectedCategory === 'all' ? '#10b981' : 'var(--border-color, #e2e8f0)',
                  background: selectedCategory === 'all' ? '#10b981' : 'transparent',
                  color: selectedCategory === 'all' ? '#ffffff' : 'var(--text-muted, #64748b)',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                All ({availableServices.length})
              </button>

              {categories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    padding: '4px 10px',
                    borderRadius: '16px',
                    border: '1px solid',
                    borderColor: selectedCategory === cat ? '#10b981' : 'var(--border-color, #e2e8f0)',
                    background: selectedCategory === cat ? '#10b981' : 'transparent',
                    color: selectedCategory === cat ? '#ffffff' : 'var(--text-muted, #64748b)',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Bubble Cards Grid */}
          {loadingData ? (
            <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
              <div
                className="upzet-spinner"
                style={{
                  width: '30px',
                  height: '30px',
                  border: '3px solid rgba(16, 185, 129, 0.2)',
                  borderTopColor: '#10b981',
                  borderRadius: '50%',
                  margin: '0 auto 10px',
                  animation: 'spin 0.8s linear infinite',
                }}
              />
              <p style={{ margin: 0, fontSize: '13px' }}>Loading pricing services…</p>
            </div>
          ) : filteredServices.length === 0 ? (
            <div style={{ padding: '36px', textAlign: 'center', color: '#64748b' }}>
              <AlertCircle size={32} style={{ color: '#94a3b8', margin: '0 auto 8px' }} />
              <p style={{ margin: 0, fontSize: '13px' }}>No services match your filters.</p>
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
                gap: '14px',
              }}
            >
              {filteredServices.map(service => {
                const isSelected = selectedServiceIds.includes(service.id);

                return (
                  <div
                    key={service.id}
                    onClick={() => toggleService(service.id)}
                    style={{
                      borderRadius: '12px',
                      background: isSelected ? 'rgba(16, 185, 129, 0.05)' : 'var(--bg-card, #ffffff)',
                      border: isSelected
                        ? '1px solid #10b981'
                        : '1px solid var(--border-color, #e2e8f0)',
                      boxShadow: isSelected
                        ? '0 0 0 1px #10b981, 0 4px 14px rgba(16, 185, 129, 0.16)'
                        : '0 1px 3px rgba(0,0,0,0.03)',
                      padding: '16px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    {/* Top Row: Checkbox, Category, Selected Badge */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', minHeight: '22px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div
                          style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '5px',
                            border: isSelected ? '2px solid #10b981' : '2px solid #cbd5e1',
                            background: isSelected ? '#10b981' : '#ffffff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                            flexShrink: 0,
                          }}
                        >
                          {isSelected && <Check size={13} strokeWidth={3} />}
                        </div>

                        {service.category_name && (
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 600,
                              padding: '1px 7px',
                              borderRadius: '10px',
                              background: 'rgba(2, 132, 199, 0.08)',
                              color: '#0284c7',
                              border: '1px solid rgba(2, 132, 199, 0.2)',
                            }}
                          >
                            {service.category_name}
                          </span>
                        )}
                      </div>

                      {isSelected && (
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            color: '#10b981',
                            background: 'rgba(16, 185, 129, 0.12)',
                            padding: '1px 7px',
                            borderRadius: '10px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '3px',
                          }}
                        >
                          <Check size={10} strokeWidth={3} />
                          <span>Selected</span>
                        </span>
                      )}
                    </div>

                    {/* Service Name & Description */}
                    <div>
                      <h4
                        style={{
                          margin: '0 0 3px',
                          fontSize: '14px',
                          fontWeight: 700,
                          color: isSelected ? '#065f46' : 'var(--text-main)',
                        }}
                      >
                        {service.name}
                      </h4>
                      {service.short_description && (
                        <p style={{ margin: 0, fontSize: '11px', color: '#64748b', lineHeight: 1.3 }}>
                          {service.short_description}
                        </p>
                      )}
                    </div>

                    {/* Tagged Pricing Plans List */}
                    {service.pricings && service.pricings.length > 0 && (
                      <div
                        style={{
                          marginTop: '2px',
                          paddingTop: '8px',
                          borderTop: '1px dashed var(--border-color, #e2e8f0)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            color: '#94a3b8',
                            textTransform: 'uppercase',
                            letterSpacing: '0.4px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          <Tag size={10} style={{ color: '#10b981' }} />
                          <span>Pricing Plans ({service.pricings.length})</span>
                        </div>

                        {service.pricings.map(plan => (
                          <div
                            key={plan.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '5px 8px',
                              borderRadius: '6px',
                              background: isSelected ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-app, #f8fafc)',
                              border: `1px solid ${isSelected ? 'rgba(16, 185, 129, 0.2)' : 'var(--border-color, #e2e8f0)'}`,
                              fontSize: '11px',
                            }}
                          >
                            <span style={{ fontWeight: 500, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Clock size={11} style={{ color: '#0284c7' }} />
                              <span>{plan.duration}</span>
                            </span>
                            <span style={{ fontWeight: 700, color: '#10b981' }}>
                              {plan.price_display || `Rs. ${plan.price}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CUSTOMIZE PRICE & GST SECTION */}
        <div
          className="user-form-card"
          style={{
            marginBottom: '20px',
            padding: '18px 20px',
            borderRadius: '12px',
            background: 'var(--bg-card, #ffffff)',
            border: '1px solid var(--border-color, #e2e8f0)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
          }}
        >
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '10px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '14.5px',
              color: 'var(--text-primary, #0f172a)',
              userSelect: 'none',
            }}
          >
            <input
              type="checkbox"
              checked={customizePrice}
              onChange={(e) => setCustomizePrice(e.target.checked)}
              style={{ width: '17px', height: '17px', accentColor: '#10b981', cursor: 'pointer' }}
            />
            <span>Customize Price (Service-wise Price &amp; GST)</span>
          </label>

          {customizePrice && selectedServiceIds.length === 0 && (
            <p style={{ marginTop: '10px', marginBottom: 0, fontSize: '13px', color: '#64748b' }}>
              Select one or more services above to customize their price and GST.
            </p>
          )}

          {customizePrice && selectedServiceIds.length > 0 && (() => {
            let grandSubtotal = 0;
            let grandGst = 0;
            let grandTotal = 0;

            return (
              <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {selectedServiceIds.map((id) => {
                  const svc = availableServices.find(s => s.id === id);
                  if (!svc) return null;
                  const primary = svc.pricings?.[0];
                  const entry = customPrices[id] || {
                    price: String(Number(primary?.price ?? svc.price ?? 0)),
                    gst_applicable: primary?.gst_applicable !== undefined ? Boolean(primary.gst_applicable) : true,
                  };
                  const base = Math.max(0, Number(entry.price) || 0);
                  const gstAmt = entry.gst_applicable ? Math.round(base * 18) / 100 : 0;
                  const total = Math.round((base + gstAmt) * 100) / 100;

                  grandSubtotal += base;
                  grandGst += gstAmt;
                  grandTotal += total;

                  return (
                    <div
                      key={id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'minmax(180px, 1.5fr) minmax(140px, 1fr) auto minmax(150px, 1fr)',
                        gap: '12px',
                        alignItems: 'center',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        border: '1px solid var(--border-color, #e2e8f0)',
                        background: 'var(--bg-subtle, #f8fafc)',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '13.5px', color: 'var(--text-primary, #0f172a)' }}>
                          {svc.name}
                        </div>
                        <div style={{ fontSize: '12px', color: '#64748b' }}>
                          {primary?.name || primary?.duration || svc.duration || 'Standard'}
                        </div>
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '11.5px', color: '#64748b', marginBottom: '4px' }}>
                          Price (₹)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={entry.price}
                          onChange={(e) =>
                            setCustomPrices(prev => ({
                              ...prev,
                              [id]: { ...entry, price: e.target.value },
                            }))
                          }
                          style={{
                            width: '100%',
                            padding: '7px 10px',
                            borderRadius: '7px',
                            border: '1px solid var(--border-color, #cbd5e1)',
                            fontSize: '13.5px',
                            fontWeight: 600,
                            background: 'var(--bg-card, #ffffff)',
                            color: 'var(--text-primary, #0f172a)',
                          }}
                        />
                      </div>

                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          fontSize: '13px',
                          fontWeight: 500,
                          color: 'var(--text-primary, #0f172a)',
                          cursor: 'pointer',
                          paddingTop: '16px',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={entry.gst_applicable}
                          onChange={(e) =>
                            setCustomPrices(prev => ({
                              ...prev,
                              [id]: { ...entry, gst_applicable: e.target.checked },
                            }))
                          }
                          style={{ width: '15px', height: '15px', accentColor: '#10b981' }}
                        />
                        <span>18% GST</span>
                      </label>

                      <div style={{ textAlign: 'right', fontSize: '12.5px' }}>
                        <div style={{ color: '#64748b' }}>
                          GST: ₹{gstAmt.toFixed(2)}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '14px', color: '#10b981' }}>
                          Total: ₹{total.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '20px',
                    paddingTop: '8px',
                    borderTop: '1px dashed var(--border-color, #cbd5e1)',
                    fontSize: '13px',
                    color: 'var(--text-primary, #0f172a)',
                  }}
                >
                  <span>Base: <strong>₹{grandSubtotal.toFixed(2)}</strong></span>
                  <span>GST: <strong>₹{grandGst.toFixed(2)}</strong></span>
                  <span style={{ color: '#10b981', fontSize: '14px' }}>
                    Grand Total: <strong>₹{grandTotal.toFixed(2)}</strong>
                  </span>
                </div>
              </div>
            );
          })()}
        </div>

        {/* BOTTOM ACTION BAR */}
        <div
          className="user-form-actions-bar"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderRadius: '12px',
            background: 'var(--bg-card, #ffffff)',
            border: '1px solid var(--border-color, #e2e8f0)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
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
            <span style={{ fontSize: '13px', color: '#64748b' }}>
              {selectedServiceIds.length}{' '}
              {selectedServiceIds.length === 1 ? 'service selected' : 'services selected'}
            </span>
          </div>

          {/* GREEN ASSIGN BUTTON */}
          <button
            type="submit"
            disabled={saving || !selectedUser || selectedServiceIds.length === 0}
            style={{
              background: saving || !selectedUser || selectedServiceIds.length === 0 ? '#6ee7b7' : '#10b981',
              color: '#ffffff',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 28px',
              borderRadius: '8px',
              fontSize: '14px',
              cursor: saving || !selectedUser || selectedServiceIds.length === 0 ? 'not-allowed' : 'pointer',
              border: 'none',
              boxShadow: '0 2px 8px rgba(16, 185, 129, 0.35)',
              transition: 'all 0.15s ease',
            }}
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
                <span>
                  Assign {selectedServiceIds.length > 0 ? `(${selectedServiceIds.length} Services)` : ''}
                </span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
