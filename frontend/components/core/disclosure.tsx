'use client';
import React, { createContext, useContext, useState, useId } from 'react';
import { motion, AnimatePresence, type Transition, type Variants } from 'framer-motion';
import { cn } from '@/lib/utils';

interface DisclosureContextType {
  open: boolean;
  toggle: () => void;
  variants?: Variants;
  transition?: Transition;
}

const DisclosureContext = createContext<DisclosureContextType | null>(null);

export interface DisclosureProps {
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  variants?: Variants;
  transition?: Transition;
}

export function Disclosure({
  children,
  open: controlledOpen,
  onOpenChange,
  className,
  variants,
  transition = { type: 'spring', stiffness: 26.7, damping: 4.1, mass: 0.2 },
}: DisclosureProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const toggle = () => {
    const next = !open;
    if (!isControlled) {
      setInternalOpen(next);
    }
    onOpenChange?.(next);
  };

  return (
    <DisclosureContext.Provider value={{ open, toggle, variants, transition }}>
      <div className={cn('relative', className)}>{children}</div>
    </DisclosureContext.Provider>
  );
}

export function DisclosureTrigger({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ctx = useContext(DisclosureContext);
  if (!ctx) throw new Error('DisclosureTrigger must be used inside Disclosure');

  return (
    <div
      onClick={ctx.toggle}
      className={cn('cursor-pointer select-none', className)}
    >
      {children}
    </div>
  );
}

export function DisclosureContent({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ctx = useContext(DisclosureContext);
  if (!ctx) throw new Error('DisclosureContent must be used inside Disclosure');

  const defaultVariants: Variants = {
    collapsed: { opacity: 0, height: 0, overflow: 'hidden' },
    expanded: { opacity: 1, height: 'auto', overflow: 'visible' },
  };

  return (
    <AnimatePresence initial={false}>
      {ctx.open && (
        <motion.div
          key="disclosure-content"
          initial="collapsed"
          animate="expanded"
          exit="collapsed"
          variants={ctx.variants || defaultVariants}
          transition={ctx.transition}
          className={cn('overflow-hidden', className)}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default Disclosure;
