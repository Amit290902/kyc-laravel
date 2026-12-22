import type { Admin, AdminPermissions } from './types';

const MODULE_ALIASES: Record<string, string[]> = {
  blog: ['blog', 'blogs'],
  blogs: ['blogs', 'blog'],
  service_pricing: ['service_pricing', 'service_pricings'],
  service_pricings: ['service_pricings', 'service_pricing'],
  service_category: ['service_category', 'service_categories'],
  service_categories: ['service_categories', 'service_category'],
  content_type: ['content_type', 'content_types'],
  content_types: ['content_types', 'content_type'],
  invoice: ['invoice', 'invoices'],
  invoices: ['invoices', 'invoice'],
  inquiry: ['inquiry', 'inquiries'],
  inquiries: ['inquiries', 'inquiry'],
  user: ['user', 'users'],
  users: ['users', 'user'],
  assign_services: ['assign_services', 'assign_service', 'assigned_services'],
  send_messages: ['send_messages', 'send_message'],
  api_documentation: ['api_documentation', 'api_docs'],
  about_sections: ['about_sections', 'about_section', 'about'],
};

function getModulePerms(perms: any, moduleKey: string) {
  if (!perms || typeof perms !== 'object') return null;
  if (perms[moduleKey]) return perms[moduleKey];
  const aliases = MODULE_ALIASES[moduleKey];
  if (aliases) {
    for (const alias of aliases) {
      if (perms[alias]) return perms[alias];
    }
  }
  return null;
}

/**
 * Check if the given admin has permission for a specific module action.
 * Super Admin accounts always have full permissions for every action.
 */
export function hasPermission(
  admin: Admin | null | undefined,
  moduleKey: string,
  action: 'create' | 'edit' | 'delete' | 'show'
): boolean {
  if (!admin) return false;
  if (admin.role === 'super_admin') return true;

  const perms = admin.permissions as AdminPermissions | null | undefined;
  if (!perms) return false;

  const modulePerms = getModulePerms(perms, moduleKey);
  if (!modulePerms) return false;

  return Boolean(modulePerms[action as keyof typeof modulePerms]);
}

/**
 * Check if the admin can see/access the module at all.
 * Returns true if at least one action is permitted or if Super Admin.
 */
export function canAccessModule(admin: Admin | null | undefined, moduleKey: string): boolean {
  if (!admin) return false;
  if (admin.role === 'super_admin') return true;

  const perms = admin.permissions as AdminPermissions | null | undefined;
  if (!perms) return false;

  const modulePerms = getModulePerms(perms, moduleKey);
  if (!modulePerms) return false;

  return Object.values(modulePerms).some(Boolean);
}

/**
 * Map navigation tabs to their corresponding permission module keys.
 */
export const TAB_TO_MODULE_MAP: Record<string, string> = {
  dashboard: 'dashboard',
  users: 'users',
  'assign-services': 'assign_services',
  'assigned-services': 'assign_services',
  kyc: 'kyc',
  mitc: 'mitc',
  services: 'services',
  'service-categories': 'service_categories',
  'service-pricings': 'service_pricings',
  'website-content': 'website_content',
  'content-types': 'content_types',
  locations: 'locations',
  projects: 'projects',
  'about-sections': 'about_sections',
  blog: 'blogs',
  legal: 'legal',
  inquiries: 'inquiries',
  invoices: 'invoices',
  'send-messages': 'send_messages',
  messages: 'send_messages',
  'api-documentation': 'api_documentation',
  settings: 'settings',
};

/**
 * Check if the admin can access a specific navigation tab.
 * Super Admin accounts always have full access.
 * Admin accounts management is restricted to super_admin.
 * Regular admin tab access is strictly conditioned on assigned module permissions.
 */
export function canAccessTab(admin: Admin | null | undefined, tab: string): boolean {
  if (!admin) return false;
  if (admin.role === 'super_admin') {
    if (tab === 'send-messages' || tab === 'messages') return false;
    return true;
  }

  if (tab === 'admins') return false;

  const moduleKey = TAB_TO_MODULE_MAP[tab];
  if (!moduleKey) return false;

  return canAccessModule(admin, moduleKey);
}

/**
 * Check if the admin has at least one module permission granted.
 * Super Admin always returns true.
 */
export function hasAnyPermission(admin: Admin | null | undefined): boolean {
  if (!admin) return false;
  if (admin.role === 'super_admin') return true;

  const perms = admin.permissions as AdminPermissions | null | undefined;
  if (!perms || typeof perms !== 'object') return false;

  return Object.values(perms).some(modulePerms => {
    if (!modulePerms || typeof modulePerms !== 'object') return false;
    return Object.values(modulePerms).some(Boolean);
  });
}
