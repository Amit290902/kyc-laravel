'use client';

import { Lock } from 'lucide-react';
import type { Admin } from '@/lib/types';

interface PermissionDeniedCardProps {
  title?: string;
  moduleName?: string;
  message?: string;
  admin?: Admin | null;
  onGoDashboard?: () => void;
  onRefresh?: () => void;
}

export default function PermissionDeniedCard({
  title,
  moduleName,
  message,
  onGoDashboard,
  onRefresh,
}: PermissionDeniedCardProps) {
  const displayTitle =
    title ||
    (moduleName ? `Access Restricted: ${moduleName}` : 'No Module Permissions Assigned');

  const displayMessage =
    message ||
    (moduleName
      ? `You currently do not have permission to access or manage "${moduleName}". Access to this module has not been granted by your administrator. If you believe this is an error or require access for your role, please contact the Super Administrator or the Worth Market Research Support Team.`
      : `Your administrator account currently does not have any active module permissions assigned. Please contact the Super Administrator or the Worth Market Research Support Team to activate access to your required modules.`);

  return (
    <div
      className="upzet-card permission-denied-box"
      style={{
        maxWidth: '820px',
        margin: '36px auto',
        padding: '48px 36px',
        textAlign: 'center',
        border: '1px solid var(--border-color, #e2e8f0)',
        borderRadius: '16px',
        background: 'var(--bg-card, #ffffff)',
        boxShadow: '0 4px 24px rgba(0, 0, 0, 0.04)',
      }}
    >
      {/* Circle Icon Badge */}
      <div
        style={{
          width: '76px',
          height: '76px',
          borderRadius: '50%',
          background: 'rgba(245, 158, 11, 0.12)',
          color: '#d97706',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 24px',
          boxShadow: '0 0 0 8px rgba(245, 158, 11, 0.05)',
        }}
      >
        <Lock size={38} strokeWidth={2.2} />
      </div>

      {/* Main Title */}
      <h2
        style={{
          fontSize: '22px',
          fontWeight: 700,
          marginBottom: '12px',
          color: 'var(--text-primary, #0f172a)',
          letterSpacing: '-0.02em',
        }}
      >
        {displayTitle}
      </h2>

      {/* Description */}
      <p
        style={{
          fontSize: '14.5px',
          color: 'var(--text-muted, #64748b)',
          lineHeight: 1.65,
          maxWidth: '580px',
          margin: '0 auto',
        }}
      >
        {displayMessage}
      </p>

      {/* Action Buttons */}
      {(onGoDashboard || onRefresh) && (
        <div
          style={{
            marginTop: '28px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          {onGoDashboard && (
            <button
              type="button"
              onClick={onGoDashboard}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 22px',
                borderRadius: '8px',
                background: '#059669',
                color: '#ffffff',
                fontSize: '14px',
                fontWeight: 600,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 2px 8px rgba(5, 150, 105, 0.25)',
                transition: 'all 0.15s ease',
              }}
            >
              <span>Return to Dashboard</span>
            </button>
          )}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 18px',
                borderRadius: '8px',
                background: 'transparent',
                color: 'var(--text-muted, #64748b)',
                fontSize: '14px',
                fontWeight: 600,
                border: '1px solid var(--border-color, #cbd5e1)',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              <span>Check Permissions</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
