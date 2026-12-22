'use client';

import { useMemo, useState, type MouseEvent } from 'react';

export interface DualChartDataPoint {
  [key: string]: any;
  clients: number;
  messages: number;
}

export interface DualAnalyticsChartProps {
  title: string;
  subtitle?: string;
  data: DualChartDataPoint[];
  xKey: string;
  isHourly?: boolean;
}

function buildSmoothSpline(pts: { x: number; y: number }[]): string {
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

function buildSmoothArea(pts: { x: number; y: number }[], baseY: number): string {
  if (pts.length === 0) return '';
  const spline = buildSmoothSpline(pts);
  const first = pts[0];
  const last = pts[pts.length - 1];
  return `${spline} L ${last.x.toFixed(1)} ${baseY.toFixed(1)} L ${first.x.toFixed(1)} ${baseY.toFixed(1)} Z`;
}

function calculateYScale(maxVal: number) {
  if (maxVal <= 1) {
    return {
      maxY: 1,
      ticks: [
        { ratio: 1.0, label: '1.0' },
        { ratio: 0.8, label: '0.8' },
        { ratio: 0.6, label: '0.6' },
        { ratio: 0.4, label: '0.4' },
        { ratio: 0.2, label: '0.2' },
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

export default function DualAnalyticsChart({
  title,
  subtitle,
  data,
  xKey,
  isHourly = false,
}: DualAnalyticsChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const svgWidth = 560;
  const svgHeight = 270;
  const padLeft = 42;
  const padRight = 20;
  const padTop = 16;
  const padBottom = isHourly ? 48 : 34;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;
  const baseY = padTop + chartH;

  const maxVal = useMemo(() => {
    let m = 0;
    data.forEach(d => {
      if (d.clients > m) m = d.clients;
      if (d.messages > m) m = d.messages;
    });
    return m;
  }, [data]);

  const { maxY, ticks } = useMemo(() => calculateYScale(maxVal), [maxVal]);

  const points = useMemo(() => {
    const N = data.length;
    if (N === 0) return [];
    return data.map((item, idx) => {
      const x = padLeft + (idx / Math.max(N - 1, 1)) * chartW;
      const yClient = baseY - (Math.min(item.clients, maxY) / maxY) * chartH;
      const yMsg = baseY - (Math.min(item.messages, maxY) / maxY) * chartH;
      return {
        x,
        yClient,
        yMsg,
        item,
      };
    });
  }, [data, maxY, baseY, chartW, chartH, padLeft]);

  const clientPts = useMemo(() => points.map(p => ({ x: p.x, y: p.yClient })), [points]);
  const msgPts = useMemo(() => points.map(p => ({ x: p.x, y: p.yMsg })), [points]);

  const clientSpline = useMemo(() => buildSmoothSpline(clientPts), [clientPts]);
  const clientArea = useMemo(() => buildSmoothArea(clientPts, baseY), [clientPts, baseY]);

  const msgSpline = useMemo(() => buildSmoothSpline(msgPts), [msgPts]);
  const msgArea = useMemo(() => buildSmoothArea(msgPts, baseY), [msgPts, baseY]);

  const chartUid = useMemo(() => title.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase(), [title]);

  const handleSvgMouseMove = (e: MouseEvent<SVGSVGElement>) => {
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
    <div className="dual-chart-card">
      <div className="dual-chart-header">
        <div className="dual-chart-title-group">
          <h3 className="dual-chart-title">{title}</h3>
          {subtitle && <p className="dual-chart-subtitle">{subtitle}</p>}
        </div>
        <div className="dual-chart-live-badge">
          <span className="chart-live-dot" />
          <span>Live Tracking</span>
        </div>
      </div>

      <div className="dual-chart-legend">
        <div className="legend-item">
          <span className="legend-box client" />
          <span className="legend-text">Client Count</span>
        </div>
        <div className="legend-item">
          <span className="legend-box message" />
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
            <linearGradient id={`msgGrad_${chartUid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.0" />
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

          {/* X Axis Baseline */}
          <line
            x1={padLeft}
            y1={baseY}
            x2={padLeft + chartW}
            y2={baseY}
            stroke="var(--border-color)"
            strokeWidth={1}
          />

          {/* X Axis Ticks & Labels */}
          {points.map((p, idx) => (
            <g key={`xtick-${idx}`}>
              <line
                x1={p.x}
                y1={baseY}
                x2={p.x}
                y2={baseY + 4}
                stroke="var(--border-color)"
                strokeWidth={1}
              />
              {isHourly ? (
                <text
                  x={p.x}
                  y={baseY + 14}
                  textAnchor="end"
                  transform={`rotate(-40, ${p.x}, ${baseY + 14})`}
                  fill="var(--text-muted)"
                  fontSize="9.5"
                  fontWeight="500"
                >
                  {p.item[xKey]}
                </text>
              ) : (
                <text
                  x={p.x}
                  y={baseY + 16}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  fontSize="10.5"
                  fontWeight="500"
                >
                  {p.item[xKey]}
                </text>
              )}
            </g>
          ))}

          {/* Message Area & Spline Line (Amber) */}
          {msgArea && <path d={msgArea} fill={`url(#msgGrad_${chartUid})`} />}
          {msgSpline && (
            <path
              d={msgSpline}
              fill="none"
              stroke="#f59e0b"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Client Area & Spline Line (Emerald Green) */}
          {clientArea && <path d={clientArea} fill={`url(#clientGrad_${chartUid})`} />}
          {clientSpline && (
            <path
              d={clientSpline}
              fill="none"
              stroke="#10b981"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#glow_${chartUid})`}
            />
          )}

          {/* Hover Crosshair & Dots */}
          {hoveredPoint && (
            <g className="chart-hover-elements">
              {/* Vertical Guide Line */}
              <line
                x1={hoveredPoint.x}
                y1={padTop}
                x2={hoveredPoint.x}
                y2={baseY}
                stroke="var(--border-color)"
                strokeWidth={1.5}
                strokeDasharray="3 3"
                opacity={0.85}
              />

              {/* Message Point (Amber) */}
              <circle
                cx={hoveredPoint.x}
                cy={hoveredPoint.yMsg}
                r={8}
                fill="none"
                stroke="#f59e0b"
                strokeWidth={2}
                opacity={0.35}
              />
              <circle
                cx={hoveredPoint.x}
                cy={hoveredPoint.yMsg}
                r={4.5}
                fill="#f59e0b"
                stroke="var(--bg-card)"
                strokeWidth={2}
              />

              {/* Client Point (Green) */}
              <circle
                cx={hoveredPoint.x}
                cy={hoveredPoint.yClient}
                r={8}
                fill="none"
                stroke="#10b981"
                strokeWidth={2}
                opacity={0.35}
              />
              <circle
                cx={hoveredPoint.x}
                cy={hoveredPoint.yClient}
                r={4.5}
                fill="#10b981"
                stroke="var(--bg-card)"
                strokeWidth={2}
              />
            </g>
          )}

          {/* Interactive Dots for non-hovered points */}
          {points.map((p, idx) => (
            <g key={`dots-${idx}`}>
              {/* Client dot */}
              <circle
                cx={p.x}
                cy={p.yClient}
                r={hoveredIdx === idx ? 5 : 3.5}
                fill="#10b981"
                stroke="var(--bg-card)"
                strokeWidth={1.5}
                style={{ transition: 'all 0.15s ease' }}
              />
              {/* Message dot */}
              <circle
                cx={p.x}
                cy={p.yMsg}
                r={hoveredIdx === idx ? 5 : 3.5}
                fill="#f59e0b"
                stroke="var(--bg-card)"
                strokeWidth={1.5}
                style={{ transition: 'all 0.15s ease' }}
              />
            </g>
          ))}
        </svg>

        {/* Floating Pro Hover Tooltip */}
        {hoveredPoint && (
          <div
            className={`chart-hover-tooltip ${hoveredIdx !== null && hoveredIdx > data.length / 2 ? 'tooltip-flip-left' : 'tooltip-flip-right'}`}
            style={{
              left: `${(hoveredPoint.x / svgWidth) * 100}%`,
              top: `${(Math.min(hoveredPoint.yClient, hoveredPoint.yMsg) / svgHeight) * 100}%`,
            }}
          >
            <div className="tooltip-header">
              <span className="tooltip-slot-label">{hoveredPoint.item[xKey]}</span>
              <span className="tooltip-badge">Stats</span>
            </div>
            <div className="tooltip-body">
              <div className="tooltip-row">
                <span className="tooltip-dot client" />
                <span className="tooltip-name">Client Count:</span>
                <strong className="tooltip-val green">{hoveredPoint.item.clients.toLocaleString()}</strong>
              </div>
              <div className="tooltip-row">
                <span className="tooltip-dot message" />
                <span className="tooltip-name">Message Count:</span>
                <strong className="tooltip-val amber">{hoveredPoint.item.messages.toLocaleString()}</strong>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
