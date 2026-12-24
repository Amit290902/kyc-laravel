'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import AdminPanel from './AdminPanel';
import ClientPanel from './ClientPanel';
import RegularAdminPanel from './RegularAdminPanel';
import PanelLoader from './PanelLoader';

interface RouteGuardProps {
  paramSecret?: string;
}

export default function RouteGuard({ paramSecret }: RouteGuardProps) {
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [isClient, setIsClient] = useState<boolean>(false);
  const [isRegularAdmin, setIsRegularAdmin] = useState<boolean>(false);
  const expectedCode = process.env.NEXT_PUBLIC_ADMIN_ROUTE_CODE || 'R7pQmLxN2VKa';
  const regularAdminCode = process.env.NEXT_PUBLIC_ADMIN_PANEL_ROUTE_CODE || 'XqRkPmVzNt';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Worth Market Research';
    }

    const normalizeSecret = (value: string) => value.replace(/[lL]/g, 'I').toLowerCase().trim();

    // Check either the paramSecret or URL pathname / query
    let code = paramSecret;

    if (typeof window !== 'undefined') {
      const path = window.location.pathname.replace(/^\/|\/$/g, '');
      const segments = path.split('/').filter(Boolean);

      // Check if visiting client portal (e.g. /client, /client/dashboard, /client/kyc, /client/messages)
      if (segments.some(s => ['client', 'client-panel', 'portal'].includes(s.toLowerCase()))) {
        setIsClient(true);
        setAuthorized(true);
        return;
      }

      // Check if visiting an authenticated admin module directly (e.g. /dashboard, /users)
      const adminModules = [
        'dashboard',
        'admins',
        'users',
        'user',
        'services',
        'service',
        'service-categories',
        'service-category',
        'service-pricings',
        'service-pricing',
        'blog',
        'blogs',
        'legal',
        'legal-pages',
        'locations',
        'location',
        'projects',
        'project',
        'about-sections',
        'about-section',
        'website-content',
        'content-types',
        'inquiries',
        'settings',
        'kyc',
        'kyc-profiles',
        'kyc-profile',
        'admin-kyc',
        'mitc',
        'mitc-profiles',
        'mitc-profile',
        'admin-mitc',
        'invoices',
        'invoice',
      ];

      // Look for secret match in any URL segment (e.g. /R7pQmLxN2VKa, /R7pQmLxN2VKa/dashboard, /admin/R7pQmLxN2VKa/users)
      const secretMatch = segments.find(s => {
        const norm = normalizeSecret(s);
        return norm === normalizeSecret(expectedCode) || norm === normalizeSecret(regularAdminCode);
      });

      if (secretMatch) {
        code = secretMatch;
      } else if (!code && segments[0] && adminModules.includes(segments[0].toLowerCase())) {
        // Direct authenticated admin module hit
        setAuthorized(true);
        return;
      } else if (!code) {
        const urlParams = new URLSearchParams(window.location.search);
        code = urlParams.get('route') || urlParams.get('key') || '';
      }
    }

    if (code && normalizeSecret(code) === normalizeSecret(regularAdminCode)) {
      setIsRegularAdmin(true);
      setAuthorized(true);
    } else if (code && normalizeSecret(code) === normalizeSecret(expectedCode)) {
      setAuthorized(true);
    } else {
      setAuthorized(false);
    }
  }, [paramSecret, expectedCode, regularAdminCode]);

  if (authorized === null) {
    return <PanelLoader message="Verifying access route…" />;
  }

  if (!authorized) {
    return (
      <main className="upzet-center-screen">
        <div style={{ textAlign: 'center', padding: '30px', maxWidth: '480px' }}>
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: '#fef2f2',
              color: '#ef4444',
              display: 'grid',
              placeItems: 'center',
              margin: '0 auto 20px',
            }}
          >
            <ShieldAlert size={32} />
          </div>
          <h1 style={{ fontSize: '24px', marginBottom: '8px', color: '#0f172a' }}>
            404 - Restricted Area
          </h1>
          <p style={{ color: '#64748b', fontSize: '14px', lineHeight: '1.6', marginBottom: '24px' }}>
            Access denied. The administrator portal requires an authorized 8-digit special access route.
          </p>
          <a
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: '#0f172a',
              color: '#ffffff',
              padding: '10px 20px',
              borderRadius: '8px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '13px',
            }}
          >
            <ArrowLeft size={16} />
            Return to Homepage
          </a>
        </div>
      </main>
    );
  }

  if (isClient) {
    return <ClientPanel />;
  }

  if (isRegularAdmin) {
    return <RegularAdminPanel />;
  }

  return <AdminPanel />;
}
