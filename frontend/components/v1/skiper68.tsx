'use client';

import React, { useState, useRef, forwardRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

// ============================================================================
// Skiper UI #68: Animated Character & Number Input
// Ref: https://skiper-ui.com/v1/skiper68
// Interactive inputs with rolling digit/character transitions and smooth reveals
// ============================================================================

export interface AnimatedNumberDisplayProps {
  inputValue: string;
  placeholder?: string;
  className?: string;
  align?: 'left' | 'center' | 'right';
  sizeVariant?: 'sm' | 'md' | 'lg' | 'hero';
}

/**
 * Digit & character animation display powered by Framer Motion rolling spring transition
 */
export const AnimatedDigitOverlay: React.FC<AnimatedNumberDisplayProps> = ({
  inputValue,
  placeholder = '',
  className,
  align = 'left',
  sizeVariant = 'md',
}) => {
  const chars = (inputValue !== null && inputValue !== undefined ? String(inputValue) : '').split('');

  const alignmentClass =
    align === 'center'
      ? 'justify-center text-center'
      : align === 'right'
      ? 'justify-end text-right'
      : 'justify-start text-left';

  const sizeClasses = {
    sm: 'text-xs',
    md: 'text-[13.5px]',
    lg: 'text-base font-medium',
    hero: 'text-[45px] font-semibold tracking-tight',
  }[sizeVariant];

  const slotHeights = {
    sm: 'h-4 leading-4',
    md: 'h-5 leading-5',
    lg: 'h-6 leading-6',
    hero: 'h-[52px] leading-[52px]',
  }[sizeVariant];

  const yOffset = sizeVariant === 'hero' ? 36 : sizeVariant === 'lg' ? 8 : 6;

  return (
    <div
      className={cn(
        'animated-digit-overlay pointer-events-none absolute inset-0 flex items-center overflow-x-auto overflow-y-hidden z-[2] whitespace-nowrap scrollbar-none',
        alignmentClass,
        className
      )}
      aria-hidden="true"
    >
      {chars.length === 0 ? (
        placeholder ? (
          <span className={cn('opacity-40 select-none font-normal text-muted-foreground whitespace-nowrap', sizeClasses)}>
            {placeholder}
          </span>
        ) : null
      ) : (
        <span className={cn('inline-flex items-center font-medium text-foreground whitespace-nowrap', sizeClasses)}>
          {chars.map((char, index) => {
            if (char === ' ') {
              return (
                <span
                  key={`space-slot-${index}`}
                  className="inline-block whitespace-pre select-none"
                  style={{ width: '0.35em' }}
                >
                  &nbsp;
                </span>
              );
            }
            return (
              <span
                key={`slot-${index}`}
                className={cn('inline-flex items-center justify-center overflow-hidden relative', slotHeights)}
              >
                <motion.span
                  key={`char-${index}-${char}`}
                  initial={{ y: yOffset, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -yOffset, opacity: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 500,
                    damping: 38,
                    mass: 0.5,
                  }}
                  className="inline-block whitespace-pre select-none"
                >
                  {char}
                </motion.span>
              </span>
            );
          })}
        </span>
      )}
    </div>
  );
};

// ============================================================================
// Skiper68 Core Component (Direct port from skiper-ui.com)
// ============================================================================

export interface Skiper68CoreProps {
  inputValue?: string;
  setInputValue?: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export const Skiper68Input: React.FC<Skiper68CoreProps> = ({
  inputValue = '',
  setInputValue,
  placeholder = '000',
  className,
}) => {
  const [internalValue, setInternalValue] = useState(inputValue);
  const inputRef = useRef<HTMLInputElement>(null);

  const value = setInputValue !== undefined ? inputValue : internalValue;
  const chars = (value || '').split('');

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    if (setInputValue) {
      setInputValue(next);
    } else {
      setInternalValue(next);
    }
  };

  return (
    <div className={cn('relative overflow-hidden text-center', className)}>
      <input
        ref={inputRef}
        type="text"
        className="inset-0 w-full cursor-pointer text-center text-[45px] font-semibold tracking-tight text-transparent caret-foreground outline-none"
        style={{
          color: 'transparent',
          WebkitTextFillColor: 'transparent',
        }}
        value={value}
        onChange={handleChange}
      />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-[2]">
        {value === '' && (
          <span className="text-[45px] font-semibold tracking-tight opacity-20">
            {placeholder}
          </span>
        )}
        <AnimatePresence initial={false} mode="popLayout">
          {chars.map((char, idx) => (
            <span
              key={`hero-slot-${idx}`}
              className="inline-flex items-center justify-center overflow-hidden relative h-[52px] leading-[52px]"
            >
              <motion.span
                key={`hero-char-${char}-${idx}`}
                className="text-[45px] font-semibold tracking-tight select-none"
                initial={{ y: 45, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -45, opacity: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 450,
                  damping: 24,
                  mass: 0.5,
                }}
              >
                {char === ' ' ? '\u00A0' : char}
              </motion.span>
            </span>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

export const Skiper68: React.FC = () => {
  const [value, setValue] = useState('');
  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-8">
      <div className="-mt-10 mb-12 grid content-start justify-items-center gap-6 text-center">
        <span className="after:to-foreground relative max-w-[14ch] text-xs uppercase leading-tight opacity-40 after:absolute after:left-1/2 after:top-full after:h-16 after:w-px after:bg-gradient-to-b after:from-transparent after:content-['']">
          Try Entering a number
        </span>
      </div>
      <Skiper68Input
        inputValue={value}
        placeholder="000"
        setInputValue={setValue}
        className="text-center"
      />
    </div>
  );
};

// ============================================================================
// Universal Form-Ready Component: SkiperInput (SkiperNumberInput / SkiperTextInput)
// Drop-in replacement for standard HTML inputs (<input type="text">, <input type="number">, etc.).
// Preserves all HTML input attributes, focus management, and backend handlers!
// ============================================================================

export interface SkiperInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
  sizeVariant?: 'sm' | 'md' | 'lg' | 'hero';
  align?: 'left' | 'center' | 'right';
  containerClassName?: string;
  containerStyle?: React.CSSProperties;
}

export const SkiperInput = forwardRef<HTMLInputElement, SkiperInputProps>(
  (
    {
      value: propValue,
      defaultValue,
      onChange,
      onInput,
      onScroll,
      placeholder,
      className,
      style,
      sizeVariant = 'md',
      align = 'left',
      containerClassName,
      containerStyle,
      type = 'text',
      ...restProps
    },
    ref
  ) => {
    const isControlled = propValue !== undefined;
    const [localValue, setLocalValue] = useState<string>(
      defaultValue !== undefined ? String(defaultValue) : ''
    );

    const internalInputRef = useRef<HTMLInputElement | null>(null);
    const overlayWrapperRef = useRef<HTMLDivElement | null>(null);

    const setRefs = useCallback(
      (node: HTMLInputElement | null) => {
        internalInputRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLInputElement | null>).current = node;
        }
      },
      [ref]
    );

    const syncScroll = useCallback(() => {
      if (internalInputRef.current && overlayWrapperRef.current) {
        overlayWrapperRef.current.scrollLeft = internalInputRef.current.scrollLeft;
      }
    }, []);

    const displayValue = isControlled
      ? propValue !== null && propValue !== undefined
        ? String(propValue)
        : ''
      : localValue;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) {
        setLocalValue(e.target.value);
      }
      if (onChange) {
        onChange(e);
      }
      syncScroll();
    };

    const handleInput: React.FormEventHandler<HTMLInputElement> = (e) => {
      if (!isControlled) {
        setLocalValue(e.currentTarget.value);
      }
      if (onInput) {
        (onInput as (event: React.FormEvent<HTMLInputElement>) => void)(e);
      }
      syncScroll();
    };

    const handleScroll: React.UIEventHandler<HTMLInputElement> = (e) => {
      syncScroll();
      if (onScroll) {
        onScroll(e);
      }
    };

    const isHero = sizeVariant === 'hero';

    return (
      <div
        className={cn(
          'skiper-number-input-wrapper relative inline-flex items-center overflow-hidden w-full',
          isHero ? 'justify-center' : '',
          containerClassName
        )}
        style={{
          position: 'relative',
          width: '100%',
          ...containerStyle,
        }}
      >
        {/* Real HTML Input (Receives all typing, validation, tab indexing, events) */}
        <input
          ref={setRefs}
          type={type}
          value={propValue}
          defaultValue={defaultValue}
          onChange={handleChange}
          onInput={handleInput}
          onScroll={handleScroll}
          onKeyUp={syncScroll}
          placeholder=""
          className={cn(
            'skiper-number-native-input w-full outline-none',
            isHero ? 'text-center' : align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left',
            className
          )}
          style={{
            color: 'transparent',
            WebkitTextFillColor: 'transparent',
            caretColor: 'var(--primary-teal, #10b981)',
            background: 'transparent',
            ...style,
          }}
          {...restProps}
        />

        {/* Animated digit/character overlay with Skiper UI 68 rolling transitions */}
        <div
          ref={overlayWrapperRef}
          className="pointer-events-none absolute inset-0 flex items-center overflow-x-auto overflow-y-hidden z-[2] whitespace-nowrap scrollbar-none"
        >
          <AnimatedDigitOverlay
            inputValue={displayValue}
            placeholder={placeholder}
            align={isHero ? 'center' : align}
            sizeVariant={sizeVariant}
            className={isHero ? 'px-0' : undefined}
          />
        </div>
      </div>
    );
  }
);

SkiperInput.displayName = 'SkiperInput';

// Backward-compatible alias exports
export const SkiperNumberInput = SkiperInput;
export const SkiperTextInput = SkiperInput;
export type SkiperNumberInputProps = SkiperInputProps;
export type SkiperTextInputProps = SkiperInputProps;

// ============================================================================
// SkiperTextarea & AnimatedMultiLineOverlay
// Smooth character-roll animation for multiline textareas (e.g. residential address)
// ============================================================================

export interface AnimatedMultiLineOverlayProps {
  inputValue: string;
  placeholder?: string;
  className?: string;
}

export const AnimatedMultiLineOverlay: React.FC<AnimatedMultiLineOverlayProps> = ({
  inputValue,
  placeholder = '',
  className,
}) => {
  const value = inputValue !== null && inputValue !== undefined ? String(inputValue) : '';

  if (value.length === 0) {
    return placeholder ? (
      <span className={cn('opacity-40 select-none font-normal text-muted-foreground whitespace-pre-wrap', className)}>
        {placeholder}
      </span>
    ) : null;
  }

  const lines = value.split('\n');

  return (
    <span className={cn('inline font-medium text-foreground whitespace-pre-wrap select-none', className)}>
      {lines.map((line, lineIdx) => {
        const chars = line.split('');
        return (
          <React.Fragment key={`line-${lineIdx}`}>
            {chars.map((char, charIdx) => {
              if (char === ' ') {
                return (
                  <span key={`sp-${lineIdx}-${charIdx}`} className="inline whitespace-pre">
                    {' '}
                  </span>
                );
              }
              return (
                <motion.span
                  key={`ch-${lineIdx}-${charIdx}-${char}`}
                  initial={{ y: 5, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{
                    type: 'spring',
                    stiffness: 500,
                    damping: 38,
                    mass: 0.5,
                  }}
                  className="inline-block whitespace-pre"
                >
                  {char}
                </motion.span>
              );
            })}
            {lineIdx < lines.length - 1 && <br key={`br-${lineIdx}`} />}
          </React.Fragment>
        );
      })}
    </span>
  );
};

export interface SkiperTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  containerClassName?: string;
  containerStyle?: React.CSSProperties;
}

export const SkiperTextarea = forwardRef<HTMLTextAreaElement, SkiperTextareaProps>(
  (
    {
      value: propValue,
      defaultValue,
      onChange,
      onInput,
      onScroll,
      placeholder,
      className,
      style,
      containerClassName,
      containerStyle,
      rows = 3,
      ...restProps
    },
    ref
  ) => {
    const isControlled = propValue !== undefined;
    const [localValue, setLocalValue] = useState<string>(
      defaultValue !== undefined ? String(defaultValue) : ''
    );

    const internalRef = useRef<HTMLTextAreaElement | null>(null);
    const overlayRef = useRef<HTMLDivElement | null>(null);

    const setRefs = useCallback(
      (node: HTMLTextAreaElement | null) => {
        internalRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          (ref as React.MutableRefObject<HTMLTextAreaElement | null>).current = node;
        }
      },
      [ref]
    );

    const syncScroll = useCallback(() => {
      if (internalRef.current && overlayRef.current) {
        overlayRef.current.scrollTop = internalRef.current.scrollTop;
        overlayRef.current.scrollLeft = internalRef.current.scrollLeft;
      }
    }, []);

    const displayValue = isControlled
      ? propValue !== null && propValue !== undefined
        ? String(propValue)
        : ''
      : localValue;

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (!isControlled) {
        setLocalValue(e.target.value);
      }
      if (onChange) {
        onChange(e);
      }
      syncScroll();
    };

    const handleInput: React.FormEventHandler<HTMLTextAreaElement> = (e) => {
      if (!isControlled) {
        setLocalValue(e.currentTarget.value);
      }
      if (onInput) {
        (onInput as (event: React.FormEvent<HTMLTextAreaElement>) => void)(e);
      }
      syncScroll();
    };

    const handleScroll: React.UIEventHandler<HTMLTextAreaElement> = (e) => {
      syncScroll();
      if (onScroll) {
        onScroll(e);
      }
    };

    return (
      <div
        className={cn('skiper-textarea-wrapper relative block w-full', containerClassName)}
        style={{
          position: 'relative',
          width: '100%',
          display: 'block',
          ...containerStyle,
        }}
      >
        <textarea
          ref={setRefs}
          rows={rows}
          value={propValue}
          defaultValue={defaultValue}
          onChange={handleChange}
          onInput={handleInput}
          onScroll={handleScroll}
          onKeyUp={syncScroll}
          placeholder=""
          className={cn('skiper-textarea-native w-full outline-none block', className)}
          style={{
            color: 'transparent',
            WebkitTextFillColor: 'transparent',
            caretColor: 'var(--primary-teal, #10b981)',
            background: 'transparent',
            position: 'relative',
            zIndex: 1,
            ...style,
          }}
          {...restProps}
        />

        <div
          ref={overlayRef}
          className={cn(
            'pointer-events-none absolute inset-0 overflow-hidden z-[2] select-none break-words whitespace-pre-wrap',
            className
          )}
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            overflow: 'hidden',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            overflowWrap: 'break-word',
            zIndex: 2,
            background: 'transparent',
            borderColor: 'transparent',
            boxShadow: 'none',
            color: 'inherit',
            ...style,
          }}
          aria-hidden="true"
        >
          <AnimatedMultiLineOverlay
            inputValue={displayValue}
            placeholder={placeholder}
          />
        </div>
      </div>
    );
  }
);

SkiperTextarea.displayName = 'SkiperTextarea';

// ============================================================================
// Single Digit Animated OTP Box (Skiper UI 68 digit animation)
// ============================================================================

export interface SkiperOtpDigitProps extends React.InputHTMLAttributes<HTMLInputElement> {
  digit: string;
}

export const SkiperOtpDigit = forwardRef<HTMLInputElement, SkiperOtpDigitProps>(
  ({ digit, className, style, ...props }, ref) => {
    return (
      <input
        ref={ref}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={1}
        value={digit}
        className={cn(className, 'skiper-otp-native')}
        style={{ caretColor: 'transparent', ...style }}
        {...props}
      />
    );
  }
);

SkiperOtpDigit.displayName = 'SkiperOtpDigit';

export default Skiper68;
