'use client';

import { useMemo, useState, type MouseEvent } from 'react';

export interface BarRankingItem {
  rank?: number;
  service_id?: number | null;
  name: string;
  short_name?: string;
  category?: string;
  purchases: number;
  clients: number;
  revenue: number;
  formatted_revenue?: string;
}

export interface DualBarRankingChartProps {
  title: string;
  subtitle?: string;
  data: BarRankingItem[];
}

export default function DualBarRankingChart({
  title,
  subtitle,
  data,
}: DualBarRankingChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxPurchases = useMemo(() => {
    let m = 0;
    data.forEach(d => {
      if (d.purchases > m) m = d.purchases;
    });
    return Math.max(m, 1);
  }, [data]);

  const svgWidth = 560;
  const barHeight = 28;
  const barGap = 16;
  const padLeft = 140;
  const padRight = 75;
  const padTop = 18;
  const padBottom = 24;

  const contentHeight = Math.max(data.length * (barHeight + barGap), 80);
  const svgHeight = padTop + contentHeight + padBottom;
  const chartW = svgWidth - padLeft - padRight;

  const chartUid = useMemo(() => title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase(), [title]);

  if (data.length === 0) {
    return (
      <div className="dual-chart-card">
        <div className="dual-chart-header">
          <div className="dual-chart-title-group">
            <h3 className="dual-chart-title">{title}</h3>
            {subtitle && <p className="dual-chart-subtitle">{subtitle}</p>}
          </div>
        </div>
        <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-muted)' }}>
          <p style={{ margin: 0, fontSize: '13.5px' }}>No service purchase records available for this period.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dual-chart-card">
      <div className="dual-chart-header">
        <div className="dual-chart-title-group">
          <h3 className="dual-chart-title">{title}</h3>
          {subtitle && <p className="dual-chart-subtitle">{subtitle}</p>}
        </div>
        <div className="dual-chart-live-badge">
          <span className="chart-live-dot" />
          <span>Real-time Ranking</span>
        </div>
      </div>

      <div className="dual-chart-legend">
        <div className="legend-item">
          <span className="legend-box client" style={{ background: '#4F46E5' }} />
          <span className="legend-text">Purchases Count</span>
        </div>
        <div className="legend-item">
          <span className="legend-box message" style={{ background: '#10B981' }} />
          <span className="legend-text">Unique Clients</span>
        </div>
      </div>

      <div className="dual-chart-canvas-wrap" style={{ position: 'relative' }}>
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="dual-chart-svg"
          preserveAspectRatio="none"
          style={{ width: '100%', height: 'auto', minHeight: `${svgHeight}px` }}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={`barGrad_${chartUid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="1" />
            </linearGradient>
            <linearGradient id={`clientBarGrad_${chartUid}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="1" />
            </linearGradient>
            <filter id={`barGlow_${chartUid}`} x="-10%" y="-20%" width="120%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#4F46E5" floodOpacity="0.35" />
            </filter>
          </defs>

          {/* Grid vertical guidelines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const x = padLeft + chartW * ratio;
            const val = Math.round(maxPurchases * ratio);
            return (
              <g key={`grid-${ratio}`}>
                <line
                  x1={x}
                  y1={padTop}
                  x2={x}
                  y2={padTop + contentHeight}
                  stroke="var(--border-color)"
                  strokeDasharray="3 3"
                  strokeOpacity={0.5}
                />
                <text
                  x={x}
                  y={padTop + contentHeight + 14}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="10"
                  fontWeight="500"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Horizontal Service Bars */}
          {data.map((item, idx) => {
            const y = padTop + idx * (barHeight + barGap);
            const isHovered = hoveredIdx === idx;
            const purchaseWidth = Math.max(4, (item.purchases / maxPurchases) * chartW);
            const clientsWidth = Math.max(2, (item.clients / maxPurchases) * chartW);
            const displayName = item.short_name || (item.name.length > 17 ? item.name.slice(0, 16) + '...' : item.name);

            return (
              <g
                key={`bar-group-${idx}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                style={{ cursor: 'pointer' }}
              >
                {/* Background highlight on hover */}
                {isHovered && (
                  <rect
                    x={4}
                    y={y - 4}
                    width={svgWidth - 8}
                    height={barHeight + 8}
                    fill="var(--background-secondary)"
                    rx={6}
                    opacity={0.65}
                  />
                )}

                {/* Rank Badge / Label */}
                <text
                  x={padLeft - 10}
                  y={y + 18}
                  textAnchor="end"
                  fill={isHovered ? 'var(--text-primary)' : 'var(--text-secondary)'}
                  fontSize="11.5"
                  fontWeight={isHovered ? '600' : '500'}
                >
                  {item.rank ? `#${item.rank} ` : ''}{displayName}
                </text>

                {/* Primary Purchases Bar */}
                <rect
                  x={padLeft}
                  y={y + 2}
                  width={purchaseWidth}
                  height={15}
                  rx={4}
                  fill={`url(#barGrad_${chartUid})`}
                  filter={isHovered ? `url(#barGlow_${chartUid})` : undefined}
                />

                {/* Secondary Clients Bar (thin line beneath) */}
                <rect
                  x={padLeft}
                  y={y + 19}
                  width={clientsWidth}
                  height={5}
                  rx={2}
                  fill={`url(#clientBarGrad_${chartUid})`}
                />

                {/* Value Label beside bar */}
                <text
                  x={padLeft + purchaseWidth + 8}
                  y={y + 14}
                  textAnchor="start"
                  fill="var(--text-primary)"
                  fontSize="11"
                  fontWeight="600"
                >
                  {item.purchases} {item.purchases === 1 ? 'sale' : 'sales'}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip */}
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div
            style={{
              position: 'absolute',
              top: `${Math.min(padTop + hoveredIdx * (barHeight + barGap) + 40, svgHeight - 80)}px`,
              right: '20px',
              backgroundColor: 'var(--card-bg, #1e293b)',
              color: 'var(--text-primary, #ffffff)',
              border: '1px solid var(--border-color, #334155)',
              borderRadius: '8px',
              padding: '10px 14px',
              boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)',
              fontSize: '12px',
              zIndex: 10,
              pointerEvents: 'none',
              minWidth: '190px',
            }}
          >
            <div style={{ fontWeight: '600', marginBottom: '6px', fontSize: '13px', color: '#60a5fa' }}>
              {data[hoveredIdx].name}
            </div>
            {data[hoveredIdx].category && (
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '6px' }}>
                Category: {data[hoveredIdx].category}
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', marginBottom: '3px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Purchases:</span>
              <strong style={{ color: '#818cf8' }}>{data[hoveredIdx].purchases}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', marginBottom: '3px' }}>
              <span style={{ color: 'var(--text-secondary)' }}>Unique Clients:</span>
              <strong style={{ color: '#34d399' }}>{data[hoveredIdx].clients}</strong>
            </div>
            {data[hoveredIdx].revenue > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', marginTop: '4px', paddingTop: '4px', borderTop: '1px dashed var(--border-color)' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Total Revenue:</span>
                <strong style={{ color: '#fbbf24' }}>
                  {data[hoveredIdx].formatted_revenue || `₹${data[hoveredIdx].revenue.toLocaleString()}`}
                </strong>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
