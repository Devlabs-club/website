import React, { useId } from 'react';
import { motion } from 'framer-motion';
import { useStoryMotion } from './motionBits';

const C = 100;
const INNER = 40;
const REACH = 50;
const OUTER = 96;
const EASE = [0.16, 1, 0.3, 1] as const;

function polar(radius: number, hour: number) {
  const angle = (hour / 24) * Math.PI * 2 - Math.PI / 2;
  return { x: C + Math.cos(angle) * radius, y: C + Math.sin(angle) * radius };
}

function arc(radius: number, fromHour: number, toHour: number) {
  const a = polar(radius, fromHour);
  const b = polar(radius, toHour);
  const large = toHour - fromHour > 12 ? 1 : 0;
  return `M${a.x.toFixed(2)} ${a.y.toFixed(2)} A${radius} ${radius} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

const LABELS = [
  { hour: 0, text: '12AM' },
  { hour: 6, text: '6AM' },
  { hour: 12, text: '12PM' },
  { hour: 18, text: '6PM' },
];

/** 24-hour dial: midnight at the top, one tick per hour sized by activity, the peak lit in the rim color. */
export function PeakDial({ buckets, peak, ink, glow }: { buckets: number[]; peak: number; ink: string; glow: string }) {
  const mode = useStoryMotion();
  const live = mode !== 'instant';
  const uid = useId().replace(/:/g, '');
  const hours = Array.from({ length: 24 }, (_, hour) => Math.max(0, Number(buckets[hour]) || 0));
  const max = Math.max(...hours, 1);
  const ticks = hours.map((value, hour) => {
    const share = value / max;
    const tip = INNER + 3 + share * REACH;
    return { hour, share, from: polar(INNER, hour), to: polar(tip, hour), tip: polar(tip + 1.5, hour) };
  });
  const sweepEnd = 0.2 + 23 * 0.028 + 0.5;
  const hot = ticks[peak] ?? ticks[0];

  return (
    <svg viewBox="0 0 200 200" className="block h-full w-full overflow-visible" aria-hidden>
      <defs>
        <radialGradient id={`${uid}-face`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#000" stopOpacity="0.72" />
          <stop offset="70%" stopColor="#000" stopOpacity="0.5" />
          <stop offset="100%" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <filter id={`${uid}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <circle cx={C} cy={C} r={104} fill={`url(#${uid}-face)`} />
      <motion.g
        initial={live ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ duration: live ? 0.4 : 0 }}
      >
        <circle cx={C} cy={C} r={OUTER} fill="none" stroke={ink} strokeOpacity="0.14" strokeWidth="0.6" />
        <circle cx={C} cy={C} r={INNER - 3} fill="none" stroke={ink} strokeOpacity="0.22" strokeWidth="0.6" />
        {Array.from({ length: 96 }, (_, i) => {
          const a = polar(OUTER + 2, i / 4);
          return <circle key={i} cx={a.x} cy={a.y} r={i % 4 === 0 ? 0.75 : 0.35} fill={ink} fillOpacity={i % 4 === 0 ? 0.5 : 0.22} />;
        })}
        {LABELS.map((label) => {
          const at = polar(INNER - 13, label.hour);
          return (
            <text
              key={label.text}
              x={at.x}
              y={at.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill={ink}
              fillOpacity="0.62"
              style={{ fontFamily: '"Space Grotesk", system-ui, sans-serif', fontSize: 7, fontWeight: 500 }}
            >
              {label.text}
            </text>
          );
        })}
      </motion.g>


      {ticks.map((tick) =>
        tick.hour === hot.hour ? null : (
          <motion.line
            key={tick.hour}
            x1={tick.from.x}
            y1={tick.from.y}
            x2={tick.to.x}
            y2={tick.to.y}
            stroke={ink}
            strokeOpacity={0.28 + tick.share * 0.62}
            strokeWidth="4"
            strokeLinecap="round"
            initial={live ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ delay: live ? 0.2 + tick.hour * 0.028 : 0, duration: live ? 0.5 : 0, ease: EASE }}
          />
        )
      )}

      <motion.g
        filter={`url(#${uid}-glow)`}
        initial={live ? { opacity: 0 } : false}
        animate={{ opacity: 1 }}
        transition={{ delay: live ? 0.2 + hot.hour * 0.028 : 0, duration: live ? 0.2 : 0 }}
      >
        <circle cx={hot.tip.x} cy={hot.tip.y} r="11" fill={glow} fillOpacity="0.22" />
        <motion.path
          d={arc(OUTER, hot.hour - 1, hot.hour + 1)}
          fill="none"
          stroke={glow}
          strokeWidth="2.6"
          strokeLinecap="round"
          initial={live ? { pathLength: 0 } : false}
          animate={{ pathLength: 1 }}
          transition={{ delay: live ? sweepEnd : 0, duration: live ? 0.6 : 0, ease: EASE }}
        />
        <motion.line
          x1={hot.from.x}
          y1={hot.from.y}
          x2={hot.to.x}
          y2={hot.to.y}
          stroke={glow}
          strokeWidth="5"
          strokeLinecap="round"
          initial={live ? { pathLength: 0 } : false}
          animate={{ pathLength: 1 }}
          transition={{ delay: live ? 0.2 + hot.hour * 0.028 : 0, duration: live ? 0.55 : 0, ease: EASE }}
        />
        <motion.circle
          cx={hot.tip.x}
          cy={hot.tip.y}
          r="3.2"
          fill="#FFFFFF"
          style={{ transformOrigin: `${hot.tip.x}px ${hot.tip.y}px`, transformBox: 'view-box' }}
          initial={live ? { scale: 0 } : false}
          animate={live ? { scale: [0, 1.8, 1] } : { scale: 1 }}
          transition={{ delay: live ? sweepEnd : 0, duration: live ? 0.6 : 0, ease: EASE }}
        />
      </motion.g>
    </svg>
  );
}
