@php
    $isKycApproved = $kyc && $kyc->verification_status === 'verified';
    $isKycPending = $kyc && $kyc->verification_status === 'pending';
    $isKycRejected = $kyc && $kyc->verification_status === 'rejected';

    $kycPercent = $isKycApproved ? 100 : ($isKycPending ? 50 : ($isKycRejected ? 15 : 0));
    $kycStatusTitle = $isKycApproved ? 'Verified' : ($isKycPending ? 'Under Review' : ($isKycRejected ? 'Action Req' : 'Not Done'));
    $kycStatusSubtitle = $isKycApproved ? 'SEBI Verified' : ($isKycPending ? 'Verification In Review' : ($isKycRejected ? 'Documents Rejected' : 'Pending Submission'));

    $weeklyStats = [
        ['day' => 'Mon', 'count' => 2],
        ['day' => 'Tue', 'count' => 5],
        ['day' => 'Wed', 'count' => 3],
        ['day' => 'Thu', 'count' => 8],
        ['day' => 'Fri', 'count' => 4],
        ['day' => 'Sat', 'count' => 2],
        ['day' => 'Sun', 'count' => 1],
    ];

    $recentMsgs = [
        [
            'subject' => 'Market Outlook – Nifty & Bank Nifty',
            'preview' => 'Positive momentum likely to continue in the short term...',
            'date' => '28 Sep 2026 • 11:20 AM',
        ],
        [
            'subject' => 'Equity Research Call – Midcap Opportunities',
            'preview' => 'We are bullish on select midcap stocks for Q4 2026...',
            'date' => '27 Sep 2026 • 04:35 PM',
        ],
        [
            'subject' => 'Compliance Update – SEBI Guidelines',
            'preview' => 'New margin rules effective from next week. Please review...',
            'date' => '26 Sep 2026 • 10:15 AM',
        ],
    ];
@endphp

<x-layouts.app
    title="Worth Market Research"
    description="Overview of your research messages and account activity."
>
    <section class="section" style="padding-top: 120px; padding-bottom: 80px; background: #f8fafc; min-height: 85vh;">
        <div class="wrap" style="max-width: 1280px; margin: 0 auto; padding: 0 20px;">
            {{-- Breadcrumb Header Row --}}
            <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 16px; margin-bottom: 28px;">
                <div>
                    <h1 style="font-size: 26px; font-weight: 800; color: #0f172a; margin: 0; letter-spacing: -0.02em;">
                        Client Dashboard
                    </h1>
                    <p style="margin: 6px 0 0; font-size: 14px; color: #64748b;">
                        Welcome back, {{ $user->name }} • Overview of your research messages and account activity.
                    </p>
                </div>
                <div style="font-size: 13px; color: #64748b; display: flex; align-items: center; gap: 6px;">
                    <span>Worth Market</span>
                    <span>/</span>
                    <span>Client Portal</span>
                    <span>/</span>
                    <strong style="color: #0f172a;">Dashboard</strong>
                </div>
            </div>

            {{-- Top Metrics Row (2 Cards) --}}
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px; margin-bottom: 24px;">
                {{-- Card 1: KYC Status Card --}}
                <div style="padding: 24px 28px; border-radius: 16px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 20px;">
                        {{-- Circular Gauge --}}
                        <div style="width: 68px; height: 68px; position: relative; flex-shrink: 0;">
                            <svg viewBox="0 0 36 36" style="width: 100%; height: 100%; transform: rotate(-90deg);">
                                <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(16, 185, 129, 0.12)" stroke-width="3.2"></circle>
                                <circle cx="18" cy="18" r="15.5" fill="none" stroke="{{ $isKycApproved ? '#10b981' : ($isKycPending ? '#f59e0b' : '#ef4444') }}" stroke-width="3.2" stroke-dasharray="97.4" stroke-dashoffset="{{ 97.4 - (97.4 * $kycPercent) / 100 }}" stroke-linecap="round"></circle>
                            </svg>
                            <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 14.5px; font-weight: 800; color: #0f172a;">
                                {{ $kycPercent }}%
                            </div>
                        </div>

                        <div>
                            <span style="font-size: 13px; color: #64748b; font-weight: 500; display: block; margin-bottom: 4px;">
                                SEBI Regulatory KYC Status
                            </span>
                            <h3 style="font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 4px 0; letter-spacing: -0.02em;">
                                {{ $kycStatusTitle }}
                            </h3>
                            <span style="font-size: 13px; font-weight: 600; color: {{ $isKycApproved ? '#10b981' : ($isKycPending ? '#f59e0b' : '#ef4444') }};">
                                {{ $kycStatusSubtitle }}
                            </span>
                        </div>
                    </div>

                    {{-- Shield Icon Badge --}}
                    <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(16, 185, 129, 0.12); color: #10b981; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(16, 185, 129, 0.25);">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                            <path d="m9 12 2 2 4-4"></path>
                        </svg>
                    </div>
                </div>

                @if ($isKycApproved)
                {{-- Card 2: Total Messages Card --}}
                <div style="padding: 24px 28px; border-radius: 16px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; align-items: center; justify-content: space-between;">
                    <div style="display: flex; align-items: center; gap: 20px;">
                        {{-- Circular Gauge --}}
                        <div style="width: 68px; height: 68px; position: relative; flex-shrink: 0;">
                            <svg viewBox="0 0 36 36" style="width: 100%; height: 100%; transform: rotate(-90deg);">
                                <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgba(59, 130, 246, 0.12)" stroke-width="3.2"></circle>
                                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#3b82f6" stroke-width="3.2" stroke-dasharray="97.4" stroke-dashoffset="24.35" stroke-linecap="round"></circle>
                            </svg>
                            <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 800; color: #0f172a;">
                                8
                            </div>
                        </div>

                        <div>
                            <span style="font-size: 13px; color: #64748b; font-weight: 500; display: block; margin-bottom: 4px;">
                                Total Messages
                            </span>
                            <h3 style="font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 4px 0; letter-spacing: -0.02em;">
                                8 Messages
                            </h3>
                            <span style="font-size: 13px; color: #64748b; font-weight: 500;">
                                From Research Desk
                            </span>
                        </div>
                    </div>

                    {{-- Message Icon Badge --}}
                    <div style="width: 48px; height: 48px; border-radius: 50%; background: rgba(59, 130, 246, 0.12); color: #3b82f6; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(59, 130, 246, 0.25);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                    </div>
                </div>
                @endif
            </div>

            @if ($isKycPending || !$isKycApproved)
                {{-- Under Review Regulatory Compliance Card --}}
                <div style="background: #ffffff; border: 1px solid #fde68a; border-radius: 16px; padding: 48px 36px; text-align: center; max-width: 820px; margin: 30px auto; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.04);">
                    <div style="width: 72px; height: 72px; border-radius: 50%; background: rgba(245, 158, 11, 0.12); color: #d97706; display: flex; align-items: center; justify-content: center; margin: 0 auto 22px;">
                        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                        </svg>
                    </div>

                    <h2 style="font-size: 24px; font-weight: 700; margin-bottom: 12px; color: #0f172a;">
                        Your Document Verification is Under Review
                    </h2>

                    <p style="font-size: 14px; color: #64748b; line-height: 1.65; max-width: 580px; margin: 0 auto;">
                        Advisory bulletins, market recommendations, and direct communication feeds are locked while your identity documents are undergoing compliance review.
                    </p>
                </div>
            @else
            {{-- Main 2-Column Grid --}}
            <div style="display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); gap: 24px;">
                @php
                    $svgWidth = 560;
                    $svgHeight = 270;
                    $padLeft = 42;
                    $padRight = 20;
                    $padTop = 16;
                    $padBottom = 34;
                    $chartW = $svgWidth - $padLeft - $padRight;
                    $chartH = $svgHeight - $padTop - $padBottom;
                    $baseY = $padTop + $chartH;

                    $maxVal = 0;
                    foreach ($weeklyStats as $ws) {
                        if ($ws['count'] > $maxVal) {
                            $maxVal = $ws['count'];
                        }
                    }

                    if ($maxVal <= 5) {
                        $niceMax = 5;
                    } else {
                        $magnitude = pow(10, floor(log10($maxVal)));
                        $normalized = $maxVal / $magnitude;
                        if ($normalized <= 1.2) $niceNorm = 1.2;
                        elseif ($normalized <= 2) $niceNorm = 2;
                        elseif ($normalized <= 2.5) $niceNorm = 2.5;
                        elseif ($normalized <= 5) $niceNorm = 5;
                        else $niceNorm = 10;
                        $niceMax = $niceNorm * $magnitude;
                    }

                    $ticks = [];
                    for ($i = 5; $i >= 0; $i--) {
                        $val = ($niceMax / 5) * $i;
                        $ticks[] = [
                            'ratio' => $i / 5,
                            'label' => (string) (floor($val) == $val ? (int)$val : number_format($val, 1)),
                        ];
                    }

                    $nPoints = count($weeklyStats);
                    $chartPoints = [];
                    foreach ($weeklyStats as $idx => $ws) {
                        $x = $padLeft + ($idx / max($nPoints - 1, 1)) * $chartW;
                        $y = $baseY - (min($ws['count'], $niceMax) / $niceMax) * $chartH;
                        $chartPoints[] = [
                            'x' => round($x, 1),
                            'y' => round($y, 1),
                            'day' => $ws['day'],
                            'count' => $ws['count'],
                        ];
                    }

                    $splinePath = '';
                    if (count($chartPoints) > 0) {
                        $splinePath = 'M ' . $chartPoints[0]['x'] . ' ' . $chartPoints[0]['y'];
                        for ($i = 0; $i < count($chartPoints) - 1; $i++) {
                            $p0 = $i > 0 ? $chartPoints[$i - 1] : $chartPoints[$i];
                            $p1 = $chartPoints[$i];
                            $p2 = $chartPoints[$i + 1];
                            $p3 = $i < count($chartPoints) - 2 ? $chartPoints[$i + 2] : $p2;
                            $cp1x = round($p1['x'] + ($p2['x'] - $p0['x']) / 6, 1);
                            $cp1y = round($p1['y'] + ($p2['y'] - $p0['y']) / 6, 1);
                            $cp2x = round($p2['x'] - ($p3['x'] - $p1['x']) / 6, 1);
                            $cp2y = round($p2['y'] - ($p3['y'] - $p1['y']) / 6, 1);
                            $splinePath .= " C {$cp1x} {$cp1y}, {$cp2x} {$cp2y}, " . $p2['x'] . ' ' . $p2['y'];
                        }
                    }
                    $lastP = end($chartPoints);
                    $firstP = reset($chartPoints);
                    $areaPath = $splinePath ? ($splinePath . " L {$lastP['x']} {$baseY} L {$firstP['x']} {$baseY} Z") : '';
                @endphp

                {{-- Left: Messages This Week (Area Spline Chart matching Admin Panel) --}}
                <div class="dual-chart-card client-chart-card">
                    <div class="dual-chart-header">
                        <div class="dual-chart-title-group">
                            <h3 class="dual-chart-title">Messages This Week</h3>
                            <p class="dual-chart-subtitle">Day-wise message count</p>
                        </div>
                        <div class="dual-chart-live-badge">
                            <span class="chart-live-dot"></span>
                            <span>Live Tracking</span>
                        </div>
                    </div>

                    <div class="dual-chart-legend">
                        <div class="legend-item">
                            <span class="legend-box client"></span>
                            <span class="legend-text">Message Count</span>
                        </div>
                    </div>

                    <div class="dual-chart-canvas-wrap" id="bladeChartWrap">
                        <svg viewBox="0 0 560 270" class="dual-chart-svg" preserveAspectRatio="none" id="bladeChartSvg">
                            <defs>
                                <linearGradient id="clientGrad_weekly_blade" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="#10b981" stop-opacity="0.25" />
                                    <stop offset="100%" stop-color="#10b981" stop-opacity="0.0" />
                                </linearGradient>
                                <filter id="glow_weekly_blade" x="-20%" y="-20%" width="140%" height="140%">
                                    <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#10b981" flood-opacity="0.2" />
                                </filter>
                            </defs>

                            {{-- Grid lines and Y labels --}}
                            @foreach ($ticks as $tick)
                                @php $y = $padTop + $chartH * (1 - $tick['ratio']); @endphp
                                <g>
                                    <line x1="{{ $padLeft }}" y1="{{ $y }}" x2="{{ $padLeft + $chartW }}" y2="{{ $y }}" stroke="#e2e8f0" stroke-dasharray="{{ $tick['ratio'] == 0 ? '' : '3 3' }}" stroke-opacity="{{ $tick['ratio'] == 0 ? '0.9' : '0.55' }}" />
                                    <text x="{{ $padLeft - 8 }}" y="{{ $y + 4 }}" text-anchor="end" fill="#94a3b8" font-size="10.5" font-weight="500">
                                        {{ $tick['label'] }}
                                    </text>
                                </g>
                            @endforeach

                            {{-- X Axis Baseline --}}
                            <line x1="{{ $padLeft }}" y1="{{ $baseY }}" x2="{{ $padLeft + $chartW }}" y2="{{ $baseY }}" stroke="#e2e8f0" stroke-width="1" />

                            {{-- X Axis Ticks & Labels --}}
                            @foreach ($chartPoints as $p)
                                <g>
                                    <line x1="{{ $p['x'] }}" y1="{{ $baseY }}" x2="{{ $p['x'] }}" y2="{{ $baseY + 4 }}" stroke="#e2e8f0" stroke-width="1" />
                                    <text x="{{ $p['x'] }}" y="{{ $baseY + 16 }}" text-anchor="middle" fill="#94a3b8" font-size="10.5" font-weight="500">
                                        {{ $p['day'] }}
                                    </text>
                                </g>
                            @endforeach

                            {{-- Area & Spline Line --}}
                            @if ($areaPath)
                                <path d="{{ $areaPath }}" fill="url(#clientGrad_weekly_blade)" />
                            @endif
                            @if ($splinePath)
                                <path d="{{ $splinePath }}" fill="none" stroke="#10b981" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow_weekly_blade)" />
                            @endif

                            {{-- Hover Crosshair & Dots --}}
                            <g id="bladeHoverGuide" style="display: none;">
                                <line id="bladeGuideLine" x1="0" y1="{{ $padTop }}" x2="0" y2="{{ $baseY }}" stroke="#cbd5e1" stroke-width="1.5" stroke-dasharray="3 3" opacity="0.85" />
                                <circle id="bladeHoverHalo" cx="0" cy="0" r="8" fill="none" stroke="#10b981" stroke-width="2" opacity="0.35" />
                                <circle id="bladeHoverDot" cx="0" cy="0" r="4.5" fill="#10b981" stroke="#ffffff" stroke-width="2" />
                            </g>

                            {{-- Interactive Dots for all points --}}
                            @foreach ($chartPoints as $p)
                                <circle cx="{{ $p['x'] }}" cy="{{ $p['y'] }}" r="3.5" fill="#10b981" stroke="#ffffff" stroke-width="1.5" style="transition: all 0.15s ease;" />
                            @endforeach
                        </svg>

                        {{-- Floating Pro Hover Tooltip --}}
                        <div id="bladeChartTooltip" class="chart-hover-tooltip" style="display: none;">
                            <div class="tooltip-header">
                                <span class="tooltip-slot-label" id="bladeTooltipDay">Mon</span>
                                <span class="tooltip-badge">Stats</span>
                            </div>
                            <div class="tooltip-body">
                                <div class="tooltip-row">
                                    <span class="tooltip-dot client"></span>
                                    <span class="tooltip-name">Message Count:</span>
                                    <strong class="tooltip-val green" id="bladeTooltipVal">0</strong>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {{-- Right: Recent Messages --}}
                <div style="padding: 24px 28px; border-radius: 16px; background: #ffffff; border: 1px solid #e2e8f0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04); display: flex; flex-direction: column;">
                    <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px;">
                        <h3 style="font-size: 18px; font-weight: 800; color: #0f172a; margin: 0;">
                            Recent Messages
                        </h3>
                        <a href="/client" style="color: #2563eb; font-size: 13px; font-weight: 700; text-decoration: none;">
                            View All
                        </a>
                    </div>

                    <div style="display: flex; flex-direction: column; gap: 12px;">
                        @foreach ($recentMsgs as $msg)
                            <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px 18px; transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);">
                                <strong style="font-size: 14.5px; font-weight: 700; color: #0f172a; display: block; margin-bottom: 5px; letter-spacing: -0.01em;">
                                    {{ $msg['subject'] }}
                                </strong>
                                <p style="font-size: 13px; color: #64748b; margin: 0 0 10px 0; line-height: 1.5;">
                                    {{ $msg['preview'] }}
                                </p>
                                <span style="font-size: 12px; color: #94a3b8; font-weight: 500; display: flex; align-items: center; gap: 6px;">
                                    {{ $msg['date'] }}
                                </span>
                            </div>
                        @endforeach
                    </div>
                </div>
            </div>
            @endif
        </div>
    </section>
</x-layouts.app>

@push('styles')
<style>
.dual-chart-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 24px 28px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
  position: relative;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}
.dual-chart-card:hover {
  border-color: rgba(16, 185, 129, 0.3);
  box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.06);
}
.dual-chart-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
.dual-chart-title {
  font-size: 18px;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.2px;
  margin: 0;
  line-height: 1.3;
}
.dual-chart-subtitle {
  font-size: 13px;
  color: #64748b;
  margin: 3px 0 0;
}
.dual-chart-live-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  padding: 3px 9px;
  border-radius: 999px;
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
  border: 1px solid rgba(16, 185, 129, 0.25);
  flex-shrink: 0;
}
.chart-live-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
  box-shadow: 0 0 6px rgba(16, 185, 129, 0.6);
  animation: pulseDot 2s infinite ease-in-out;
}
@keyframes pulseDot {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.3); opacity: 0.6; }
}
.dual-chart-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 22px;
  margin-bottom: 14px;
}
.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
}
.legend-box {
  width: 26px;
  height: 12px;
  border-radius: 2px;
  display: inline-block;
  box-sizing: border-box;
}
.legend-box.client {
  border: 2px solid #10b981;
  background: rgba(16, 185, 129, 0.2);
}
.dual-chart-canvas-wrap {
  position: relative;
  width: 100%;
}
.dual-chart-svg {
  width: 100%;
  height: auto;
  overflow: visible;
  display: block;
}
.chart-hover-tooltip {
  position: absolute;
  pointer-events: none;
  z-index: 20;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 10px;
  padding: 10px 14px;
  box-shadow: 0 12px 28px -6px rgba(15, 23, 42, 0.15), 0 0 0 1px rgba(0, 0, 0, 0.04);
  min-width: 170px;
  transition: transform 0.1s ease, left 0.1s ease, top 0.1s ease;
}
.chart-hover-tooltip.tooltip-flip-right {
  transform: translate(14px, -50%);
}
.chart-hover-tooltip.tooltip-flip-left {
  transform: translate(calc(-100% - 14px), -50%);
}
.tooltip-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 6px;
  margin-bottom: 6px;
  border-bottom: 1px solid #e2e8f0;
}
.tooltip-slot-label {
  font-size: 12.5px;
  font-weight: 700;
  color: #0f172a;
}
.tooltip-badge {
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 2px 6px;
  border-radius: 4px;
  background: rgba(16, 185, 129, 0.12);
  color: #10b981;
}
.tooltip-body {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.tooltip-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 12px;
}
.tooltip-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  margin-right: 4px;
}
.tooltip-dot.client {
  background: #10b981;
}
.tooltip-name {
  color: #64748b;
  flex: 1;
}
.tooltip-val {
  font-weight: 700;
  font-size: 13px;
}
.tooltip-val.green {
  color: #10b981;
}
</style>
@endpush

@push('scripts')
<script>
document.addEventListener('DOMContentLoaded', function() {
    var svg = document.getElementById('bladeChartSvg');
    var guide = document.getElementById('bladeHoverGuide');
    var line = document.getElementById('bladeGuideLine');
    var halo = document.getElementById('bladeHoverHalo');
    var dot = document.getElementById('bladeHoverDot');
    var tooltip = document.getElementById('bladeChartTooltip');
    var dayEl = document.getElementById('bladeTooltipDay');
    var valEl = document.getElementById('bladeTooltipVal');
    var points = @json($chartPoints ?? []);
    var svgW = 560;
    var svgH = 270;
    var padL = 42;
    var chartW = svgW - padL - 20;

    if (!svg || !guide || !tooltip || !points || !points.length) return;

    svg.addEventListener('mousemove', function(e) {
        var rect = svg.getBoundingClientRect();
        var mouseX = e.clientX - rect.left;
        var scaleX = svgW / rect.width;
        var svgMouseX = mouseX * scaleX;

        if (svgMouseX < padL - 10 || svgMouseX > padL + chartW + 10) {
            guide.style.display = 'none';
            tooltip.style.display = 'none';
            return;
        }

        var ratio = Math.max(0, Math.min(1, (svgMouseX - padL) / chartW));
        var idx = Math.round(ratio * (points.length - 1));
        var pt = points[idx];
        if (!pt) return;

        guide.style.display = 'block';
        line.setAttribute('x1', pt.x);
        line.setAttribute('x2', pt.x);
        halo.setAttribute('cx', pt.x);
        halo.setAttribute('cy', pt.y);
        dot.setAttribute('cx', pt.x);
        dot.setAttribute('cy', pt.y);

        dayEl.textContent = pt.day;
        valEl.textContent = Number(pt.count).toLocaleString();
        tooltip.style.display = 'block';
        tooltip.style.left = ((pt.x / svgW) * 100) + '%';
        tooltip.style.top = ((pt.y / svgH) * 100) + '%';

        if (idx > points.length / 2) {
            tooltip.classList.remove('tooltip-flip-right');
            tooltip.classList.add('tooltip-flip-left');
        } else {
            tooltip.classList.remove('tooltip-flip-left');
            tooltip.classList.add('tooltip-flip-right');
        }
    });

    svg.addEventListener('mouseleave', function() {
        guide.style.display = 'none';
        tooltip.style.display = 'none';
    });
});
</script>
@endpush



