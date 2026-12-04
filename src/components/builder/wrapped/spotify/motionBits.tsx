import React, { createContext, useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { EASE_BACK, EASE_OUT } from './palette';

export type MotionMode = 'full' | 'fade' | 'instant';

const MotionCtx = createContext<MotionMode>('full');
const PointerCtx = createContext({ x: 0.5, y: 0.5 });

export const PointerProvider: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({
  x,
  y,
  children,
}) => <PointerCtx.Provider value={{ x, y }}>{children}</PointerCtx.Provider>;

export function usePointer() {
  return useContext(PointerCtx);
}

export const StoryMotionProvider: React.FC<{ mode: MotionMode; children: React.ReactNode }> = ({
  mode,
  children,
}) => <MotionCtx.Provider value={mode}>{children}</MotionCtx.Provider>;

export function useStoryMotion() {
  return useContext(MotionCtx);
}

export const Rise: React.FC<{
  delay?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ delay = 0, className, children }) => {
  const mode = useStoryMotion();
  if (mode === 'instant') return <div className={className}>{children}</div>;
  if (mode === 'fade') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className={className}>
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.45, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const Slam: React.FC<{ delay?: number; className?: string; children: React.ReactNode }> = ({
  delay = 1.15,
  className,
  children,
}) => {
  const mode = useStoryMotion();
  if (mode === 'instant') return <div className={className}>{children}</div>;
  if (mode === 'fade') {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className={className}>
        {children}
      </motion.div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, scale: 1.42, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ delay, duration: 0.32, ease: EASE_BACK }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const CountReadout: React.FC<{
  value: number;
  final: string;
  suffix?: string;
  delayMs?: number;
  className?: string;
}> = ({ value, final, suffix = '', delayMs = 400, className }) => {
  const mode = useStoryMotion();
  const decimals = final.includes('.') ? final.split('.')[1]?.replace(/\D/g, '').length || 0 : 0;
  const done = `${final}${suffix}`;
  const digits = decimals > 0 ? 0 : Math.max(1, final.replace(/\D/g, '').length);
  const start = `${decimals > 0 ? (0).toFixed(decimals) : '0'.repeat(digits)}${suffix}`;
  const [text, setText] = useState(mode === 'full' ? start : done);

  useEffect(() => {
    if (mode !== 'full') {
      setText(done);
      return;
    }
    let raf = 0;
    const startAt = performance.now() + delayMs;
    const duration = 1200;
    const tick = (now: number) => {
      if (now < startAt) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const t = Math.min(1, (now - startAt) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      if (t >= 1) {
        setText(done);
        return;
      }
      const shown = decimals > 0 ? (value * eased).toFixed(decimals) : String(Math.round(value * eased)).padStart(digits, '0');
      setText(`${shown}${suffix}`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, final, suffix, delayMs, mode, decimals, digits, done, start]);

  return (
    <span className={`tabular-nums ${className || ''}`} style={{ fontVariantNumeric: 'tabular-nums' }} aria-label={done}>
      {text}
    </span>
  );
};

export function HyphenBits({ text }: { text: string }) {
  const parts = text.split('-');
  if (parts.length === 1) return <>{text}</>;
  return (
    <>
      {parts.map((part, index) => (
        <span key={`${part}-${index}`}>
          {part}
          {index < parts.length - 1 ? (
            <>
              -<wbr />
            </>
          ) : null}
        </span>
      ))}
    </>
  );
}
