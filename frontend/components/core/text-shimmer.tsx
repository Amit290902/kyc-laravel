'use client';
import React, { useMemo, type JSX } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface TextShimmerProps {
  children: string;
  as?: React.ElementType;
  className?: string;
  duration?: number;
  spread?: number;
}

export function TextShimmer({
  children,
  as: Component = 'p',
  className,
  duration = 2,
  spread = 2,
}: TextShimmerProps) {
  const MotionComponent = useMemo(() => {
    if (typeof (motion as any).create === 'function') {
      return (motion as any).create(Component as keyof JSX.IntrinsicElements);
    }
    return (motion as any)[Component as string] || (motion as any).p;
  }, [Component]);

  const dynamicSpread = useMemo(() => {
    return (children ? children.length : 10) * spread;
  }, [children, spread]);

  return (
    <MotionComponent
      className={cn(
        'relative inline-block bg-[length:200%_100%] bg-clip-text text-transparent',
        '[--base-color:#a1a1aa] [--base-gradient-color:#ffffff]',
        'dark:[--base-color:#71717a] dark:[--base-gradient-color:#f4f4f5]',
        className
      )}
      initial={{ backgroundPosition: '0% center' }}
      animate={{ backgroundPosition: '-200% center' }}
      transition={{
        repeat: Infinity,
        duration,
        ease: 'linear',
      }}
      style={
        {
          '--spread': `${dynamicSpread}px`,
          backgroundImage:
            'linear-gradient(110deg, var(--base-color, #71717a) 25%, var(--base-gradient-color, #ffffff) 50%, var(--base-color, #71717a) 75%)',
        } as React.CSSProperties
      }
    >
      {children}
    </MotionComponent>
  );
}

export default TextShimmer;
