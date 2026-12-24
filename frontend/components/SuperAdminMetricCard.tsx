'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export interface SuperAdminMetricCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon: LucideIcon;
  theme?:
    | 'theme-indigo'
    | 'theme-cyan'
    | 'theme-emerald'
    | 'theme-light-yellow'
    | 'theme-light-red'
    | 'theme-purple'
    | string;
  change?: number;
  onClick?: () => void;
  active?: boolean;
  title?: string;
}

export function SuperAdminMetricCard({
  label,
  value,
  detail,
  icon: Icon,
  theme = 'theme-indigo',
  change,
  onClick,
  active,
  title,
}: SuperAdminMetricCardProps) {
  return (
    <button
      type="button"
      className={`upzet-metric-card ${theme} crm-dashboard-metric ${active ? 'active' : ''}`}
      onClick={onClick}
      title={title}
      style={{
        cursor: onClick ? 'pointer' : 'default',
        textAlign: 'left',
        width: '100%',
      }}
    >
      <div className="metric-card-top">
        <div className="metric-card-icon">
          <Icon size={21} />
        </div>
        <div className="metric-card-arrow" aria-hidden="true">
          <ArrowUpRight size={16} />
        </div>
      </div>
      <div className="metric-card-body">
        <span className="metric-card-label">{label}</span>
        <strong className="metric-card-value">
          {typeof value === 'number' ? value.toLocaleString('en-IN') : value}
        </strong>
        {change !== undefined ? (
          <span className={`crm-change-badge ${change >= 0 ? 'positive' : 'negative'}`}>
            {change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
            {Math.abs(change)}% vs previous period
          </span>
        ) : detail ? (
          <span className="metric-card-subtext">{detail}</span>
        ) : null}
      </div>
    </button>
  );
}

export function SuperAdminMetricGrid({
  children,
  columns,
}: {
  children: React.ReactNode;
  columns?: number;
}) {
  return (
    <div className="crm-super-dashboard" style={{ marginBottom: '24px', width: '100%' }}>
      <div
        className="crm-dashboard-kpi-grid"
        style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
      >
        {children}
      </div>
    </div>
  );
}

export default SuperAdminMetricCard;
