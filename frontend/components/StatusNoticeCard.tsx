'use client';

import type { ReactNode } from 'react';
import { ArrowLeft, Lock, ShieldCheck, type LucideIcon } from 'lucide-react';

type NoticeTone = 'restricted' | 'pending' | 'danger';

interface StatusNoticeCardProps {
  title: string;
  highlight?: string;
  message: string;
  tone?: NoticeTone;
  icon?: LucideIcon;
  badge?: ReactNode;
  primaryAction?: { label: string; onClick: () => void; icon?: LucideIcon };
  secondaryAction?: { label: string; onClick: () => void; icon?: LucideIcon };
}

export default function StatusNoticeCard({
  title,
  highlight,
  message,
  tone = 'restricted',
  icon: Icon = Lock,
  badge,
  primaryAction,
  secondaryAction,
}: StatusNoticeCardProps) {
  const PrimaryIcon = primaryAction?.icon || ArrowLeft;
  const SecondaryIcon = secondaryAction?.icon || ShieldCheck;

  return (
    <section className={`status-notice-card status-notice-${tone}`} role="status">
      <div className="status-notice-art" aria-hidden="true">
        <span className="status-notice-orbit" />
        <span className="status-notice-dot status-notice-dot-one" />
        <span className="status-notice-dot status-notice-dot-two" />
        <span className="status-notice-icon-shape"><Icon size={50} strokeWidth={2.2} /></span>
      </div>

      <h2 className="status-notice-title">
        <span>{title}</span>
        {highlight && <span className="status-notice-highlight">{highlight}</span>}
      </h2>
      <p className="status-notice-message">{message}</p>
      {badge && <div className="status-notice-badge">{badge}</div>}

      {(primaryAction || secondaryAction) && (
        <div className="status-notice-actions">
          {primaryAction && (
            <button type="button" className="status-notice-primary" onClick={primaryAction.onClick}>
              <PrimaryIcon size={19} />
              <span>{primaryAction.label}</span>
            </button>
          )}
          {secondaryAction && (
            <button type="button" className="status-notice-secondary" onClick={secondaryAction.onClick}>
              <SecondaryIcon size={19} />
              <span>{secondaryAction.label}</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
