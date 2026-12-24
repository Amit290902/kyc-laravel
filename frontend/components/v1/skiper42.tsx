'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import { ChevronDown, ChevronUp, SendHorizontal, TriangleAlert, Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

// ==========================================
// 1. LogoutIcon (Skiper UI #42)
// Exit arrow with sliding animation
// ==========================================
export interface LogoutIconProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const LogoutIcon: React.FC<LogoutIconProps> = ({
  size = 20,
  className,
  style,
  onClick,
  ...props
}) => {
  const controls = useAnimation();

  const triggerAnimation = async () => {
    await controls.start({
      x: [0, -4, 0],
      transition: { duration: 0.35, ease: 'easeInOut' },
    });
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    void triggerAnimation();
    if (onClick) onClick(e);
  };

  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 20;

  return (
    <div
      onClick={handleClick}
      onMouseEnter={triggerAnimation}
      className={cn('inline-flex cursor-pointer items-center justify-center select-none', className)}
      style={{ display: 'inline-flex', verticalAlign: 'middle', ...style }}
      {...props}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={numSize}
        height={numSize}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ width: numSize, height: numSize }}
      >
        <motion.g animate={controls}>
          <path d="m10 17 5-5-5-5" />
          <path d="M15 12H3" />
        </motion.g>
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      </svg>
    </div>
  );
};

// ==========================================
// 2. CopyIcon (Skiper UI #42)
// Copy/checkmark toggle with clipboard functionality
// ==========================================
export interface CopyIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  size?: number | string;
  copyText?: string;
  copied?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLSpanElement>) => void;
}

export const CopyIcon: React.FC<CopyIconProps> = ({
  size = 16,
  copyText,
  copied: externalCopied,
  className,
  style,
  onClick,
  ...props
}) => {
  const [internalCopied, setInternalCopied] = useState(false);
  const isCopied = externalCopied !== undefined ? externalCopied : internalCopied;

  const handleCopy = async (e: React.MouseEvent<HTMLSpanElement>) => {
    if (copyText && navigator?.clipboard) {
      try {
        await navigator.clipboard.writeText(copyText);
      } catch (err) {
        console.error('Failed to copy to clipboard', err);
      }
    }
    if (externalCopied === undefined) {
      setInternalCopied(true);
      setTimeout(() => setInternalCopied(false), 1200);
    }
    if (onClick) onClick(e);
  };

  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 16;

  return (
    <span
      onClick={handleCopy}
      className={cn('inline-flex cursor-pointer items-center justify-center select-none', className)}
      style={{ display: 'inline-flex', verticalAlign: 'middle', ...style }}
      {...props}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isCopied ? (
          <motion.svg
            key="copied"
            xmlns="http://www.w3.org/2000/svg"
            width={numSize}
            height={numSize}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ width: numSize, height: numSize, color: '#10b981' }}
          >
            <motion.path
              initial={{ pathLength: 0, pathOffset: 1 }}
              animate={{ pathLength: 1, pathOffset: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              d="M20 6 9 17l-5-5"
            />
          </motion.svg>
        ) : (
          <motion.svg
            key="copy"
            exit={{ scale: 0 }}
            animate={{ scale: 1 }}
            initial={{ scale: 0 }}
            transition={{ duration: 0.15, ease: 'easeInOut' }}
            xmlns="http://www.w3.org/2000/svg"
            width={numSize}
            height={numSize}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{ width: numSize, height: numSize }}
          >
            <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
            <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
          </motion.svg>
        )}
      </AnimatePresence>
    </span>
  );
};

// ==========================================
// 3. ChevIcon (Skiper UI #42)
// Animated chevron up/down dropdown arrow
// ==========================================
export interface ChevIconProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: number | string;
  isOpen?: boolean;
  open?: boolean;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const ChevIcon: React.FC<ChevIconProps> = ({
  size = 18,
  isOpen,
  open: altOpen,
  className,
  style,
  onClick,
  ...props
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const activeOpen = isOpen !== undefined ? isOpen : (altOpen !== undefined ? altOpen : internalOpen);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isOpen === undefined && altOpen === undefined) {
      setInternalOpen(prev => !prev);
    }
    if (onClick) onClick(e);
  };

  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 18;

  return (
    <div
      data-state={activeOpen ? 'open' : 'closed'}
      onClick={handleClick}
      className={cn('relative inline-flex cursor-pointer items-center justify-center select-none', className)}
      style={{
        display: 'inline-flex',
        verticalAlign: 'middle',
        width: numSize,
        height: numSize,
        ...style,
      }}
      {...props}
    >
      <ChevronDown
        strokeWidth={2}
        stroke="currentColor"
        size={numSize}
        className={cn(
          'absolute shrink-0 transition-all duration-200 ease-in-out',
          activeOpen ? '-rotate-90 opacity-0 scale-75' : 'rotate-0 opacity-100 scale-100'
        )}
      />
      <ChevronUp
        strokeWidth={2}
        stroke="currentColor"
        size={numSize}
        className={cn(
          'absolute shrink-0 transition-all duration-200 ease-in-out',
          activeOpen ? 'rotate-0 opacity-100 scale-100' : 'rotate-90 opacity-0 scale-75'
        )}
      />
    </div>
  );
};

// ==========================================
// 4. FileIcon / AttachmentIcon (Skiper UI #42)
// Paperclip / Attachment with path-drawing animation
// ==========================================
export interface FileIconProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const FileIcon: React.FC<FileIconProps> = ({
  size = 18,
  className,
  style,
  onClick,
  ...props
}) => {
  const [drawKey, setDrawKey] = useState(0);

  const triggerAnimation = () => {
    setDrawKey(k => k + 1);
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    triggerAnimation();
    if (onClick) onClick(e);
  };

  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 18;

  return (
    <div
      onClick={handleClick}
      onMouseEnter={triggerAnimation}
      className={cn('inline-flex cursor-pointer items-center justify-center select-none', className)}
      style={{ display: 'inline-flex', verticalAlign: 'middle', ...style }}
      {...props}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={numSize}
        height={numSize}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ width: numSize, height: numSize }}
      >
        <motion.path
          key={drawKey}
          initial={{ pathLength: 0.15, opacity: 0.7 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          d="m16 6-8.414 8.586a2 2 0 0 0 2.829 2.829l8.414-8.586a4 4 0 1 0-5.657-5.657l-8.379 8.551a6 6 0 1 0 8.485 8.485l8.379-8.551"
        />
      </svg>
    </div>
  );
};

// ==========================================
// 5. TrashIcon / DeleteIcon (Skiper UI #42)
// Trash can with lid flip animation
// ==========================================
export interface TrashIconProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const TrashIcon: React.FC<TrashIconProps> = ({
  size = 18,
  className,
  style,
  onClick,
  ...props
}) => {
  const [open, setOpen] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    setOpen(prev => !prev);
    if (onClick) onClick(e);
  };

  const handleMouseEnter = () => setOpen(true);
  const handleMouseLeave = () => setOpen(false);

  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 18;

  return (
    <div
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn('inline-flex cursor-pointer items-center justify-center select-none', className)}
      style={{ display: 'inline-flex', verticalAlign: 'middle', ...style }}
      {...props}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={numSize}
        height={numSize}
        viewBox="0 0 24 24"
        fill="none"
        overflow="visible"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ width: numSize, height: numSize }}
      >
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
        <motion.g
          animate={{
            rotate: open ? -28 : 0,
            y: open ? -3 : 0,
            transformOrigin: '2px 6px',
          }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
        >
          <path d="M3 6h18" />
          <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </motion.g>
      </svg>
    </div>
  );
};

// ==========================================
// 6. SpinnerIcon / LoaderIcon (Skiper UI #42)
// Loading spinner with fading bars
// ==========================================
export interface SpinnerIconProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: number | string;
  color?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const SpinnerIcon: React.FC<SpinnerIconProps> = ({
  size = 20,
  color = 'currentColor',
  className,
  style,
  ...props
}) => {
  const bars = Array.from({ length: 12 });
  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 20;

  return (
    <div
      className={cn('inline-flex items-center justify-center select-none', className)}
      style={{
        display: 'inline-flex',
        verticalAlign: 'middle',
        width: numSize,
        height: numSize,
        ...style,
      }}
      {...props}
    >
      <div
        className="relative flex items-center justify-center"
        style={{ height: numSize, width: numSize }}
      >
        {bars.map((_, index) => (
          <div
            key={`skiper-spinner-bar-${index}`}
            style={{
              animation: 'skiper-spinner-fade 1.2s linear infinite',
              animationDelay: `${-1.2 + 0.1 * index}s`,
              transform: `rotate(${30 * index}deg) translate(146%)`,
              backgroundColor: color,
              borderRadius: '6px',
              height: '8%',
              position: 'absolute',
              width: '24%',
            }}
          />
        ))}
        <style>{`
          @keyframes skiper-spinner-fade {
            0% { opacity: 1; }
            100% { opacity: 0.15; }
          }
        `}</style>
      </div>
    </div>
  );
};

// ==========================================
// 7. SendIcon (Skiper UI #42)
// Send arrow with slide-out effect
// ==========================================
export interface SendIconProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
}

export const SendIcon: React.FC<SendIconProps> = ({
  size = 18,
  className,
  style,
  onClick,
  ...props
}) => {
  const controls = useAnimation();
  const [animating, setAnimating] = useState(false);

  const triggerAnimation = async () => {
    if (animating) return;
    setAnimating(true);
    await controls.start({
      scale: 0.85,
      x: 0,
      transition: { duration: 0.15, ease: 'easeInOut' },
    });
    await new Promise(r => setTimeout(r, 100));
    await controls.start({
      scale: 0.8,
      x: 35,
      opacity: 0,
      transition: { duration: 0.22, ease: 'easeIn' },
    });
    await controls.set({ scale: 0.85, x: -35, opacity: 0 });
    await controls.start({
      scale: 1,
      x: 0,
      opacity: 1,
      transition: { duration: 0.25, ease: 'easeOut' },
    });
    setAnimating(false);
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    void triggerAnimation();
    if (onClick) onClick(e);
  };

  const numSize = typeof size === 'number' ? size : parseInt(String(size), 10) || 18;

  return (
    <div
      onClick={handleClick}
      onMouseEnter={triggerAnimation}
      className={cn('inline-flex cursor-pointer items-center justify-center overflow-hidden select-none', className)}
      style={{ display: 'inline-flex', verticalAlign: 'middle', ...style }}
      {...props}
    >
      <motion.span animate={controls} style={{ willChange: 'transform', display: 'inline-flex' }}>
        <SendHorizontal size={numSize} />
      </motion.span>
    </div>
  );
};

// ==========================================
// Additional Skiper UI #42 Icons (Complete Collection)
// ==========================================

export const SideBarIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 18 }) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      onClick={() => setOpen(!open)}
      className={cn('inline-flex cursor-pointer items-center justify-center', className)}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect width="18" height="18" x="3" y="3" rx="2" />
        <motion.path
          animate={{ x: open ? 5 : 0 }}
          transition={{ duration: 0.3 }}
          d="M9 3v18"
        />
      </svg>
    </div>
  );
};

export const SourceButton: React.FC<{ className?: string; size?: number }> = ({ className, size = 20 }) => {
  const [active, setActive] = useState(false);
  return (
    <div
      onClick={() => setActive(!active)}
      className={cn('inline-flex cursor-pointer items-center justify-center', className)}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <motion.path d="m18 16 4-4-4-4" animate={{ x: active ? 2 : 0 }} />
        <motion.path d="m6 8-4 4 4 4" animate={{ x: active ? -2 : 0 }} />
        <path d="m14.5 4-5 16" />
      </svg>
    </div>
  );
};

export const LockSourceButton: React.FC<{ className?: string; size?: number }> = ({ className, size = 20 }) => {
  const [locked, setLocked] = useState(true);
  return (
    <div
      onClick={() => setLocked(!locked)}
      className={cn('inline-flex cursor-pointer items-center justify-center', className)}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
        <motion.path
          animate={{ y: locked ? 0 : -3 }}
          transition={{ duration: 0.25 }}
          d="M7 11V7a5 5 0 0 1 10 0v4"
        />
      </svg>
    </div>
  );
};

export const DollerIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 20 }) => {
  const [rotated, setRotated] = useState(false);
  return (
    <div
      onClick={() => setRotated(!rotated)}
      className={cn('inline-flex cursor-pointer items-center justify-center', className)}
    >
      <motion.svg
        animate={{ rotateY: rotated ? 360 : 0 }}
        transition={{ duration: 0.7, ease: 'easeInOut' }}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </motion.svg>
    </div>
  );
};

export const MusicIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 20 }) => {
  const [playing, setPlaying] = useState(false);
  return (
    <div
      onClick={() => setPlaying(!playing)}
      className={cn('inline-flex cursor-pointer items-center justify-center gap-1', className)}
    >
      {[0.4, 0.9, 0.6, 0.8].map((h, i) => (
        <motion.span
          key={i}
          animate={{ scaleY: playing ? [0.3, 1, 0.4] : 0.4 }}
          transition={{ repeat: Infinity, duration: 0.6, delay: i * 0.15 }}
          className="w-1 bg-current rounded-full"
          style={{ height: size, transformOrigin: 'bottom' }}
        />
      ))}
    </div>
  );
};

export const PlusIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 20 }) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      onClick={() => setOpen(!open)}
      className={cn('inline-flex cursor-pointer items-center justify-center', className)}
    >
      <motion.svg
        animate={{ rotate: open ? 45 : 0 }}
        transition={{ duration: 0.25 }}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M5 12h14M12 5v14" />
      </motion.svg>
    </div>
  );
};

export const HamMenuIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 20 }) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      onClick={() => setOpen(!open)}
      className={cn('inline-flex cursor-pointer flex-col justify-center gap-1.5', className)}
      style={{ width: size, height: size }}
    >
      <motion.span
        animate={{ width: open ? '100%' : '60%' }}
        className="h-0.5 bg-current rounded"
      />
      <motion.span className="h-0.5 w-full bg-current rounded" />
      <motion.span
        animate={{ width: open ? '100%' : '40%' }}
        className="h-0.5 bg-current rounded"
      />
    </div>
  );
};

export const MailIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 18 }) => {
  const [shake, setShake] = useState(false);
  return (
    <motion.div
      onClick={() => setShake(true)}
      animate={shake ? { x: [0, -4, 4, -4, 4, 0] } : { x: 0 }}
      onAnimationComplete={() => setShake(false)}
      transition={{ duration: 0.4 }}
      className={cn('inline-flex cursor-pointer items-center justify-center', className)}
    >
      <TriangleAlert size={size} />
    </motion.div>
  );
};

export const WorldIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 18 }) => {
  const [spinning, setSpinning] = useState(true);
  return (
    <div
      onClick={() => setSpinning(!spinning)}
      className={cn('inline-flex cursor-pointer items-center justify-center', className)}
    >
      <Globe size={size} className={cn(spinning && 'animate-spin')} />
    </div>
  );
};

export const BellIcon: React.FC<{ className?: string; size?: number }> = ({ className, size = 18 }) => {
  const [ring, setRing] = useState(false);
  return (
    <motion.div
      onClick={() => setRing(true)}
      animate={ring ? { rotate: [0, -15, 15, -10, 10, 0] } : { rotate: 0 }}
      onAnimationComplete={() => setRing(false)}
      transition={{ duration: 0.5 }}
      className={cn('inline-flex cursor-pointer items-center justify-center', className)}
    >
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
        <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      </svg>
    </motion.div>
  );
};

export const InfoButton: React.FC<{ className?: string; size?: number }> = ({ className, size = 18 }) => {
  return (
    <div className={cn('inline-flex cursor-pointer items-center justify-center', className)}>
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4M12 8h.01" />
      </svg>
    </div>
  );
};

// Aliases for convenient drop-in replacements
export const SkiperLogoutIcon = LogoutIcon;
export const SkiperCopyIcon = CopyIcon;
export const SkiperChevIcon = ChevIcon;
export const SkiperDropdownIcon = ChevIcon;
export const SkiperFileIcon = FileIcon;
export const SkiperAttachmentIcon = FileIcon;
export const SkiperTrashIcon = TrashIcon;
export const SkiperDeleteIcon = TrashIcon;
export const SkiperSpinnerIcon = SpinnerIcon;
export const SkiperLoaderIcon = SpinnerIcon;
export const SkiperSendIcon = SendIcon;

export const Skiper42 = () => {
  return (
    <div className="flex flex-wrap items-center gap-4 p-4 border rounded-xl bg-card">
      <LogoutIcon />
      <CopyIcon copyText="Copied from Skiper UI!" />
      <ChevIcon />
      <FileIcon />
      <TrashIcon />
      <SpinnerIcon />
      <SendIcon />
    </div>
  );
};

export default Skiper42;
