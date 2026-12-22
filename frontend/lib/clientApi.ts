import type { FieldErrors } from './types';

export class ClientApiError extends Error {
  constructor(message: string, public status: number, public errors: FieldErrors = {}) {
    super(message);
  }
}

export function getClientToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const token = localStorage.getItem('client_token') || sessionStorage.getItem('client_token');
    if (token && token !== 'undefined' && token !== 'null' && token.trim() !== '') {
      return token.trim();
    }
  } catch {}

  // Cookie fallback
  try {
    const match = document.cookie.match(/(?:^|;\s*)client_token=([^;]+)/);
    if (match && match[1]) {
      const cookieToken = decodeURIComponent(match[1]).trim();
      if (cookieToken && cookieToken !== 'undefined' && cookieToken !== 'null') {
        try {
          localStorage.setItem('client_token', cookieToken);
          sessionStorage.setItem('client_token', cookieToken);
        } catch {}
        return cookieToken;
      }
    }
  } catch {}

  return null;
}

export function setClientToken(token: string): void {
  if (typeof window === 'undefined' || !token || token === 'undefined' || token === 'null') return;
  const clean = token.trim();
  if (!clean) return;
  try {
    localStorage.setItem('client_token', clean);
  } catch {}
  try {
    sessionStorage.setItem('client_token', clean);
  } catch {}
  try {
    document.cookie = `client_token=${encodeURIComponent(clean)}; path=/; max-age=7776000; SameSite=Lax`;
  } catch {}
}

export function clearClientToken(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('client_token');
    localStorage.removeItem('admin_impersonating');
    localStorage.removeItem('impersonated_user_name');
    localStorage.removeItem('impersonated_user_id');
  } catch {}
  try {
    sessionStorage.removeItem('client_token');
    sessionStorage.removeItem('admin_impersonating');
  } catch {}
  try {
    document.cookie = 'client_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
    document.cookie = 'admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
  } catch {}
}

export async function clientApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');

  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getClientToken();

  // Multi-channel token delivery for bulletproof compatibility on any hosting (cPanel, LiteSpeed, Apache, Nginx):
  // 1. Authorization header
  // 2. Custom X-Client-Token header
  // 3. FormData field injection (for KYC document uploads)
  // 4. URL query parameter
  if (token) {
    if (!headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    if (!headers.has('X-Client-Token')) {
      headers.set('X-Client-Token', token);
    }

    if (options.body instanceof FormData) {
      if (!options.body.has('bearer_token')) {
        options.body.append('bearer_token', token);
      }
      if (!options.body.has('client_token')) {
        options.body.append('client_token', token);
      }
    }
  }

  if (options.method && options.method !== 'GET') {
    try {
      const csrf = await fetch('/api/client/csrf', {
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (csrf.ok) {
        const csrfData = await csrf.json().catch(() => null);
        if (csrfData?.data?.token) {
          headers.set('X-CSRF-TOKEN', csrfData.data.token);
        }
      }
    } catch {
      // Proceed if csrf lookup fails; backend session cookie or token auth will handle
    }
  }

  let cleanPath = path.startsWith('/api/client') ? path.substring('/api/client'.length) : path;
  if (!cleanPath.startsWith('/')) {
    cleanPath = `/${cleanPath}`;
  }
  let requestUrl = `/api/client${cleanPath}`;
  if (token && cleanPath !== '/login' && cleanPath !== '/verify-otp') {
    const separator = requestUrl.includes('?') ? '&' : '?';
    requestUrl = `${requestUrl}${separator}client_token=${encodeURIComponent(token)}`;
  }

  const response = await fetch(requestUrl, {
    ...options,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
  });

  const body = await response.json().catch(() => ({}));

  // Detect servers/cPanel returning HTTP 200 with Validation Errors or Unauthenticated payload
  if (body && typeof body === 'object') {
    if (body.errors) {
      throw new ClientApiError(body.message || 'Validation failed. Please check your inputs.', 422, body.errors);
    }
    if (body.message === 'Unauthenticated.' && path !== '/login' && path !== '/verify-otp') {
      clearClientToken();
      if (path !== '/resend-otp' && path !== '/me' && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('client-session-expired'));
      }
      throw new ClientApiError('Unauthenticated.', 401);
    }
  }

  if (!response.ok) {
    if (response.status === 401) {
      clearClientToken();
      if (path !== '/login' && path !== '/verify-otp' && path !== '/resend-otp' && path !== '/me' && typeof window !== 'undefined') {
        window.dispatchEvent(new Event('client-session-expired'));
      }
    }
    throw new ClientApiError(
      response.status >= 500
        ? 'Server unavailable. Please try again.'
        : body.message || 'Request failed. Please try again.',
      response.status,
      body.errors
    );
  }

  return body as T;
}

export const clientErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
