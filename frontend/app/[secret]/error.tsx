'use client';

import { useEffect, useState } from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { LogoutIcon } from '@/components/v1/skiper42';
import { clearAdminToken } from '@/lib/api';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [detailsVisible, setDetailsVisible] = useState(false);

  useEffect(() => {
    console.error('Admin Portal Error Boundary caught:', error);
  }, [error]);

  const handleClearSession = () => {
    clearAdminToken();
    if (typeof window !== 'undefined') {
      try {
        localStorage.clear();
        sessionStorage.clear();
        document.cookie = 'admin_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
        document.cookie = 'super_admin_impersonating=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax';
      } catch {}
      window.location.reload();
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0e1117',
        color: '#ffffff',
        padding: '24px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: '560px',
          width: '100%',
          textAlign: 'center',
          background: '#161b22',
          border: '1px solid #30363d',
          borderRadius: '16px',
          padding: '36px 28px',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4)',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'rgba(239, 68, 68, 0.15)',
            color: '#ef4444',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px',
          }}
        >
          <ShieldAlert size={32} />
        </div>

        <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 10px 0', color: '#f0f6fc' }}>
          Unable to Load Admin Portal
        </h2>

        <p style={{ fontSize: '13.5px', color: '#8b949e', margin: '0 0 20px 0', lineHeight: 1.6 }}>
          A temporary rendering error occurred while loading this view. You can reload or reset your active session.
        </p>

        {error?.message && (
          <div style={{ marginBottom: '20px', textAlign: 'left' }}>
            <button
              type="button"
              onClick={() => setDetailsVisible(!detailsVisible)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#58a6ff',
                fontSize: '12px',
                cursor: 'pointer',
                padding: 0,
                textDecoration: 'underline',
              }}
            >
              {detailsVisible ? 'Hide technical details' : 'Show technical details'}
            </button>
            {detailsVisible && (
              <pre
                style={{
                  marginTop: '8px',
                  background: 'rgba(0, 0, 0, 0.4)',
                  border: '1px solid #30363d',
                  borderRadius: '6px',
                  padding: '10px',
                  fontSize: '11.5px',
                  color: '#f87171',
                  overflowX: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                }}
              >
                {error.message}
              </pre>
            )}
          </div>
        )}

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: '#0d9488',
              color: '#ffffff',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '13.5px',
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
          >
            <RefreshCw size={15} />
            Try Again
          </button>

          <button
            type="button"
            onClick={handleClearSession}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              color: '#ef4444',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              padding: '10px 20px',
              borderRadius: '8px',
              fontWeight: 600,
              fontSize: '13.5px',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <LogoutIcon size={15} />
            Reset Session &amp; Login
          </button>
        </div>
      </div>
    </div>
  );
}
