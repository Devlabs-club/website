import React from 'react';
import { motion } from 'framer-motion';
import { useStoryMotion } from './motionBits';

const LEVELS = 5;
const AXIS = ['12AM', '6AM', '12PM', '6PM', '12AM'];

/** 24 stepped bars, one per hour, built from square blocks so they match the stepped frames. */
export function PeakStrip({
  buckets,
  peak,
  peakLabel,
  ink,
  hot,
}: {
  buckets: number[];
  peak: number;
  peakLabel: string;
  ink: string;
  /** Bottom → top colors for the peak bar's blocks. */
  hot: [string, string];
}) {
  const mode = useStoryMotion();
  const live = mode !== 'instant';
  const hours = Array.from({ length: 24 }, (_, hour) => Math.max(0, Number(buckets[hour]) || 0));
  const max = Math.max(...hours, 1);
  const levels = hours.map((value) => (value > 0 ? Math.max(1, Math.round((value / max) * LEVELS)) : 0));

  return (
    <div className="w-full" role="img" aria-label={`Coding activity by hour of day, peaking at ${peakLabel}.`}>
      <div className="flex h-[52cqw] items-end gap-[0.42cqw]">
        {levels.map((level, hour) => {
          const isPeak = hour === peak;
          return (
            <div key={hour} className="flex h-full flex-1 flex-col-reverse gap-[0.42cqw]">
              {level === 0 ? (
                <div className="h-[1.1cqw] w-full" style={{ background: ink, opacity: 0.28 }} />
              ) : (
                Array.from({ length: level }, (_, step) => {
                  const t = level > 1 ? step / (LEVELS - 1) : 0;
                  const style = {
                    height: `calc((100% - ${(LEVELS - 1) * 0.42}cqw) / ${LEVELS})`,
                    background: isPeak ? `color-mix(in srgb, ${hot[1]} ${Math.round(t * 100)}%, ${hot[0]})` : ink,
                    opacity: isPeak ? 1 : 0.92,
                  };
                  return live ? (
                    <motion.div
                      key={step}
                      className="w-full origin-bottom"
                      style={style}
                      initial={{ scaleY: 0, opacity: 0 }}
                      animate={{ scaleY: 1, opacity: style.opacity }}
                      transition={{ delay: 0.78 + hour * 0.022 + step * 0.05, duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                    />
                  ) : (
                    <div key={step} className="w-full" style={style} />
                  );
                })
              )}
            </div>
          );
        })}
      </div>
      <div className="relative mt-[1.8cqw] h-[4.4cqw] font-grotesk text-[3.6cqw] font-semibold tracking-[0.04em]" style={{ color: ink }}>
        {AXIS.map((label, index) => (
          <span
            key={index}
            className="absolute top-0 whitespace-nowrap opacity-70"
            style={{
              left: `${index * 25}%`,
              transform: index === 0 ? 'none' : index === AXIS.length - 1 ? 'translateX(-100%)' : 'translateX(-50%)',
            }}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
