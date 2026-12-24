import type { FieldErrors } from './types';

export class ApiError extends Error {
  constructor(message: string, public status: number, public errors: FieldErrors = {}) { super(message); }
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  const token = localStorage.getItem('admin_token') || sessionStorage.getItem('admin_token');
  if (token && token !== 'undefined' && token !== 'null' && token.trim() !== '') {
    return token.trim();
  }

  // Cookie fallback
  const match = document.cookie.match(/(?:^|;\s*)admin_token=([^;]+)/);
  if (match && match[1]) {
    const cookieToken = decodeURIComponent(match[1]).trim();
    if (cookieToken && cookieToken !== 'undefined' && cookieToken !== 'null') {
      try {
        localStorage.setItem('admin_token', cookieToken);
        sessionStorage.setItem('admin_token', cookieToken);
      } catch {}
      return cookieToken;
    }
  }

  return null;
}

export function setAdminToken(token: string): void {
  if (typeof window === 'undefined' || !token || token === 'undefined' || token === 'null') return;
  const clean = token.trim();
  if (!clean) return;
  try {
    localStorage.setItem('admin_token', clean);
    sessionStorage.setItem('admin_token', clean);
    document.cookie = `admin_token=${encodeURIComponent(clean)}; path=/; max-age=7776000; SameSite=Lax`;
  } catch {}
}

export function clearAdminToken(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('super_admin_impersonating');
    localStorage.removeItem('original_super_admin_token');
    localStorage.removeItem('original_super_admin_code');
    sessionStorage.removeItem('admin_token');
    sessionStorage.removeItem('super_admin_impersonating');
    sessionStorage.removeItem('original_super_admin_token');
    sessionStorage.removeItem('original_super_admin_code');
    document.cookie = 'admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
    document.cookie = 'super_admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
    document.cookie = 'original_super_admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
    document.cookie = 'original_super_admin_code=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
  } catch {}
}

export async function api<T>(path: string, options: RequestInit = {}, basePath = '/api/admin'): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');

  const token = getAdminToken();

  // Multi-channel token delivery for bulletproof compatibility on any hosting (cPanel, LiteSpeed, Apache, Nginx):
  // 1. Authorization header
  // 2. Custom X-Admin-Token header
  // 3. FormData field injection (for logo/image uploads)
  // 4. URL query parameter
  if (token) {
    if (!headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (!headers.has('X-Admin-Token')) {
      headers.set('X-Admin-Token', token);
    }

    if (options.body instanceof FormData) {
      if (!options.body.has('bearer_token')) {
        options.body.append('bearer_token', token);
      }
      if (!options.body.has('admin_token')) {
        options.body.append('admin_token', token);
      }
    }
  }

  if (options.method && options.method !== 'GET') {
    try {
      const csrf = await fetch(`${basePath}/csrf`, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
      if (csrf.ok) {
        const csrfData = await csrf.json().catch(() => null);
        if (csrfData?.data?.token) {
          headers.set('X-CSRF-TOKEN', csrfData.data.token);
        }
      }
    } catch {
      // Allow request to proceed with Bearer token if CSRF endpoint fails
    }
  }

  let requestUrl = `${basePath}${path}`;
  if (token && path !== '/login' && path !== '/verify-otp') {
    const separator = requestUrl.includes('?') ? '&' : '?';
    requestUrl = `${requestUrl}${separator}admin_token=${encodeURIComponent(token)}`;
  }

  const response = await fetch(requestUrl, { ...options, headers, credentials: 'same-origin', cache: 'no-store' });
  const body = await response.json().catch(() => ({}));

  // Detect servers/cPanel returning HTTP 200 with Validation Errors or Unauthenticated payload
  if (body && typeof body === 'object') {
    if (body.errors) {
      throw new ApiError(body.message || 'Validation failed. Please check your inputs.', 422, body.errors);
    }
    if (body.message === 'Unauthenticated.' && path !== '/login' && path !== '/verify-otp') {
      clearAdminToken();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('admin-unauthenticated'));
      }
      throw new ApiError('Your session has expired. Please log in again.', 401);
    }
  }

  if (!response.ok) {
    if (response.status === 401 && path !== '/login' && path !== '/verify-otp') {
      clearAdminToken();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('admin-unauthenticated'));
      }
      throw new ApiError('Your session has expired. Please log in again.', 401);
    }
    throw new ApiError(
      body?.message || (response.status >= 500 ? 'Server unavailable. Please try again.' : 'Request failed. Please try again.'),
      response.status,
      body?.errors
    );
  }

  return body as T;
}

export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.';

export function isSuperAdminImpersonating(): boolean {
  if (typeof window === 'undefined') return false;
  if (
    localStorage.getItem('super_admin_impersonating') === 'true' ||
    sessionStorage.getItem('super_admin_impersonating') === 'true'
  ) {
    return true;
  }
  return /(?:^|;\s*)super_admin_impersonating=true/.test(document.cookie);
}

export function getOriginalSuperAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  const token =
    localStorage.getItem('original_super_admin_token') ||
    sessionStorage.getItem('original_super_admin_token');
  if (token) return token;
  const match = document.cookie.match(/(?:^|;\s*)original_super_admin_token=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function getOriginalSuperAdminCode(): string {
  if (typeof window === 'undefined') return 'R7pQmLxN2VKa';
  const code =
    localStorage.getItem('original_super_admin_code') ||
    sessionStorage.getItem('original_super_admin_code');
  if (code) return code;
  const match = document.cookie.match(/(?:^|;\s*)original_super_admin_code=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : 'R7pQmLxN2VKa';
}

export async function exitSuperAdminImpersonation(): Promise<string> {
  const superCode = getOriginalSuperAdminCode();
  const originalToken = getOriginalSuperAdminToken();
  let redirectUrl = `/${superCode}/dashboard`;

  try {
    const res = await api<{
      success: boolean;
      data?: {
        token?: string;
        redirect?: string;
      };
    }>('/admin-accounts/exit-impersonate', {
      method: 'POST',
      body: JSON.stringify({ original_super_admin_token: originalToken }),
    });

    if (res?.data?.redirect) {
      redirectUrl = res.data.redirect;
    }
    if (res?.data?.token) {
      setAdminToken(res.data.token);
    } else if (originalToken) {
      setAdminToken(originalToken);
    }
  } catch {
    if (originalToken) {
      setAdminToken(originalToken);
    }
  } finally {
    try {
      localStorage.removeItem('super_admin_impersonating');
      sessionStorage.removeItem('super_admin_impersonating');
      localStorage.removeItem('original_super_admin_token');
      sessionStorage.removeItem('original_super_admin_token');
      localStorage.removeItem('original_super_admin_code');
      sessionStorage.removeItem('original_super_admin_code');
      document.cookie = 'super_admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
      document.cookie = 'original_super_admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
      document.cookie = 'original_super_admin_code=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
    } catch {}
  }

  return redirectUrl;
}

