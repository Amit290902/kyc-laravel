'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  Save,
  Check,
  ShieldCheck,
  ShieldAlert,
  FileCheck2,
  Users,
  Scale,
  Briefcase,
  Layers,
  CreditCard,
  LayoutTemplate,
  Tag,
  MapPin,
  FolderGit2,
  Building2,
  BookOpen,
  FileText,
  Mail,
  Send,
  FileCode2,
  Sparkles,
  RefreshCw,
  CheckCheck,
  X,
  Receipt,
  SlidersHorizontal,
  LayoutDashboard,
  PackageCheck,
} from 'lucide-react';
import { api, errorMessage } from '@/lib/api';
import { toast } from '@/lib/alerts';
import type { Admin, AdminPermissions } from '@/lib/types';

interface AdminPermissionsFormProps {
  admin: Admin;
  onBack: () => void;
  onSaved?: (updatedAdmin: Admin) => void;
}

type ModuleDefinition = {
  key: string;
  name: string;
  description: string;
  icon: typeof FileCheck2;
  hasCreate: boolean;
  hasEdit: boolean;
  hasDelete: boolean;
  hasShow: boolean;
};

const MODULE_DEFINITIONS: ModuleDefinition[] = [
  {
    key: 'dashboard',
    name: 'Dashboard Overview',
    description: 'System overview dashboard, summary statistics, graphs, and client analytics.',
    icon: LayoutDashboard,
    hasCreate: false,
    hasEdit: false,
    hasDelete: false,
    hasShow: true,
  },
  {
    key: 'kyc',
    name: 'KYC Profiles',
    description: 'Verify identity documents, personal particulars, accept and reject status.',
    icon: FileCheck2,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'users',
    name: 'Users & Clients',
    description: 'Manage client accounts, profile details, credentials, and account statuses.',
    icon: Users,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'assign_services',
    name: 'Assign Services',
    description: 'Manage client subscriptions, service durations, and active service assignments.',
    icon: PackageCheck,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'mitc',
    name: 'MITC Profiles',
    description: 'Statutory Most Important Terms & Conditions agreements, client signed contracts.',
    icon: Scale,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'services',
    name: 'Services',
    description: 'Trading advisory services, research plans, and offerings.',
    icon: Briefcase,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'service_categories',
    name: 'Service Categories',
    description: 'Categorization and segment grouping for advisory services.',
    icon: Layers,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'service_pricings',
    name: 'Service Pricing',
    description: 'Subscription pricing tiers, fee structures, and duration packages.',
    icon: CreditCard,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'website_content',
    name: 'Website Content',
    description: 'Homepage sections, banner headlines, features, and rich text blocks.',
    icon: LayoutTemplate,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'content_types',
    name: 'Content Types',
    description: 'Taxonomy and layout types for customizable website content modules.',
    icon: Tag,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'locations',
    name: 'Locations',
    description: 'Branch offices, registered office addresses, and contact pins.',
    icon: MapPin,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'projects',
    name: 'Projects',
    description: 'Research initiatives, past performance highlights, and case studies.',
    icon: FolderGit2,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'about_sections',
    name: 'About Sections',
    description: 'Company story, philosophy, research analyst team, and timeline entries.',
    icon: Building2,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'blogs',
    name: 'Blog Posts',
    description: 'Market research articles, financial news updates, and educational guides.',
    icon: BookOpen,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'legal',
    name: 'Legal Pages',
    description: 'Mandatory SEBI disclosures, investor charter, refund policy, and terms.',
    icon: FileText,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'inquiries',
    name: 'Contact Inquiries',
    description: 'Public contact inquiries received via website (view and remove records).',
    icon: Mail,
    hasCreate: false,
    hasEdit: false,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'invoices',
    name: 'Invoices',
    description: 'Client invoices, payment receipts, fee statements, and billing records.',
    icon: Receipt,
    hasCreate: true,
    hasEdit: true,
    hasDelete: true,
    hasShow: true,
  },
  {
    key: 'send_messages',
    name: 'Send Messages',
    description: 'Compose and dispatch live broadcast announcements to registered clients.',
    icon: Send,
    hasCreate: true,
    hasEdit: false,
    hasDelete: false,
    hasShow: false,
  },
  {
    key: 'api_documentation',
    name: 'API Documentation',
    description: 'REST API v1 endpoints documentation, authentication tokens, and parameters.',
    icon: FileCode2,
    hasCreate: false,
    hasEdit: false,
    hasDelete: false,
    hasShow: true,
  },
  {
    key: 'settings',
    name: 'Settings & Logic',
    description: 'System configurations, dynamic logic rules, service expiry alerts, and parameters.',
    icon: SlidersHorizontal,
    hasCreate: false,
    hasEdit: true,
    hasDelete: false,
    hasShow: true,
  },
];

export default function AdminPermissionsForm({
  admin,
  onBack,
  onSaved,
}: AdminPermissionsFormProps) {
  // Initialize permissions from admin or empty object
  const [permissions, setPermissions] = useState<AdminPermissions>(() => {
    return (admin.permissions as AdminPermissions) || {};
  });

  const [saving, setSaving] = useState(false);

  const isChecked = (moduleKey: string, action: 'create' | 'edit' | 'delete' | 'show') => {
    return Boolean(permissions[moduleKey]?.[action]);
  };

  const handleToggle = (moduleKey: string, action: 'create' | 'edit' | 'delete' | 'show') => {
    setPermissions(prev => {
      const currentModule = prev[moduleKey] || {};
      const updatedModule = {
        ...currentModule,
        [action]: !currentModule[action],
      };
      return {
        ...prev,
        [moduleKey]: updatedModule,
      };
    });
  };

  const handleToggleRowAll = (mod: ModuleDefinition) => {
    const allActive =
      (!mod.hasCreate || isChecked(mod.key, 'create')) &&
      (!mod.hasEdit || isChecked(mod.key, 'edit')) &&
      (!mod.hasDelete || isChecked(mod.key, 'delete')) &&
      (!mod.hasShow || isChecked(mod.key, 'show'));

    setPermissions(prev => {
      const nextVal = !allActive;
      const updatedModule: Record<string, boolean> = {};
      if (mod.hasCreate) updatedModule.create = nextVal;
      if (mod.hasEdit) updatedModule.edit = nextVal;
      if (mod.hasDelete) updatedModule.delete = nextVal;
      if (mod.hasShow) updatedModule.show = nextVal;

      return {
        ...prev,
        [mod.key]: updatedModule,
      };
    });
  };

  const handleSelectAll = (select: boolean) => {
    const updated: AdminPermissions = {};
    MODULE_DEFINITIONS.forEach(mod => {
      const modulePerms: Record<string, boolean> = {};
      if (mod.hasCreate) modulePerms.create = select;
      if (mod.hasEdit) modulePerms.edit = select;
      if (mod.hasDelete) modulePerms.delete = select;
      if (mod.hasShow) modulePerms.show = select;
      updated[mod.key] = modulePerms;
    });
    setPermissions(updated);
  };

  const handleSave = async () => {
    if (!admin.id) return;
    setSaving(true);
    try {
      const res = await api<{
        success: boolean;
        message?: string;
        data?: {
          admin_id: number;
          permissions: AdminPermissions;
        };
      }>(`/admin-accounts/${admin.id}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permissions }),
      });

      const updatedAdmin: Admin = {
        ...admin,
        permissions,
      };

      void toast(res?.message || 'Permissions updated successfully in real time!');
      onSaved?.(updatedAdmin);
    } catch (error) {
      void toast(errorMessage(error), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="upzet-users-view">
      {/* Top Breadcrumb & Action Row */}
      <div
        className="upzet-breadcrumb-row"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={onBack}
            style={{ padding: '8px 14px', gap: '6px' }}
          >
            <ArrowLeft size={16} />
            <span>Back to Admins</span>
          </button>
          <div>
            <h1 className="page-main-title" style={{ margin: 0, fontSize: '20px' }}>
              Permissions: <span style={{ color: 'var(--primary-teal)' }}>{admin.name}</span>
            </h1>
            <p className="card-subtitle" style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '13px' }}>
              {admin.email} &bull; Administrator ID #{admin.id}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={() => handleSelectAll(true)}
            title="Grant all permissions across all modules"
            style={{ fontSize: '12px', padding: '7px 12px' }}
          >
            <CheckCheck size={14} style={{ color: 'var(--primary-teal)' }} />
            <span>Select All</span>
          </button>

          <button
            type="button"
            className="upzet-btn-secondary"
            onClick={() => handleSelectAll(false)}
            title="Remove all permissions"
            style={{ fontSize: '12px', padding: '7px 12px' }}
          >
            <X size={14} style={{ color: '#ef4444' }} />
            <span>Clear All</span>
          </button>

          <button
            type="button"
            className="upzet-btn-primary"
            onClick={handleSave}
            disabled={saving}
            style={{
              padding: '8px 18px',
              fontSize: '13px',
              fontWeight: 600,
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)',
            }}
          >
            {saving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
            <span>{saving ? 'Saving…' : 'Save Permissions'}</span>
          </button>
        </div>
      </div>

      {/* Info Notice Card */}
      <div
        className="upzet-card"
        style={{
          padding: '14px 18px',
          marginBottom: '20px',
          background: 'rgba(16, 185, 129, 0.05)',
          border: '1px solid rgba(16, 185, 129, 0.22)',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <div
          style={{
            width: '38px',
            height: '38px',
            borderRadius: '9px',
            background: 'rgba(16, 185, 129, 0.15)',
            display: 'grid',
            placeItems: 'center',
            color: 'var(--primary-teal)',
            flexShrink: 0,
          }}
        >
          <ShieldCheck size={22} />
        </div>
        <div style={{ flex: 1, fontSize: '13px', color: 'var(--text-main)', lineHeight: '1.5' }}>
          <strong>Granular Role-Based Access Control (RBAC):</strong> Checkboxes below control real-time visibility and action buttons in <strong>{admin.name}’s</strong> admin portal. Unchecked actions (such as Create, Edit, or Delete) are automatically hidden in their user interface.
        </div>
      </div>

      {/* Permissions Matrix Table Card */}
      <div className="upzet-card" style={{ padding: 0, overflow: 'hidden', border: '1px solid var(--border-color)', borderRadius: '12px' }}>
        <div className="table-responsive" style={{ overflowX: 'auto' }}>
          <table className="upzet-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--bg-card-hover)', borderBottom: '2px solid var(--border-color)' }}>
                <th style={{ padding: '14px 20px', textAlign: 'left', minWidth: '240px', fontWeight: 700, fontSize: '13px', color: 'var(--text-main)' }}>
                  Module
                </th>
                <th style={{ padding: '14px 16px', textAlign: 'center', width: '120px', fontWeight: 700, fontSize: '13px', color: 'var(--text-main)' }}>
                  Create
                </th>
                <th style={{ padding: '14px 16px', textAlign: 'center', width: '120px', fontWeight: 700, fontSize: '13px', color: 'var(--text-main)' }}>
                  Edit
                </th>
                <th style={{ padding: '14px 16px', textAlign: 'center', width: '120px', fontWeight: 700, fontSize: '13px', color: 'var(--text-main)' }}>
                  Delete
                </th>
                <th style={{ padding: '14px 16px', textAlign: 'center', width: '120px', fontWeight: 700, fontSize: '13px', color: 'var(--text-main)' }}>
                  Show
                </th>
                <th style={{ padding: '14px 20px', textAlign: 'right', width: '110px', fontWeight: 700, fontSize: '13px', color: 'var(--text-main)' }}>
                  Row Action
                </th>
              </tr>
            </thead>
            <tbody>
              {MODULE_DEFINITIONS.map(mod => {
                const IconComponent = mod.icon;
                const isRowAllActive =
                  (!mod.hasCreate || isChecked(mod.key, 'create')) &&
                  (!mod.hasEdit || isChecked(mod.key, 'edit')) &&
                  (!mod.hasDelete || isChecked(mod.key, 'delete')) &&
                  (!mod.hasShow || isChecked(mod.key, 'show'));

                return (
                  <tr
                    key={mod.key}
                    style={{
                      borderBottom: '1px solid var(--border-color)',
                      transition: 'background 0.15s ease',
                    }}
                    className="permission-row-hover"
                  >
                    {/* Module Info */}
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div
                          style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '8px',
                            background: 'rgba(16, 185, 129, 0.1)',
                            display: 'grid',
                            placeItems: 'center',
                            color: 'var(--primary-teal)',
                            flexShrink: 0,
                          }}
                        >
                          <IconComponent size={18} />
                        </div>
                        <div>
                          <strong style={{ fontSize: '14px', color: 'var(--text-main)', display: 'block', fontWeight: 600 }}>
                            {mod.name}
                          </strong>
                          <span style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                            {mod.description}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Create Checkbox */}
                    <td style={{ padding: '14px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      {mod.hasCreate ? (
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            userSelect: 'none',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked(mod.key, 'create')}
                            onChange={() => handleToggle(mod.key, 'create')}
                            style={{
                              width: '18px',
                              height: '18px',
                              cursor: 'pointer',
                              accentColor: 'var(--primary-teal)',
                            }}
                          />
                        </label>
                      ) : (
                        <span style={{ color: 'var(--text-subtle)', fontSize: '13px' }}>&mdash;</span>
                      )}
                    </td>

                    {/* Edit Checkbox */}
                    <td style={{ padding: '14px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      {mod.hasEdit ? (
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            userSelect: 'none',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked(mod.key, 'edit')}
                            onChange={() => handleToggle(mod.key, 'edit')}
                            style={{
                              width: '18px',
                              height: '18px',
                              cursor: 'pointer',
                              accentColor: 'var(--primary-teal)',
                            }}
                          />
                        </label>
                      ) : (
                        <span style={{ color: 'var(--text-subtle)', fontSize: '13px' }}>&mdash;</span>
                      )}
                    </td>

                    {/* Delete Checkbox */}
                    <td style={{ padding: '14px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      {mod.hasDelete ? (
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            userSelect: 'none',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked(mod.key, 'delete')}
                            onChange={() => handleToggle(mod.key, 'delete')}
                            style={{
                              width: '18px',
                              height: '18px',
                              cursor: 'pointer',
                              accentColor: 'var(--primary-teal)',
                            }}
                          />
                        </label>
                      ) : (
                        <span style={{ color: 'var(--text-subtle)', fontSize: '13px' }}>&mdash;</span>
                      )}
                    </td>

                    {/* Show Checkbox */}
                    <td style={{ padding: '14px 16px', textAlign: 'center', verticalAlign: 'middle' }}>
                      {mod.hasShow ? (
                        <label
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            userSelect: 'none',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked(mod.key, 'show')}
                            onChange={() => handleToggle(mod.key, 'show')}
                            style={{
                              width: '18px',
                              height: '18px',
                              cursor: 'pointer',
                              accentColor: 'var(--primary-teal)',
                            }}
                          />
                        </label>
                      ) : (
                        <span style={{ color: 'var(--text-subtle)', fontSize: '13px' }}>&mdash;</span>
                      )}
                    </td>

                    {/* Quick Row Toggle */}
                    <td style={{ padding: '14px 20px', textAlign: 'right', verticalAlign: 'middle' }}>
                      <button
                        type="button"
                        onClick={() => handleToggleRowAll(mod)}
                        className="upzet-btn-secondary"
                        style={{
                          fontSize: '11px',
                          padding: '4px 8px',
                          borderRadius: '6px',
                          color: isRowAllActive ? 'var(--primary-teal)' : 'var(--text-muted)',
                        }}
                      >
                        {isRowAllActive ? 'Uncheck Row' : 'Check Row'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer with Save Button */}
        <div
          style={{
            padding: '16px 20px',
            background: 'var(--bg-card-hover)',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Changes will take effect immediately upon saving.
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              className="upzet-btn-secondary"
              onClick={onBack}
              style={{ padding: '8px 16px' }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="upzet-btn-primary"
              onClick={handleSave}
              disabled={saving}
              style={{ padding: '8px 20px', fontWeight: 600 }}
            >
              {saving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
              <span>{saving ? 'Saving Changes…' : 'Save Permissions'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
