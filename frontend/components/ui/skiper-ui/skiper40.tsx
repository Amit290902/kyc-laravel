'use client';

import Link from 'next/link';
import React from 'react';

/**
 * Skiper 40 Animated Link (Link003 - Center Expanding Hover)
 * From https://skiper-ui.com/v1/skiper40
 */
export function SkiperLink3({
  children,
  href,
  className = '',
  ...props
}: {
  children: React.ReactNode;
  href: string;
  className?: string;
  [key: string]: any;
}) {
  return (
    <a
      href={href}
      className={`skiper-link-center ${className}`}
      {...props}
    >
      {children}
    </a>
  );
}

export default SkiperLink3;
