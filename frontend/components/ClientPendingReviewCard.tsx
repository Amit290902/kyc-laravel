'use client';

import React from 'react';
import { Lock } from 'lucide-react';

interface ClientPendingReviewCardProps {
  user?: any;
  onViewProfile?: () => void;
}

export default function ClientPendingReviewCard({ user, onViewProfile }: ClientPendingReviewCardProps = {}) {
  return (
    <div className="upzet-users-view">
      <div
        className="upzet-card"
        style={{
          maxWidth: '820px',
          margin: '30px auto',
          padding: '48px 36px',
          textAlign: 'center',
          border: '1px solid #fde68a',
        }}
      >
        <div
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '50%',
            background: 'rgba(245, 158, 11, 0.12)',
            color: '#d97706',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 22px',
          }}
        >
          <Lock size={38} />
        </div>

        <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
          Your Document Verification is Under Review
        </h2>

        <p
          style={{
            fontSize: '14px',
            color: 'var(--text-muted)',
            lineHeight: 1.65,
            maxWidth: '580px',
            margin: '0 auto',
          }}
        >
          Advisory bulletins, market recommendations, and direct communication feeds are locked while your identity documents are undergoing compliance review.
        </p>
      </div>
    </div>
  );
}
