'use client';

import React from 'react';
import { AnimatedBackground } from '@/components/core/animated-background';

export interface AnimatedTabsHoverProps {
  tabs?: string[];
  defaultValue?: string;
  onTabChange?: (tab: string) => void;
  className?: string;
}

export function AnimatedTabsHover({
  tabs = ['Home', 'About', 'Services', 'Contact'],
  defaultValue,
  onTabChange,
  className,
}: AnimatedTabsHoverProps = {}) {
  const TABS = tabs;

  return (
    <div className={className || 'flex flex-row'}>
      <AnimatedBackground
        defaultValue={defaultValue || TABS[0]}
        onValueChange={(val) => val && onTabChange?.(val)}
        className='rounded-lg bg-zinc-100 dark:bg-zinc-800'
        transition={{
          type: 'spring',
          bounce: 0.2,
          duration: 0.3,
        }}
        enableHover
      >
        {TABS.map((tab, index) => (
          <button
            key={index}
            data-id={tab}
            type='button'
            className='px-2 py-0.5 text-zinc-600 transition-colors duration-300 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-zinc-50'
          >
            {tab}
          </button>
        ))}
      </AnimatedBackground>
    </div>
  );
}

export default AnimatedTabsHover;
