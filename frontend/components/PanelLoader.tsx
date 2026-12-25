'use client';

import React from 'react';

interface PanelLoaderProps {
  message?: string;
  brandTitle?: string;
}

export default function PanelLoader({
  message = 'Loading…',
  brandTitle = 'Worth Market Research',
}: PanelLoaderProps) {
  return (
    <main className="panel-loader-wrapper" role="status" aria-live="polite">
      <div className="panel-loader-orbit" aria-hidden="true">
        <div className="panel-loader-emblem">
          <img
            src="/branding-asset/site_loader"
            alt={brandTitle}
            width={56}
            height={56}
            className="panel-loader-img"
            onError={(e) => {
              const img = e.currentTarget;
              if (!img.dataset.fallback) {
                img.dataset.fallback = '1';
                img.src = '/loader-logo-mark.png';
              }
            }}
          />
        </div>
      </div>
      {message && <p className="panel-loader-text">{message}</p>}
    </main>
  );
}
