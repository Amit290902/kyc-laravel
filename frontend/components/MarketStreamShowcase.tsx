'use client';

import React from 'react';
import { ShieldCheck, TrendingUp, BarChart3, CheckCircle2, Activity, Zap, Compass, ArrowUpRight } from 'lucide-react';

export default function MarketStreamShowcase() {
  return (
    <div className="unfold-viewport">
      {/* Top and side ambient glows */}
      <div className="unfold-glow-emerald" />
      <div className="unfold-glow-cyan" />

      {/* 3D Tilted Perspective Stage */}
      <div className="unfold-stage" aria-hidden="true">
        <div className="unfold-plane">
          {/* Column 1 - Gliding Stream (Gentle Speed) */}
          <div className="unfold-column unfold-col-1">
            <div className="unfold-card-strip">
              {/* Card 1: NIFTY 50 Live Surge (Vibrant Emerald) */}
              <div className="unfold-card card-emerald">
                <div className="card-top-row">
                  <span className="card-live-badge">
                    <span className="live-dot" /> LIVE NSE
                  </span>
                  <span className="card-chip">INDEX</span>
                </div>
                <div className="card-title-group">
                  <h3>NIFTY 50</h3>
                  <div className="card-price">24,612.35</div>
                  <div className="card-change positive">+178.40 (+0.72%) ▲</div>
                </div>
                <div className="card-chart-wrap">
                  <svg viewBox="0 0 180 48" className="card-chart-svg">
                    <defs>
                      <linearGradient id="chartGrad1" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34d399" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 0,38 Q 30,35 60,24 T 120,16 T 180,6 L 180,48 L 0,48 Z"
                      fill="url(#chartGrad1)"
                    />
                    <path
                      d="M 0,38 Q 30,35 60,24 T 120,16 T 180,6"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Card 2: SEBI Registered Compliance */}
              <div className="unfold-card card-slate">
                <div className="card-top-row">
                  <span className="card-badge-gold">
                    <ShieldCheck size={13} /> SEBI VERIFIED
                  </span>
                  <span className="card-chip">AUDIT</span>
                </div>
                <div className="card-title-group">
                  <h3>SEBI Reg. ABCD1234</h3>
                  <p className="card-desc">Strict compliance & research integrity standards</p>
                </div>
                <div className="card-stat-pill">
                  <CheckCircle2 size={13} color="#10b981" />
                  <span>92.8% Target Accuracy</span>
                </div>
              </div>

              {/* Card 3: Active Advisory Call (Reliance) */}
              <div className="unfold-card card-dark">
                <div className="card-top-row">
                  <span className="card-chip-call">EQUITY ADVISORY</span>
                  <span className="card-change positive">+3.7%</span>
                </div>
                <div className="card-title-group">
                  <h3>RELIANCE IND.</h3>
                  <div className="card-call-details">
                    <span>BUY @ ₹2,940</span>
                    <span>TARGET ₹3,050</span>
                  </div>
                </div>
                <div className="card-call-status">
                  <span className="target-achieved">✓ Target 1 Achieved</span>
                </div>
              </div>

              {/* Card 4: FII / DII Institutional Flow */}
              <div className="unfold-card card-indigo">
                <div className="card-top-row">
                  <span className="card-chip">INSTITUTIONAL FLOW</span>
                  <Activity size={14} color="#a5b4fc" />
                </div>
                <div className="card-title-group">
                  <h3>FII / DII Net Flow</h3>
                  <div className="card-price">+₹2,480 Cr</div>
                  <div className="card-desc">Net buyers in cash & derivatives</div>
                </div>
                <div className="card-bars">
                  <span style={{ height: '40%' }} />
                  <span style={{ height: '65%' }} />
                  <span style={{ height: '50%' }} />
                  <span style={{ height: '85%' }} />
                  <span style={{ height: '100%', background: '#34d399' }} />
                </div>
              </div>
            </div>

            {/* Seamless duplicate copy for infinite smooth loop */}
            <div className="unfold-card-strip" aria-hidden="true">
              <div className="unfold-card card-emerald">
                <div className="card-top-row">
                  <span className="card-live-badge">
                    <span className="live-dot" /> LIVE NSE
                  </span>
                  <span className="card-chip">INDEX</span>
                </div>
                <div className="card-title-group">
                  <h3>NIFTY 50</h3>
                  <div className="card-price">24,612.35</div>
                  <div className="card-change positive">+178.40 (+0.72%) ▲</div>
                </div>
                <div className="card-chart-wrap">
                  <svg viewBox="0 0 180 48" className="card-chart-svg">
                    <path
                      d="M 0,38 Q 30,35 60,24 T 120,16 T 180,6 L 180,48 L 0,48 Z"
                      fill="url(#chartGrad1)"
                    />
                    <path
                      d="M 0,38 Q 30,35 60,24 T 120,16 T 180,6"
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              <div className="unfold-card card-slate">
                <div className="card-top-row">
                  <span className="card-badge-gold">
                    <ShieldCheck size={13} /> SEBI VERIFIED
                  </span>
                  <span className="card-chip">AUDIT</span>
                </div>
                <div className="card-title-group">
                  <h3>SEBI Reg. ABCD1234</h3>
                  <p className="card-desc">Strict compliance & research integrity standards</p>
                </div>
                <div className="card-stat-pill">
                  <CheckCircle2 size={13} color="#10b981" />
                  <span>92.8% Target Accuracy</span>
                </div>
              </div>

              <div className="unfold-card card-dark">
                <div className="card-top-row">
                  <span className="card-chip-call">EQUITY ADVISORY</span>
                  <span className="card-change positive">+3.7%</span>
                </div>
                <div className="card-title-group">
                  <h3>RELIANCE IND.</h3>
                  <div className="card-call-details">
                    <span>BUY @ ₹2,940</span>
                    <span>TARGET ₹3,050</span>
                  </div>
                </div>
                <div className="card-call-status">
                  <span className="target-achieved">✓ Target 1 Achieved</span>
                </div>
              </div>

              <div className="unfold-card card-indigo">
                <div className="card-top-row">
                  <span className="card-chip">INSTITUTIONAL FLOW</span>
                  <Activity size={14} color="#a5b4fc" />
                </div>
                <div className="card-title-group">
                  <h3>FII / DII Net Flow</h3>
                  <div className="card-price">+₹2,480 Cr</div>
                  <div className="card-desc">Net buyers in cash & derivatives</div>
                </div>
                <div className="card-bars">
                  <span style={{ height: '40%' }} />
                  <span style={{ height: '65%' }} />
                  <span style={{ height: '50%' }} />
                  <span style={{ height: '85%' }} />
                  <span style={{ height: '100%', background: '#34d399' }} />
                </div>
              </div>
            </div>
          </div>

          {/* Column 2 - Gliding Stream (Medium Speed) */}
          <div className="unfold-column unfold-col-2">
            <div className="unfold-card-strip">
              {/* Card B1: BANK NIFTY (Cyan) */}
              <div className="unfold-card card-cyan">
                <div className="card-top-row">
                  <span className="card-live-badge cyan">
                    <span className="live-dot" /> LIVE
                  </span>
                  <span className="card-chip">BANKING</span>
                </div>
                <div className="card-title-group">
                  <h3>BANK NIFTY</h3>
                  <div className="card-price">51,203.45</div>
                  <div className="card-change positive">+567.20 (+1.12%) ▲</div>
                </div>
                <div className="card-chart-wrap">
                  <svg viewBox="0 0 180 48" className="card-chart-svg">
                    <defs>
                      <linearGradient id="chartGrad2" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 0,42 Q 40,28 80,32 T 140,12 T 180,4 L 180,48 L 0,48 Z"
                      fill="url(#chartGrad2)"
                    />
                    <path
                      d="M 0,42 Q 40,28 80,32 T 140,12 T 180,4"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              {/* Card B2: Options Strategy (Tata Motors) */}
              <div className="unfold-card card-blue">
                <div className="card-top-row">
                  <span className="card-chip">DERIVATIVES</span>
                  <Zap size={14} color="#60a5fa" />
                </div>
                <div className="card-title-group">
                  <h3>TATA MOTORS F&O</h3>
                  <div className="card-price positive">+18.4%</div>
                  <div className="card-desc">Breakout verified with 1:2.5 Risk-Reward</div>
                </div>
                <div className="card-stat-pill">
                  <ArrowUpRight size={13} color="#60a5fa" />
                  <span>Call Option Bullish</span>
                </div>
              </div>

              {/* Card B3: Market Breadth */}
              <div className="unfold-card card-charcoal">
                <div className="card-top-row">
                  <span className="card-chip">MARKET BREADTH</span>
                  <BarChart3 size={14} color="#94a3b8" />
                </div>
                <div className="card-title-group">
                  <h3>Adv / Decline</h3>
                  <div className="breadth-bars">
                    <div className="breadth-segment adv" style={{ width: '74%' }}>
                      Advances: 1,480
                    </div>
                    <div className="breadth-segment dec" style={{ width: '26%' }}>
                      490
                    </div>
                  </div>
                  <div className="card-desc" style={{ marginTop: '6px' }}>
                    Broad-market rally with high liquidity
                  </div>
                </div>
              </div>

              {/* Card B4: HDFC Bank Accumulation */}
              <div className="unfold-card card-forest">
                <div className="card-top-row">
                  <span className="card-chip">HIGH CONVICTION</span>
                  <span className="card-change positive">+1.8%</span>
                </div>
                <div className="card-title-group">
                  <h3>HDFC BANK</h3>
                  <div className="card-price">₹1,742.80</div>
                  <p className="card-desc">Institutional accumulation breakout confirmed</p>
                </div>
              </div>
            </div>

            {/* Seamless duplicate copy */}
            <div className="unfold-card-strip" aria-hidden="true">
              <div className="unfold-card card-cyan">
                <div className="card-top-row">
                  <span className="card-live-badge cyan">
                    <span className="live-dot" /> LIVE
                  </span>
                  <span className="card-chip">BANKING</span>
                </div>
                <div className="card-title-group">
                  <h3>BANK NIFTY</h3>
                  <div className="card-price">51,203.45</div>
                  <div className="card-change positive">+567.20 (+1.12%) ▲</div>
                </div>
                <div className="card-chart-wrap">
                  <svg viewBox="0 0 180 48" className="card-chart-svg">
                    <path
                      d="M 0,42 Q 40,28 80,32 T 140,12 T 180,4 L 180,48 L 0,48 Z"
                      fill="url(#chartGrad2)"
                    />
                    <path
                      d="M 0,42 Q 40,28 80,32 T 140,12 T 180,4"
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>

              <div className="unfold-card card-blue">
                <div className="card-top-row">
                  <span className="card-chip">DERIVATIVES</span>
                  <Zap size={14} color="#60a5fa" />
                </div>
                <div className="card-title-group">
                  <h3>TATA MOTORS F&O</h3>
                  <div className="card-price positive">+18.4%</div>
                  <div className="card-desc">Breakout verified with 1:2.5 Risk-Reward</div>
                </div>
                <div className="card-stat-pill">
                  <ArrowUpRight size={13} color="#60a5fa" />
                  <span>Call Option Bullish</span>
                </div>
              </div>

              <div className="unfold-card card-charcoal">
                <div className="card-top-row">
                  <span className="card-chip">MARKET BREADTH</span>
                  <BarChart3 size={14} color="#94a3b8" />
                </div>
                <div className="card-title-group">
                  <h3>Adv / Decline</h3>
                  <div className="breadth-bars">
                    <div className="breadth-segment adv" style={{ width: '74%' }}>
                      Advances: 1,480
                    </div>
                    <div className="breadth-segment dec" style={{ width: '26%' }}>
                      490
                    </div>
                  </div>
                  <div className="card-desc" style={{ marginTop: '6px' }}>
                    Broad-market rally with high liquidity
                  </div>
                </div>
              </div>

              <div className="unfold-card card-forest">
                <div className="card-top-row">
                  <span className="card-chip">HIGH CONVICTION</span>
                  <span className="card-change positive">+1.8%</span>
                </div>
                <div className="card-title-group">
                  <h3>HDFC BANK</h3>
                  <div className="card-price">₹1,742.80</div>
                  <p className="card-desc">Institutional accumulation breakout confirmed</p>
                </div>
              </div>
            </div>
          </div>

          {/* Column 3 - Gliding Stream (Fast Speed) */}
          <div className="unfold-column unfold-col-3">
            <div className="unfold-card-strip">
              {/* Card C1: BSE SENSEX */}
              <div className="unfold-card card-slate">
                <div className="card-top-row">
                  <span className="card-live-badge">
                    <span className="live-dot" /> LIVE
                  </span>
                  <span className="card-chip">BSE</span>
                </div>
                <div className="card-title-group">
                  <h3>BSE SENSEX</h3>
                  <div className="card-price">80,432.18</div>
                  <div className="card-change positive">+542.80 (+0.68%) ▲</div>
                </div>
                <div className="card-sparkline">
                  <div className="spark-bar" style={{ height: '35%' }} />
                  <div className="spark-bar" style={{ height: '45%' }} />
                  <div className="spark-bar" style={{ height: '60%' }} />
                  <div className="spark-bar" style={{ height: '50%' }} />
                  <div className="spark-bar" style={{ height: '75%' }} />
                  <div className="spark-bar" style={{ height: '90%' }} />
                  <div className="spark-bar" style={{ height: '100%' }} />
                </div>
              </div>

              {/* Card C2: Alpha Portfolio CAG */}
              <div className="unfold-card card-purple">
                <div className="card-top-row">
                  <span className="card-chip">ALPHA BASKET</span>
                  <Compass size={14} color="#d8b4fe" />
                </div>
                <div className="card-title-group">
                  <h3>Alpha Wealth</h3>
                  <div className="card-price" style={{ color: '#c084fc' }}>+28.6% CAGR</div>
                  <div className="card-desc">Multi-cap disciplined long-term portfolio</div>
                </div>
              </div>

              {/* Card C3: India VIX Low Risk */}
              <div className="unfold-card card-dark">
                <div className="card-top-row">
                  <span className="card-chip">VOLATILITY</span>
                  <TrendingUp size={14} color="#34d399" />
                </div>
                <div className="card-title-group">
                  <h3>INDIA VIX 12.85</h3>
                  <div className="card-change positive">-3.4% Low Volatility</div>
                  <div className="card-desc">Stable trend environment for equity expansion</div>
                </div>
              </div>

              {/* Card C4: TCS Target Hit */}
              <div className="unfold-card card-emerald">
                <div className="card-top-row">
                  <span className="card-chip">RESEARCH HIT</span>
                  <span className="card-change positive">✓ HIT</span>
                </div>
                <div className="card-title-group">
                  <h3>TCS @ ₹4,180</h3>
                  <div className="card-price">TARGET ₹4,320</div>
                  <div className="card-desc">Full target achieved with +₹140/share gain</div>
                </div>
              </div>
            </div>

            {/* Seamless duplicate copy */}
            <div className="unfold-card-strip" aria-hidden="true">
              <div className="unfold-card card-slate">
                <div className="card-top-row">
                  <span className="card-live-badge">
                    <span className="live-dot" /> LIVE
                  </span>
                  <span className="card-chip">BSE</span>
                </div>
                <div className="card-title-group">
                  <h3>BSE SENSEX</h3>
                  <div className="card-price">80,432.18</div>
                  <div className="card-change positive">+542.80 (+0.68%) ▲</div>
                </div>
                <div className="card-sparkline">
                  <div className="spark-bar" style={{ height: '35%' }} />
                  <div className="spark-bar" style={{ height: '45%' }} />
                  <div className="spark-bar" style={{ height: '60%' }} />
                  <div className="spark-bar" style={{ height: '50%' }} />
                  <div className="spark-bar" style={{ height: '75%' }} />
                  <div className="spark-bar" style={{ height: '90%' }} />
                  <div className="spark-bar" style={{ height: '100%' }} />
                </div>
              </div>

              <div className="unfold-card card-purple">
                <div className="card-top-row">
                  <span className="card-chip">ALPHA BASKET</span>
                  <Compass size={14} color="#d8b4fe" />
                </div>
                <div className="card-title-group">
                  <h3>Alpha Wealth</h3>
                  <div className="card-price" style={{ color: '#c084fc' }}>+28.6% CAGR</div>
                  <div className="card-desc">Multi-cap disciplined long-term portfolio</div>
                </div>
              </div>

              <div className="unfold-card card-dark">
                <div className="card-top-row">
                  <span className="card-chip">VOLATILITY</span>
                  <TrendingUp size={14} color="#34d399" />
                </div>
                <div className="card-title-group">
                  <h3>INDIA VIX 12.85</h3>
                  <div className="card-change positive">-3.4% Low Volatility</div>
                  <div className="card-desc">Stable trend environment for equity expansion</div>
                </div>
              </div>

              <div className="unfold-card card-emerald">
                <div className="card-top-row">
                  <span className="card-chip">RESEARCH HIT</span>
                  <span className="card-change positive">✓ HIT</span>
                </div>
                <div className="card-title-group">
                  <h3>TCS @ ₹4,180</h3>
                  <div className="card-price">TARGET ₹4,320</div>
                  <div className="card-desc">Full target achieved with +₹140/share gain</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Foreground Brand & Typography (Unfold Logo/Icon Completely Removed) */}
      <div className="unfold-overlay-vignette" />
      <div className="unfold-header">
        <div className="unfold-brand">
          <div className="unfold-brand-mark">
            <span className="bar bar-1" />
            <span className="bar bar-2" />
            <span className="bar bar-3" />
          </div>
          <span className="unfold-brand-name">
            <strong>Market</strong> Research
          </span>
        </div>

        <h2 className="unfold-headline">
          <span>A Research Partner</span>
          <span className="highlight">You Can Trust.</span>
        </h2>

        <p className="unfold-subtext">
          Institutional-grade market intelligence, actionable research advisory, and disciplined risk management.
        </p>

        <div className="unfold-trust-badges">
          <span className="unfold-badge">
            <ShieldCheck size={13} color="#10b981" />
            <span>SEBI Regulated Advisory</span>
          </span>
          <span className="unfold-badge">
            <CheckCircle2 size={13} color="#10b981" />
            <span>Real-Time Market Signals</span>
          </span>
        </div>
      </div>
    </div>
  );
}
