'use client';

import React, { useMemo, useState } from 'react';

/**
 * Smooth Cubic Bézier Spline Path Generator
 */
export function buildSmoothSpline(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = i > 0 ? pts[i - 1] : pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = i < pts.length - 2 ? pts[i + 2] : p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function buildSmoothArea(pts: { x: number; y: number }[], baseY: number): string {
  if (pts.length === 0) return '';
  const spline = buildSmoothSpline(pts);
  const first = pts[0];
  const last = pts[pts.length - 1];
  return `${spline} L ${last.x.toFixed(1)} ${baseY.toFixed(1)} L ${first.x.toFixed(1)} ${baseY.toFixed(1)} Z`;
}

export function calculateYScale(maxVal: number) {
  if (maxVal <= 5) {
    return {
      maxY: 5,
      ticks: [
        { ratio: 1.0, label: '5' },
        { ratio: 0.8, label: '4' },
        { ratio: 0.6, label: '3' },
        { ratio: 0.4, label: '2' },
        { ratio: 0.2, label: '1' },
        { ratio: 0.0, label: '0' },
      ],
    };
  }

  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const normalized = maxVal / magnitude;
  let niceNorm = 10;
  if (normalized <= 1.2) niceNorm = 1.2;
  else if (normalized <= 2) niceNorm = 2;
  else if (normalized <= 2.5) niceNorm = 2.5;
  else if (normalized <= 5) niceNorm = 5;
  else niceNorm = 10;

  const niceMax = niceNorm * magnitude;
  const tickCount = 5;
  const ticks = [];
  for (let i = tickCount; i >= 0; i--) {
    const val = (niceMax / tickCount) * i;
    ticks.push({
      ratio: i / tickCount,
      label: Number.isInteger(val) ? String(val) : val.toFixed(1),
    });
  }
  return { maxY: niceMax, ticks };
}

export interface WeeklyStatItem {
  day: string;
  count: number;
}

export interface ClientWeeklyAnalyticsChartProps {
  data: WeeklyStatItem[];
}

export default function ClientWeeklyAnalyticsChart({ data }: ClientWeeklyAnalyticsChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const svgWidth = 560;
  const svgHeight = 270;
  const padLeft = 42;
  const padRight = 20;
  const padTop = 16;
  const padBottom = 34;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;
  const baseY = padTop + chartH;

  const maxVal = useMemo(() => {
    let m = 0;
    data.forEach(d => {
      if (d.count > m) m = d.count;
    });
    return m;
  }, [data]);

  const { maxY, ticks } = useMemo(() => calculateYScale(maxVal), [maxVal]);

  const points = useMemo(() => {
    const N = data.length;
    if (N === 0) return [];
    return data.map((item, idx) => {
      const x = padLeft + (idx / Math.max(N - 1, 1)) * chartW;
      const y = baseY - (Math.min(item.count, maxY) / maxY) * chartH;
      return {
        x,
        y,
        item,
      };
    });
  }, [data, maxY, baseY, chartW, chartH, padLeft]);

  const msgPts = useMemo(() => points.map(p => ({ x: p.x, y: p.y })), [points]);
  const spline = useMemo(() => buildSmoothSpline(msgPts), [msgPts]);
  const area = useMemo(() => buildSmoothArea(msgPts, baseY), [msgPts, baseY]);

  const chartUid = 'client_weekly_messages';

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const scaleX = svgWidth / rect.width;
    const svgMouseX = mouseX * scaleX;

    if (svgMouseX < padLeft - 10 || svgMouseX > padLeft + chartW + 10) {
      setHoveredIdx(null);
      return;
    }

    const ratio = Math.max(0, Math.min(1, (svgMouseX - padLeft) / chartW));
    const closestIdx = Math.round(ratio * (data.length - 1));
    setHoveredIdx(closestIdx);
  };

  const hoveredPoint = hoveredIdx !== null && points[hoveredIdx] ? points[hoveredIdx] : null;

  return (
    <div className="dual-chart-card client-chart-card">
      <div className="dual-chart-header">
        <div className="dual-chart-title-group">
          <h3 className="dual-chart-title">Messages This Week</h3>
          <p className="dual-chart-subtitle">Day-wise message count</p>
        </div>
        <div className="dual-chart-live-badge">
          <span className="chart-live-dot" />
          <span>Live Tracking</span>
        </div>
      </div>

      <div className="dual-chart-legend">
        <div className="legend-item">
          <span className="legend-box client" />
          <span className="legend-text">Message Count</span>
        </div>
      </div>

      <div className="dual-chart-canvas-wrap">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="dual-chart-svg"
          preserveAspectRatio="none"
          onMouseMove={handleSvgMouseMove}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={`clientGrad_${chartUid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
            </linearGradient>
            <filter id={`glow_${chartUid}`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#10b981" floodOpacity="0.2" />
            </filter>
          </defs>

          {/* Grid lines and Y labels */}
          {ticks.map(tick => {
            const y = padTop + chartH * (1 - tick.ratio);
            return (
              <g key={tick.label}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={padLeft + chartW}
                  y2={y}
                  stroke="var(--border-color)"
                  strokeDasharray={tick.ratio === 0 ? undefined : '3 3'}
                  strokeOpacity={tick.ratio === 0 ? 0.9 : 0.55}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--text-muted)"
                  fontSize="10.5"
                  fontWeight="500"
                >
                  {tick.label}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          {area && (
            <path
              d={area}
              fill={`url(#clientGrad_${chartUid})`}
              className="chart-area-path"
            />
          )}

          {/* Smooth line */}
          {spline && (
            <path
              d={spline}
              fill="none"
              stroke="#10b981"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#glow_${chartUid})`}
              className="chart-line-path client"
            />
          )}

          {/* Data Points */}
          {points.map((p, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <g key={p.item.day}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 6 : 4}
                  fill="#ffffff"
                  stroke="#10b981"
                  strokeWidth={isHovered ? 3 : 2}
                  style={{ transition: 'all 0.15s ease' }}
                />
                {/* X Axis Label */}
                <text
                  x={p.x}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  fill={isHovered ? 'var(--text-main)' : 'var(--text-muted)'}
                  fontSize="11"
                  fontWeight={isHovered ? '700' : '500'}
                >
                  {p.item.day}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip */}
        {hoveredPoint && (
          <div
            className={`chart-hover-tooltip ${hoveredPoint.x > svgWidth / 2 ? 'tooltip-flip-left' : 'tooltip-flip-right'}`}
            style={{
              left: `${(hoveredPoint.x / svgWidth) * 100}%`,
              top: `${(hoveredPoint.y / svgHeight) * 100}%`,
            }}
          >
            <div className="tooltip-header">
              <span className="tooltip-slot-label">{hoveredPoint.item.day}</span>
              <span className="tooltip-badge">Messages</span>
            </div>
            <div className="tooltip-body">
              <div className="tooltip-row">
                <span className="tooltip-dot client" />
                <span className="tooltip-name">Received</span>
                <span className="tooltip-val green">{hoveredPoint.item.count}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
