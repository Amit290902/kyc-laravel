'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { LogoutIcon } from '@/components/v1/skiper42';
import { clearClientToken } from '@/lib/clientApi';

export default function ClientError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [detailsVisible, setDetailsVisible] = useState(true);

  useEffect(() => {
    console.error('Client Portal Error Boundary caught:', error);
  }, [error]);

  const handleClearSession = () => {
    clearClientToken();
    if (typeof window !== 'undefined') {
      try {
        localStorage.clear();
        sessionStorage.clear();
      } catch {}
      window.location.href = '/client/login';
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
          <AlertTriangle size={32} />
        </div>

        <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 10px 0', color: '#f0f6fc' }}>
          Unable to Load Client Portal
        </h2>

        <p style={{ fontSize: '13.5px', color: '#8b949e', margin: '0 0 16px 0', lineHeight: 1.6 }}>
          An unexpected render issue occurred. You can retry or reset session.
        </p>

        {/* Display Error Message for Quick Debugging */}
        <div
          style={{
            background: 'rgba(239, 68, 68, 0.08)',
            border: '1px solid rgba(239, 68, 68, 0.25)',
            borderRadius: '8px',
            padding: '12px 14px',
            textAlign: 'left',
            marginBottom: '20px',
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: 600, color: '#f87171', marginBottom: '4px' }}>
            Error Details:
          </div>
          <code
            style={{
              fontSize: '12.5px',
              color: '#fca5a5',
              wordBreak: 'break-word',
              display: 'block',
              fontFamily: 'Consolas, monospace',
            }}
          >
            {error?.message || String(error)}
          </code>

          {error?.stack && detailsVisible && (
            <pre
              style={{
                marginTop: '10px',
                fontSize: '11px',
                color: '#94a3b8',
                maxHeight: '120px',
                overflow: 'auto',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-all',
                background: '#0d1117',
                padding: '8px',
                borderRadius: '4px',
              }}
            >
              {error.stack}
            </pre>
          )}
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              fontSize: '13.5px',
              fontWeight: 600,
              background: '#238636',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <RefreshCw size={15} />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            onClick={handleClearSession}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              fontSize: '13.5px',
              fontWeight: 600,
              background: '#dc2626',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            <LogoutIcon size={15} />
            <span>Reset & Login</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.location.href = '/client/login';
              }
            }}
            style={{
              padding: '10px 20px',
              fontSize: '13.5px',
              fontWeight: 600,
              background: '#21262d',
              color: '#c9d1d9',
              border: '1px solid #30363d',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            Go to Login
          </button>
        </div>
      </div>
    </div>
  );
}
