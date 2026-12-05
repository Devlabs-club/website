import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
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

/** Slides big type up through a mask. Starts late so the stepped frame lands first. Static when motion is off. */
export const MaskIn: React.FC<{ delay?: number; className?: string; children: React.ReactNode }> = ({
  delay = 0,
  className,
  children,
}) => {
  const mode = useStoryMotion();
  if (mode !== 'full') return <div className={className}>{children}</div>;
  return (
    <div className={className ? `overflow-hidden ${className}` : 'overflow-hidden'}>
      <motion.div
        initial={{ y: '115%' }}
        animate={{ y: '0%' }}
        transition={{ delay, duration: 0.62, ease: EASE_OUT }}
      >
        {children}
      </motion.div>
    </div>
  );
};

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

type CountParts = { prefix: string; suffix: string; value: number; decimals: number; grouped: boolean };

const NUMBER_SOURCE = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?`;
const NUMBER = new RegExp(NUMBER_SOURCE);

function parseCount(label: string): CountParts | null {
  const match = label.match(NUMBER);
  if (!match || match.index == null) return null;
  const digits = match[0];
  return {
    prefix: label.slice(0, match.index),
    suffix: label.slice(match.index + digits.length),
    value: Number(digits.replace(/,/g, '')) || 0,
    decimals: digits.includes('.') ? digits.split('.')[1].length : 0,
    grouped: digits.includes(','),
  };
}

function formatCount(value: number, parts: CountParts) {
  if (parts.grouped) {
    return value.toLocaleString('en-US', { minimumFractionDigits: parts.decimals, maximumFractionDigits: parts.decimals });
  }
  return value.toFixed(parts.decimals);
}

/** Every digit sits in a 1ch box: Anton has no tabular figures, and its "1" is narrower than the rest. */
function Digits({ text, tracking }: { text: string; tracking: number }) {
  return (
    <>
      {Array.from(text).map((char, index) =>
        /\d/.test(char) ? (
          <span
            key={index}
            className="inline-block text-center"
            style={{ width: tracking ? `calc(1ch + ${tracking}em)` : '1ch', letterSpacing: 0 }}
          >
            {char}
          </span>
        ) : (
          <React.Fragment key={index}>{char}</React.Fragment>
        )
      )}
    </>
  );
}

/**
 * Counts the number inside a label ("9.8B", "88%", "2PM", "1,204") up from `from`, keeping its
 * prefix and suffix on screen the whole time. Reserves the final width so nothing reflows.
 * Pass `value` + `format` to count a number whose label is derived from it (e.g. hour → "2PM").
 */
export const CountUp: React.FC<{
  label: string;
  from?: number;
  delayMs?: number;
  durationMs?: number;
  /** Letter-spacing of the surrounding type, in em, so digit boxes keep its rhythm. */
  tracking?: number;
  align?: 'start' | 'end';
  value?: number;
  format?: (value: number) => string;
}> = ({ label, from = 0, delayMs = 300, durationMs = 1300, tracking = 0, align = 'start', value: rawValue, format }) => {
  const mode = useStoryMotion();
  const parts = useMemo<CountParts | null>(
    () =>
      format && rawValue != null
        ? { prefix: '', suffix: '', value: rawValue, decimals: 0, grouped: false }
        : parseCount(label),
    [label, format, rawValue]
  );
  const target = parts?.value ?? 0;
  const start = Math.min(from, target);
  const [value, setValue] = useState(mode === 'full' ? start : target);

  useEffect(() => {
    if (mode !== 'full' || !parts) {
      setValue(target);
      return;
    }
    setValue(start);
    let raf = 0;
    const startAt = performance.now() + delayMs;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - startAt) / durationMs));
      const eased = t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
      const scale = 10 ** parts.decimals;
      setValue(t >= 1 ? target : Math.round((start + (target - start) * eased) * scale) / scale);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, parts, target, start, delayMs, durationMs]);

  if (!parts) return <>{label}</>;
  const render = (n: number) => (
    <>
      {parts.prefix}
      <Digits text={format ? format(n) : formatCount(n, parts)} tracking={tracking} />
      {parts.suffix}
    </>
  );
  return (
    <>
      <span className="sr-only">{label}</span>
      <span aria-hidden className="inline-grid tabular-nums" style={{ justifyItems: align }}>
        <span style={{ gridArea: '1 / 1', visibility: 'hidden' }}>{render(target)}</span>
        <span style={{ gridArea: '1 / 1' }}>{render(value)}</span>
      </span>
    </>
  );
};

/** Counts every number in a sentence ("96% of your sessions.") and leaves the words alone. */
export function CountText({ text, delayMs = 450 }: { text: string; delayMs?: number }) {
  const pieces = text.split(new RegExp(`((?:${NUMBER_SOURCE})%?)`));
  if (pieces.length === 1) return <>{text}</>;
  return (
    <>
      {pieces.map((piece, index) =>
        index % 2 === 1 ? <CountUp key={index} label={piece} delayMs={delayMs} /> : <React.Fragment key={index}>{piece}</React.Fragment>
      )}
    </>
  );
}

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
