import React, { useId } from 'react';
import { useStoryMotion } from './motionBits';

export type WallpaperId = 'cobalt' | 'halftone' | 'ember' | 'violet';

type Theme = {
  base: string;
  bands: [string, string, string, string];
  shade: string;
  deep: string;
  rim: string;
  rim2: string;
  dot: string | null;
};

const THEMES: Record<WallpaperId, Theme> = {
  cobalt: {
    base: '#071433',
    bands: ['#0C2E96', '#1640C8', '#0A2478', '#1236B0'],
    shade: '#06122E',
    deep: '#081838',
    rim: '#FF2D8A',
    rim2: '#FF9AC8',
    dot: null,
  },
  halftone: {
    base: '#070806',
    bands: ['#141610', '#1A1C14', '#10120C', '#161810'],
    shade: '#0A0C08',
    deep: '#080A06',
    rim: '#C6FF3A',
    rim2: '#FF6A1A',
    dot: '#D6FF55',
  },
  ember: {
    base: '#2A1408',
    bands: ['#C4490C', '#E06814', '#A33A0E', '#D25A10'],
    shade: '#4A220C',
    deep: '#3A1A09',
    rim: '#FFF1D6',
    rim2: '#FFE0A8',
    dot: null,
  },
  violet: {
    base: '#100810',
    bands: ['#1C1024', '#24142E', '#160C1C', '#201228'],
    shade: '#0C0610',
    deep: '#120A16',
    rim: '#FF2BD6',
    rim2: '#FFE4F8',
    dot: '#FF5AD8',
  },
};

/** Folded ribbons: straight across, one tight 180° turn, back across. Four of them, stacked. */
const STACK = [
  { c1: 6, turn: 'right' as const, shift: -48, delay: '0s' },
  { c1: 52, turn: 'left' as const, shift: 48, delay: '0.1s' },
  { c1: 98, turn: 'right' as const, shift: -40, delay: '0.18s' },
  { c1: 144, turn: 'left' as const, shift: 40, delay: '0.26s' },
];

const THICK = 20;
const SEPARATION = 26;

type Pt = { x: number; y: number };

function centerline(c1: number, turn: 'left' | 'right'): Pt[] {
  const c2 = c1 + SEPARATION;
  const xFar = turn === 'right' ? -28 : 128;
  const xTurn = turn === 'right' ? 82 : 18;
  const radius = SEPARATION / 2;
  const cy = (c1 + c2) / 2;
  const pts: Pt[] = [];
  const legSteps = 16;
  for (let i = 0; i <= legSteps; i += 1) {
    const t = i / legSteps;
    pts.push({ x: xFar + (xTurn - xFar) * t, y: c1 });
  }
  const arcSteps = 28;
  for (let i = 1; i <= arcSteps; i += 1) {
    const t = i / arcSteps;
    const angle = turn === 'right' ? -Math.PI / 2 + Math.PI * t : -Math.PI / 2 - Math.PI * t;
    pts.push({ x: xTurn + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius });
  }
  for (let i = 1; i <= legSteps; i += 1) {
    const t = i / legSteps;
    pts.push({ x: xTurn + (xFar - xTurn) * t, y: c2 });
  }
  return pts;
}

function offsetSides(pts: Pt[], dist: number) {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < pts.length; i += 1) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    let dx = next.x - prev.x;
    let dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const nx = -dy;
    const ny = dx;
    left.push({ x: pts[i].x + nx * dist, y: pts[i].y + ny * dist });
    right.push({ x: pts[i].x - nx * dist, y: pts[i].y - ny * dist });
  }
  return { left, right };
}

function line(pts: Pt[], first: 'M' | 'L') {
  return pts.map((p, i) => `${i === 0 ? first : 'L'}${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');
}

function folded(c1: number, turn: 'left' | 'right') {
  const pts = centerline(c1, turn);
  const dist = THICK / 2;
  const { left, right } = offsetSides(pts, dist);
  const midY = c1 + SEPARATION / 2;
  const outer = Math.abs(left[0].y - midY) >= Math.abs(right[0].y - midY) ? left : right;
  const fill = `${line(left, 'M')} ${line([...right].reverse(), 'L')} Z`;
  const edge = line(outer, 'M');
  return { fill, edge, top: c1 - dist, bottom: c1 + SEPARATION + dist };
}

function seedShift(seed: string) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 33 + seed.charCodeAt(i)) % 97;
  return { y: (hash % 5) - 2, flip: hash % 2 === 1 };
}

export function RibbonField({
  variant,
  seed,
  subtle = false,
  frozen = false,
}: {
  variant: WallpaperId;
  seed: string;
  subtle?: boolean;
  /** Settled frame, no motion. Used so the share export matches the finished wallpaper. */
  frozen?: boolean;
}) {
  const mode = useStoryMotion();
  const live = mode === 'full' && !frozen;
  const uid = useId().replace(/:/g, '');
  const theme = THEMES[variant];
  const shift = seedShift(seed);
  const bands = STACK.map((band, index) => {
    const turn = shift.flip ? (band.turn === 'right' ? 'left' : 'right') : band.turn;
    const slide = shift.flip ? -band.shift : band.shift;
    const shape = folded(band.c1 + shift.y, turn);
    return { ...band, ...shape, index, turn, slide, color: theme.bands[index], glow: index % 2 === 0 ? theme.rim : theme.rim2 };
  });

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden
      style={{ background: theme.base, opacity: subtle ? 0.5 : 1 }}
    >
      {live ? (
      <style>{`
        .ribbon-live .ribbon-band {
          animation: ribbon-slide 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .ribbon-live .ribbon-rim {
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          animation: ribbon-draw 1.05s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .ribbon-live .ribbon-glint {
          stroke-dasharray: 9 91;
          opacity: 0;
          animation: ribbon-travel 6s linear infinite, ribbon-glint-in 0.3s linear forwards;
        }
        .ribbon-still .ribbon-rim { stroke-dasharray: 100; stroke-dashoffset: 0; }
        .ribbon-still .ribbon-glint { stroke-dasharray: 9 91; stroke-dashoffset: 34; opacity: 1; }
        @keyframes ribbon-slide {
          from { transform: translateX(var(--shift)); }
          to { transform: none; }
        }
        @keyframes ribbon-draw { to { stroke-dashoffset: 0; } }
        @keyframes ribbon-travel { to { stroke-dashoffset: -100; } }
        @keyframes ribbon-glint-in { to { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) {
          .ribbon-live .ribbon-band,
          .ribbon-live .ribbon-rim,
          .ribbon-live .ribbon-glint { animation: none !important; }
          .ribbon-live .ribbon-rim { stroke-dashoffset: 0; }
          .ribbon-live .ribbon-glint { stroke-dasharray: 9 91; stroke-dashoffset: 34; opacity: 1; }
        }
      `}</style>
      ) : null}
      <svg className={live ? 'ribbon-live' : 'ribbon-still'} viewBox="0 0 100 178" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        <defs>
          {bands.map((band) => (
            <linearGradient key={band.index} id={`${uid}-g${band.index}`} x1="0" y1={band.top} x2="0" y2={band.bottom} gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={theme.shade} />
              <stop offset="38%" stopColor={band.color} />
              <stop offset="100%" stopColor={theme.deep} />
            </linearGradient>
          ))}
          {theme.dot ? (
            <>
              <pattern id={`${uid}-dots`} width="1.7" height="1.7" patternUnits="userSpaceOnUse">
                <circle cx="0.7" cy="0.7" r="0.28" fill={theme.dot} />
              </pattern>
              {bands.map((band) => (
                <mask key={band.index} id={`${uid}-m${band.index}`} maskUnits="userSpaceOnUse" x="-40" y="-30" width="180" height="240">
                  <rect x="-40" y="-30" width="180" height="240" fill="black" />
                  <path d={band.edge} fill="none" stroke="white" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" opacity="0.22" />
                  <path d={band.edge} fill="none" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity="0.55" />
                  <path d={band.edge} fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
                </mask>
              ))}
            </>
          ) : null}
        </defs>
        {bands.map((band) => (
          <g key={band.index} className="ribbon-band" style={{ ['--shift' as string]: `${band.slide}px`, animationDelay: band.delay }}>
            <path d={band.fill} fill={`url(#${uid}-g${band.index})`} />
            {theme.dot ? <path d={band.fill} fill={`url(#${uid}-dots)`} mask={`url(#${uid}-m${band.index})`} opacity="0.85" /> : null}
            <path
              className={live ? 'ribbon-rim' : undefined}
              d={band.edge}
              fill="none"
              stroke={band.glow}
              strokeWidth="0.55"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={100}
              strokeDasharray={live ? undefined : '100'}
              strokeDashoffset={live ? undefined : 0}
              style={live ? { animationDelay: `${0.32 + band.index * 0.1}s` } : undefined}
            />
            <path
              className={live ? 'ribbon-glint' : undefined}
              d={band.edge}
              fill="none"
              stroke={band.index % 2 === 0 ? theme.rim2 : theme.rim}
              strokeWidth="0.85"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={live ? undefined : '9 91'}
              strokeDashoffset={live ? undefined : 34}
              opacity={live ? undefined : 1}
              style={live ? { animationDelay: `${1.45 + band.index * 0.45}s, ${1.4 + band.index * 0.45}s` } : undefined}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
