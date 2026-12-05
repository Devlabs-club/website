import React, { useId } from 'react';
import { useStoryMotion } from './motionBits';

export type FrameShape = 'holo' | 'diamond' | 'hourglass' | 'tunnel' | 'corners' | 'flat';
export type FrameTone = 'green' | 'pink' | 'cyanViolet' | 'blue' | 'redPink' | 'darkGreen';

export type FrameSpec = {
  shape: FrameShape;
  tone: FrameTone;
  /** Open center color. Black, or one flat saturated color for the flat shape. */
  field: string;
};

/** Each block is a vertical gradient strip: dark edge → hot middle → bright tip. */
const TONES: Record<FrameTone, [string, string, string]> = {
  green: ['#023A17', '#19F25A', '#D8FF3A'],
  pink: ['#C2187A', '#FF2A2A', '#FF4FB0'],
  cyanViolet: ['#7A2CFF', '#2F5BFF', '#41EEFF'],
  blue: ['#141A8C', '#1F4BFF', '#5ED0FF'],
  redPink: ['#B3120E', '#FF2A1F', '#FF9AD0'],
  darkGreen: ['#000000', '#0B4A22', '#13A04A'],
};

const W = 90;
const H = 160;
const STEP = 7.5;

type Edge = 'top' | 'bottom' | 'left' | 'right';
type Block = { x: number; y: number; w: number; h: number; edge: Edge; order: number };

function blocksFor(shape: FrameShape): Block[] {
  const blocks: Block[] = [];
  if (shape === 'diamond') {
    for (let j = 0; j < 6; j += 1) {
      const h = STEP * (6 - j);
      for (const x of [j * STEP, W - (j + 1) * STEP]) {
        blocks.push({ x, y: 0, w: STEP, h, edge: 'top', order: j });
        blocks.push({ x, y: H - h, w: STEP, h, edge: 'bottom', order: j });
      }
    }
  } else if (shape === 'hourglass') {
    for (let k = 0; k < 5; k += 1) {
      const inset = k * 9;
      blocks.push({ x: inset, y: k * STEP, w: W - inset * 2, h: STEP + 0.4, edge: 'top', order: k });
      blocks.push({ x: inset, y: H - (k + 1) * STEP - 0.4, w: W - inset * 2, h: STEP + 0.4, edge: 'bottom', order: k });
    }
  } else if (shape === 'corners') {
    for (let j = 0; j < 8; j += 1) {
      const h = STEP * (8 - j);
      blocks.push({ x: j * STEP, y: 0, w: STEP, h, edge: 'top', order: j });
      blocks.push({ x: W - (j + 1) * STEP, y: H - h, w: STEP, h, edge: 'bottom', order: j });
    }
  } else if (shape === 'flat') {
    const rowH = 9;
    for (let r = 0; r < 4; r += 1) {
      const w = STEP * (4 - r) * 1.2;
      blocks.push({ x: 0, y: r * rowH, w, h: rowH, edge: 'left', order: r });
      blocks.push({ x: W - w, y: r * rowH, w, h: rowH, edge: 'right', order: r });
      blocks.push({ x: 0, y: H - (r + 1) * rowH, w, h: rowH, edge: 'left', order: r });
      blocks.push({ x: W - w, y: H - (r + 1) * rowH, w, h: rowH, edge: 'right', order: r });
    }
  } else if (shape === 'holo') {
    for (let j = 0; j < 12; j += 1) {
      const h = 66 + Math.abs(j - 5.5) * 4.8;
      blocks.push({ x: j * STEP, y: 0, w: STEP + 0.3, h, edge: 'top', order: Math.abs(j - 5.5) });
    }
  }
  return blocks;
}

const TUNNEL_RINGS = 5;
const RING_X = 2.4;
const RING_Y = 3.4;

function hexToRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mix(a: string, b: string, t: number) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}

function ringColor(tone: [string, string, string], i: number) {
  const t = i / (TUNNEL_RINGS - 1);
  return t <= 0.5 ? mix(tone[2], tone[1], t * 2) : mix(tone[1], tone[0], (t - 0.5) * 2);
}

function slideFrom(block: Block) {
  if (block.edge === 'top') return `translate(0px, ${-(block.y + block.h)}px)`;
  if (block.edge === 'bottom') return `translate(0px, ${H - block.y}px)`;
  if (block.edge === 'left') return `translate(${-(block.x + block.w)}px, 0px)`;
  return `translate(${W - block.x}px, 0px)`;
}

/** Extra content padding (cqw) so text stays inside the open center. */
export function frameInset(shape: FrameShape) {
  return shape === 'tunnel' ? { x: 8, y: 6 } : { x: 0, y: 0 };
}

/** Stepped gradient frames: blocks stack in from the edges around an open, high-contrast center. */
export function StepField({ frame }: { frame: FrameSpec }) {
  const mode = useStoryMotion();
  const live = mode === 'full';
  const uid = useId().replace(/:/g, '');
  const tone = TONES[frame.tone];
  const blocks = blocksFor(frame.shape);
  const drift = (id: string, values: string) =>
    live ? <animate attributeName="offset" values={values} dur="5s" begin="1.4s" repeatCount="indefinite" key={id} /> : null;

  const gradient = (id: string, flip: boolean) => (
    <linearGradient id={id} x1="0" y1={flip ? '1' : '0'} x2="0" y2={flip ? '0' : '1'}>
      <stop offset="0" stopColor={tone[0]} />
      <stop offset="0.55" stopColor={tone[1]}>
        {drift(`${id}-d`, '0.55;0.68;0.55')}
      </stop>
      <stop offset="1" stopColor={tone[2]} />
    </linearGradient>
  );
  const horizontal = (id: string, flip: boolean) => (
    <linearGradient id={id} x1={flip ? '1' : '0'} y1="0" x2={flip ? '0' : '1'} y2="0">
      <stop offset="0" stopColor={tone[0]} />
      <stop offset="0.55" stopColor={tone[1]}>
        {drift(`${id}-d`, '0.55;0.7;0.55')}
      </stop>
      <stop offset="1" stopColor={tone[2]} />
    </linearGradient>
  );
  const fillFor = (edge: Edge) => `url(#${uid}-${edge})`;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden style={{ background: frame.field }}>
      {live ? (
        <style>{`
          .sf-live .sf-b { animation: sf-in 0.62s cubic-bezier(0.16, 1, 0.3, 1) both; }
          .sf-live .sf-ring { animation: sf-zoom 0.7s cubic-bezier(0.16, 1, 0.3, 1) both; transform-box: view-box; transform-origin: 45px 80px; }
          .sf-live .sf-flow { animation: sf-flow 14s linear infinite alternate; }
          @keyframes sf-in { from { transform: var(--from); } to { transform: none; } }
          @keyframes sf-zoom { from { transform: scale(1.18); opacity: 0; } to { transform: none; opacity: 1; } }
          @keyframes sf-flow { from { transform: translate(-60px, -40px) rotate(0deg); } to { transform: translate(0px, 0px) rotate(8deg); } }
          @media (prefers-reduced-motion: reduce) {
            .sf-live .sf-b, .sf-live .sf-ring, .sf-live .sf-flow { animation: none !important; }
          }
        `}</style>
      ) : null}
      <svg className={live ? 'sf-live' : 'sf-still'} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
        <defs>
          {gradient(`${uid}-top`, false)}
          {gradient(`${uid}-bottom`, true)}
          {horizontal(`${uid}-left`, false)}
          {horizontal(`${uid}-right`, true)}
          {frame.shape === 'tunnel'
            ? Array.from({ length: TUNNEL_RINGS }, (_, i) => {
                const color = ringColor(tone, i);
                return (
                  <linearGradient key={i} id={`${uid}-r${i}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={mix(tone[2], '#000000', 0.15 + i * 0.12)} />
                    <stop offset="0.5" stopColor={color}>
                      {drift(`r${i}`, `0.5;${0.38 + i * 0.05};0.5`)}
                    </stop>
                    <stop offset="1" stopColor={mix(tone[0], '#000000', 0.2 + i * 0.12)} />
                  </linearGradient>
                );
              })
            : null}
          {frame.shape === 'holo' ? (
            <>
              <linearGradient id={`${uid}-holo-band`} x1="-20" y1="-10" x2="18" y2="34" gradientUnits="userSpaceOnUse" spreadMethod="reflect">
                <stop offset="0" stopColor="#A6F4FF" />
                <stop offset="0.3" stopColor="#FFC4EE" />
                <stop offset="0.55" stopColor="#E6FFB0" />
                <stop offset="0.8" stopColor="#B9A8FF" />
                <stop offset="1" stopColor="#7FE8FF" />
              </linearGradient>
              <filter id={`${uid}-liquid`} x="-20%" y="-20%" width="140%" height="140%">
                <feTurbulence type="fractalNoise" baseFrequency="0.022 0.03" numOctaves="2" seed="7" />
                <feDisplacementMap in="SourceGraphic" scale="58" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <radialGradient id={`${uid}-sheen`} cx="0.3" cy="0.25" r="0.6">
                <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.75" />
                <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>
              <mask id={`${uid}-holo-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                {blocks.map((block, i) => (
                  <rect
                    key={i}
                    className="sf-b"
                    x={block.x}
                    y={block.y}
                    width={block.w}
                    height={block.h}
                    fill="#FFFFFF"
                    style={{ ['--from' as string]: slideFrom(block), animationDelay: `${0.05 + block.order * 0.06}s` }}
                  />
                ))}
              </mask>
            </>
          ) : null}
        </defs>

        {frame.shape === 'holo' ? (
          <g mask={`url(#${uid}-holo-mask)`}>
            <g filter={`url(#${uid}-liquid)`}>
              <g className="sf-flow">
                <rect x={-80} y={-60} width={W + 160} height={H + 120} fill={`url(#${uid}-holo-band)`} />
              </g>
            </g>
            <rect x="0" y="0" width={W} height={H} fill={`url(#${uid}-sheen)`} />
          </g>
        ) : null}

        {frame.shape === 'tunnel'
          ? Array.from({ length: TUNNEL_RINGS }, (_, i) => (
              <rect
                key={i}
                className="sf-ring"
                x={i * RING_X}
                y={i * RING_Y}
                width={W - i * RING_X * 2}
                height={H - i * RING_Y * 2}
                fill={`url(#${uid}-r${i})`}
                style={{ animationDelay: `${0.04 + i * 0.08}s` }}
              />
            ))
          : null}
        {frame.shape === 'tunnel' ? (
          <rect
            className="sf-ring"
            x={TUNNEL_RINGS * RING_X}
            y={TUNNEL_RINGS * RING_Y}
            width={W - TUNNEL_RINGS * RING_X * 2}
            height={H - TUNNEL_RINGS * RING_Y * 2}
            fill={frame.field}
            style={{ animationDelay: `${0.04 + TUNNEL_RINGS * 0.08}s` }}
          />
        ) : null}

        {frame.shape !== 'holo' && frame.shape !== 'tunnel'
          ? blocks.map((block, i) => (
              <rect
                key={i}
                className="sf-b"
                x={block.x}
                y={block.y}
                width={block.w + 0.02}
                height={block.h}
                fill={fillFor(block.edge)}
                style={{ ['--from' as string]: slideFrom(block), animationDelay: `${0.06 + block.order * 0.07}s` }}
              />
            ))
          : null}
      </svg>
    </div>
  );
}
