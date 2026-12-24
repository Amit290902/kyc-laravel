'use client';

import { cn } from '@/lib/utils';
import { AnimatePresence, type Transition, motion } from 'framer-motion';
import {
  Children,
  cloneElement,
  type ReactElement,
  useEffect,
  useState,
  useId,
  type ReactNode,
  useRef,
} from 'react';

export type AnimatedBackgroundProps = {
  children:
    | ReactElement<{ 'data-id'?: string; className?: string; children?: ReactNode }>[]
    | ReactElement<{ 'data-id'?: string; className?: string; children?: ReactNode }>;
  defaultValue?: string;
  onValueChange?: (newActiveId: string | null) => void;
  className?: string;
  transition?: Transition;
  enableHover?: boolean;
};

export function AnimatedBackground({
  children,
  defaultValue,
  onValueChange,
  className,
  transition = {
    type: 'spring',
    bounce: 0.2,
    duration: 0.3,
  },
  enableHover = false,
}: AnimatedBackgroundProps) {
  const [activeId, setActiveId] = useState<string | null>(defaultValue ?? null);
  const uniqueId = useId();
  const isHoveredRef = useRef(false);

  const handleSetActiveId = (id: string | null) => {
    setActiveId(id);
    if (onValueChange) {
      onValueChange(id);
    }
  };

  useEffect(() => {
    if (defaultValue !== undefined && !isHoveredRef.current) {
      setActiveId(defaultValue);
    }
  }, [defaultValue]);

  return (
    <div
      className='relative inline-flex items-center'
      onMouseEnter={() => {
        if (enableHover) {
          isHoveredRef.current = true;
        }
      }}
      onMouseLeave={() => {
        if (enableHover) {
          isHoveredRef.current = false;
          handleSetActiveId(defaultValue ?? null);
        }
      }}
    >
      {Children.map(children, (child: any, index) => {
        if (!child) return null;
        const id = child.props?.['data-id'] ?? String(index);
        const isActive = activeId === id;

        const interactionProps = enableHover
          ? {
              onMouseEnter: () => handleSetActiveId(id),
            }
          : {
              onClick: () => handleSetActiveId(id),
            };

        return cloneElement(
          child,
          {
            key: id,
            className: cn('relative inline-flex z-10', child.props?.className),
            'data-checked': isActive ? 'true' : 'false',
            ...interactionProps,
          },
          <>
            <AnimatePresence initial={false}>
              {isActive && (
                <motion.div
                  layoutId={`background-${uniqueId}`}
                  className={cn('absolute inset-0 -z-10 pointer-events-none', className)}
                  transition={transition}
                  initial={{ opacity: defaultValue ? 1 : 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
              )}
            </AnimatePresence>
            <span className='relative z-10 inline-flex items-center justify-center w-full h-full'>
              {child.props?.children}
            </span>
          </>
        );
      })}
    </div>
  );
}

export default AnimatedBackground;
