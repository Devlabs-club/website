import React, { createContext, useContext, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { StoryCard, StoryModel } from './deriveStory';
import { heroCqw } from './deriveStory';
import { agentSwatch, EASE_BACK, EASE_OUT, type CardPalette, type PosterVariantId } from './palette';
import { CountReadout, HyphenBits, Rise, Slam, usePointer, useStoryMotion } from './motionBits';
import { SharePoster } from './SharePoster';

function Sticker({
  bg,
  ink,
  rotate = -2,
  children,
}: {
  bg: string;
  ink: string;
  rotate?: number;
  children: React.ReactNode;
}) {
  return (
    <span
      className="inline-flex items-center px-[0.7em] py-[0.38em] font-mono text-[3cqw] font-bold uppercase tracking-[0.12em]"
      style={{ background: bg, color: ink, transform: `rotate(${rotate}deg)` }}
    >
      {children}
    </span>
  );
}

const PlaceCtx = createContext({ index: 1, total: 1 });

function Frame({
  kicker,
  ink,
  children,
}: {
  kicker: string;
  ink: string;
  children: React.ReactNode;
}) {
  const { index, total } = useContext(PlaceCtx);
  return (
    <div className="relative z-10 flex h-full flex-col px-[6.5cqw] pb-[4.8cqw] pt-[13.5cqw]">
      <div className="flex items-center gap-[2cqw]">
        <span className="inline-flex h-[8cqw] w-[8cqw] shrink-0 items-center justify-center rounded-[1.6cqw] bg-white shadow-[0_6px_16px_rgba(0,0,0,0.12)]">
          <img src="/logo.png" alt="" className="h-[5.2cqw] w-[5.2cqw] object-contain" />
        </span>
        <p className="font-mono text-[2.7cqw] font-bold uppercase tracking-[0.16em]" style={{ color: ink }}>
          {kicker}
        </p>
      </div>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      <div
        className="mt-[2cqw] flex items-end justify-between gap-3 font-mono text-[2.5cqw] font-semibold leading-tight"
        style={{ color: ink }}
      >
        <p className="max-w-[74%]">Verified by approved local agent analysis</p>
        <p>
          {index}/{total}
        </p>
      </div>
    </div>
  );
}

function BigType({
  text,
  color,
  shadow,
}: {
  text: string;
  color: string;
  shadow?: string;
}) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines = words.length > 1 && words.length <= 4 ? words : [text];
  const size = heroCqw(lines.join(' '));
  return (
    <h2
      className="font-gatwick font-black uppercase leading-[0.84] tracking-[-0.05em]"
      style={{ color, fontSize: `${size}cqw`, textShadow: shadow, wordBreak: 'normal', overflowWrap: 'normal' }}
    >
      {lines.map((line, index) => (
        <span key={`${line}-${index}`} className="block">
          <HyphenBits text={line} />
        </span>
      ))}
    </h2>
  );
}

function IntroView({ card, palette }: { card: Extract<StoryCard, { id: 'intro' }>; palette: CardPalette }) {
  const mode = useStoryMotion();
  return (
    <Frame kicker="Proof-of-work edition" ink={palette.ink}>
      <div className="relative flex flex-1 flex-col justify-center">
        <Rise delay={0.12}>
          <p className="font-gatwick text-[4.4cqw] font-bold" style={{ color: palette.ink }}>
            DevLabs
          </p>
        </Rise>
        <Slam delay={0.28} className="relative mt-[2cqw]">
          <BigType text="Agent Wrapped" color={palette.ink} shadow={`0.06em 0.06em 0 ${palette.accent}`} />
        </Slam>
        <Rise delay={0.55} className="relative mt-[4cqw]">
          <p className="max-w-[22ch] font-gatwick text-[5.4cqw] font-black leading-[1.05]" style={{ color: palette.ink }}>
            {card.name ? `${card.name}, how you build.` : 'How you build.'}
          </p>
        </Rise>
        <Rise delay={0.7}>
          <p className="mt-[3cqw] max-w-[28ch] text-[3.6cqw] font-semibold leading-snug" style={{ color: palette.ink }}>
            {card.proof}
          </p>
        </Rise>
      </div>
      <Rise delay={0.9}>
        <p
          className="font-mono text-[3.2cqw] font-bold uppercase tracking-[0.18em]"
          style={{
            color: palette.ink,
            animation: mode === 'full' ? 'wrapped-tap 1.1s ease-in-out infinite' : undefined,
          }}
        >
          Tap to begin →
        </p>
      </Rise>
    </Frame>
  );
}

function HoursView({ card, palette }: { card: Extract<StoryCard, { id: 'hours' }>; palette: CardPalette }) {
  const mode = useStoryMotion();
  const numeric = Number(card.heroLabel.replace(/,/g, ''));
  return (
    <Frame kicker="Time with agents" ink={palette.ink}>
      <div className="flex flex-1 flex-col justify-center">
        <Rise>
          <p className="max-w-[18ch] font-gatwick text-[5cqw] font-bold leading-[1.05]" style={{ color: palette.ink }}>
            You sat down with your agents for…
          </p>
        </Rise>
        <Slam className="mt-[2cqw]">
          <p
            className="font-gatwick font-black leading-[0.8] tracking-[-0.06em]"
            style={{ color: palette.ink, fontSize: `${heroCqw(card.heroLabel)}cqw`, textShadow: `0.04em 0.05em 0 ${palette.accent}` }}
          >
            <CountReadout value={Number.isFinite(numeric) ? numeric : card.hero} final={card.heroLabel} />
          </p>
        </Slam>
        <Rise delay={1.35}>
          <p className="mt-[1cqw] font-gatwick text-[7.2cqw] font-black uppercase leading-[0.9] tracking-[-0.04em]">
            Hours with agents
          </p>
          <div className="mt-[3cqw] flex flex-wrap items-center gap-[2cqw]">
            <Sticker bg={palette.accent} ink="#FFFFFF" rotate={-2}>
              {card.periodLabel}
            </Sticker>
            {card.estimated ? (
              <Sticker bg={palette.ink} ink={palette.bg} rotate={2}>
                Estimated
              </Sticker>
            ) : null}
          </div>
          {card.proof ? (
            <p className="mt-[3cqw] max-w-[26ch] text-[3.8cqw] font-semibold leading-snug">{card.proof}</p>
          ) : null}
        </Rise>
        {card.longestLabel ? (
          <Rise delay={1.5} className="mt-[3cqw]">
            <Sticker bg={palette.accent2} ink="#0B0B0F" rotate={1.5}>
              Longest session {card.longestLabel}
            </Sticker>
          </Rise>
        ) : null}
        {card.blockCount ? (
          <div className="mt-[4cqw] flex max-w-[92%] flex-wrap gap-[1cqw]" aria-hidden>
            {Array.from({ length: card.blockCount }, (_, index) =>
              mode === 'full' ? (
                <motion.span
                  key={index}
                  className="h-[2.3cqw] w-[2.3cqw]"
                  style={{ background: index % 6 === 5 ? palette.accent2 : palette.accent }}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 1.45 + index * 0.018, duration: 0.22, ease: EASE_OUT }}
                />
              ) : (
                <span
                  key={index}
                  className="h-[2.3cqw] w-[2.3cqw]"
                  style={{ background: index % 6 === 5 ? palette.accent2 : palette.accent }}
                />
              )
            )}
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

function TokensView({ card, palette }: { card: Extract<StoryCard, { id: 'tokens' }>; palette: CardPalette }) {
  const mode = useStoryMotion();
  const numeric = Number(card.totalLabel.replace(/[^\d.]/g, ''));
  const suffix = card.totalLabel.replace(/[\d.]/g, '');
  return (
    <Frame kicker="Token volume" ink={palette.ink}>
      <div className="flex flex-1 flex-col">
        <Rise>
          <p className="font-gatwick text-[4.6cqw] font-bold leading-tight">Your agents read and wrote…</p>
        </Rise>
        <Slam>
          <p
            className="mt-[1cqw] font-gatwick font-black leading-[0.82] tracking-[-0.06em]"
            style={{ fontSize: `${heroCqw(card.totalLabel)}cqw`, textShadow: `0.045em 0.05em 0 ${palette.accent}` }}
          >
            <CountReadout value={Number.isFinite(numeric) ? numeric : card.total} final={card.totalLabel} suffix={suffix} />
          </p>
          <p className="font-gatwick text-[8cqw] font-black uppercase leading-[0.9]">Tokens</p>
        </Slam>
        <Rise delay={1.35} className="mt-[2cqw]">
          {card.retailLabel ? (
            <p className="max-w-[28ch] text-[3.6cqw] font-bold leading-snug">
              Worth about {card.retailLabel} at retail API prices. Not money spent.
            </p>
          ) : null}
          {card.cacheLabel ? (
            <div className="mt-[2.5cqw]">
              <Sticker bg={palette.accent} ink={palette.ink} rotate={-1}>
                {card.cacheLabel}
              </Sticker>
            </div>
          ) : null}
        </Rise>
        {card.lines.length ? (
          <div className="mt-auto border-[0.45cqw] border-[#0B0B0F] bg-[#FFF4E0] px-[3cqw] py-[2.4cqw] text-[#0B0B0F] shadow-[0.6cqw_0.6cqw_0_#0B0B0F]">
            <p className="font-mono text-[2.4cqw] font-bold uppercase tracking-[0.14em]">Token receipt</p>
            <div className="mt-[1.6cqw] space-y-[1.1cqw]">
              {card.lines.map((line, index) => {
                const row = (
                  <div className="flex items-baseline gap-[1.5cqw] font-mono text-[3cqw] font-bold">
                    <span className="max-w-[46%] truncate">{line.agent}</span>
                    <span className="mb-[0.3cqw] min-w-[1.2cqw] flex-1 border-b border-dotted border-[#0B0B0F]/50" />
                    <span className="tabular-nums">
                      {line.label} {line.shareLabel}
                    </span>
                  </div>
                );
                if (mode !== 'full') return <div key={line.agent}>{row}</div>;
                return (
                  <motion.div
                    key={line.agent}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.55 + index * 0.08, duration: 0.35, ease: EASE_OUT }}
                  >
                    {row}
                  </motion.div>
                );
              })}
              <div className="flex items-baseline justify-between border-t-[0.35cqw] border-[#0B0B0F] pt-[1.2cqw] font-mono text-[3.2cqw] font-black">
                <span>Total</span>
                <span>{card.totalLabel}</span>
              </div>
            </div>
            {card.moreCount > 0 ? (
              <p className="mt-[1.2cqw] font-mono text-[2.5cqw] font-bold">+{card.moreCount} more in the upload</p>
            ) : null}
            {card.cursorEstimated ? (
              <p className="mt-[1.2cqw] text-[2.8cqw] font-semibold leading-snug">
                Cursor tokens are estimated from active time.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

function ModelView({ card, palette }: { card: Extract<StoryCard, { id: 'model' }>; palette: CardPalette }) {
  const mode = useStoryMotion();
  return (
    <Frame kicker="Top model" ink={palette.ink}>
      <div className="flex flex-1 flex-col justify-center">
        <Rise>
          <p className="font-gatwick text-[4.8cqw] font-bold leading-tight" style={{ color: '#FFFFFF' }}>
            Your most trusted model was…
          </p>
        </Rise>
        <Slam className="relative mt-[2cqw]">
          {mode === 'full' ? (
            <motion.svg
              viewBox="0 0 64 40"
              className="mb-[1cqw] h-[8cqw] w-[12cqw]"
              aria-hidden
              initial={{ y: -36, opacity: 0, rotate: -16 }}
              animate={{ y: 0, opacity: 1, rotate: -6 }}
              transition={{ delay: 1.28, duration: 0.45, ease: EASE_BACK }}
            >
              <path d="M4 32 L14 10 L24 26 L32 6 L42 26 L52 12 L60 32 Z" fill={palette.accent2} />
              <rect x="4" y="32" width="56" height="6" fill={palette.accent} />
            </motion.svg>
          ) : (
            <svg viewBox="0 0 64 40" className="mb-[1cqw] h-[8cqw] w-[12cqw]" aria-hidden>
              <path d="M4 32 L14 10 L24 26 L32 6 L42 26 L52 12 L60 32 Z" fill={palette.accent2} />
              <rect x="4" y="32" width="56" height="6" fill={palette.accent} />
            </svg>
          )}
          <BigType text={card.hero} color="#FFFFFF" shadow={`0.05em 0.06em 0 ${palette.accent2}`} />
          {card.detail ? (
            <p className="mt-[1.5cqw] font-mono text-[3cqw] font-bold uppercase tracking-[0.08em] text-white/85">
              <HyphenBits text={card.detail} />
            </p>
          ) : null}
        </Slam>
        <Rise delay={1.4}>
          <p className="mt-[3cqw] font-gatwick text-[7cqw] font-black uppercase leading-[0.9]" style={{ color: '#FFFFFF' }}>
            <CountReadout value={card.percent} final={String(card.percent)} />% of your sessions
          </p>
          {card.loyalist ? (
            <div className="mt-[3cqw]">
              <Sticker bg={palette.accent2} ink="#0B0B0F" rotate={-2}>
                {card.loyalist}
              </Sticker>
            </div>
          ) : null}
        </Rise>
        {card.guests.length ? (
          <div className="mt-auto pt-[4cqw]">
            <p className="font-mono text-[2.7cqw] font-bold uppercase tracking-[0.14em] text-white/80">
              The rest were guest appearances
            </p>
            <div className="mt-[2cqw] grid grid-cols-3 gap-[1.5cqw]">
              {card.guests.map((guest) => (
                <div key={guest.id} className="bg-white px-[1.6cqw] py-[1.8cqw] text-[#0B0B0F]">
                  <p className="font-mono text-[2.4cqw] font-bold uppercase leading-tight tracking-[0.04em]">
                    <HyphenBits text={guest.hero} />
                  </p>
                  <p className="mt-[0.8cqw] font-gatwick text-[5.5cqw] font-black leading-none">{guest.percent}%</p>
                </div>
              ))}
            </div>
            {card.otherPercent != null ? (
              <p className="mt-[2cqw] font-mono text-[2.8cqw] font-bold uppercase tracking-[0.08em]">
                Everything else {card.otherPercent}%
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

function PeakView({ card, palette }: { card: Extract<StoryCard, { id: 'peak' }>; palette: CardPalette }) {
  const mode = useStoryMotion();
  const max = Math.max(...card.buckets, 1);
  return (
    <Frame kicker="Rhythm" ink={palette.ink}>
      <div className="flex flex-1 flex-col">
        <Rise>
          <p className="max-w-[16ch] font-gatwick text-[5.2cqw] font-bold leading-[1.02]">When are you most productive?</p>
        </Rise>
        <Slam className="mt-[1.5cqw]">
          <BigType text={card.hero} color={palette.ink} shadow={`0.05em 0.06em 0 ${palette.accent2}`} />
          <p className="mt-[1.5cqw] font-gatwick text-[6.4cqw] font-black uppercase leading-[0.92]">Your peak coding hour</p>
          <p className="mt-[1.5cqw] text-[3.4cqw] font-semibold">{card.spoken} in your logs</p>
        </Slam>
        <div className="mt-auto">
          <div className="flex h-[22cqw] items-end gap-[0.55cqw]">
            {card.buckets.map((count, hour) => {
              const height = count <= 0 ? 6 : Math.max(12, (count / max) * 100);
              const peak = hour === card.hour;
              const style = {
                height: `${height}%`,
                background: peak ? palette.accent : 'rgba(11,11,15,0.28)',
                boxShadow: peak ? `0 0 18px ${palette.accent}` : undefined,
                transformOrigin: 'bottom',
              } as const;
              return (
                <div key={hour} className="flex h-full flex-1 items-end">
                  {mode === 'full' ? (
                    <motion.div
                      className="w-full"
                      style={style}
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ delay: 0.55 + hour * 0.025, duration: 0.55, ease: EASE_OUT }}
                    />
                  ) : (
                    <div className="w-full" style={style} />
                  )}
                </div>
              );
            })}
          </div>
          {card.buckets.length === 24 ? (
            <div className="mt-[1.4cqw] flex justify-between font-mono text-[2.5cqw] font-bold uppercase tracking-[0.08em]">
              <span>12AM</span>
              <span>6AM</span>
              <span>12PM</span>
              <span>6PM</span>
            </div>
          ) : null}
          <div className="mt-[3cqw] flex flex-wrap gap-[1.6cqw]">
            {card.weekdayPct != null ? (
              <Sticker bg={palette.accent} ink={palette.ink} rotate={-2}>
                {card.weekdayPct}% weekdays
              </Sticker>
            ) : null}
            {card.weekendPct != null ? (
              <Sticker bg="#0B0B0F" ink="#FFE14A" rotate={2}>
                {card.weekendPct}% weekends
              </Sticker>
            ) : null}
            {card.chip ? (
              <Sticker bg={palette.accent2} ink="#FFFFFF" rotate={-1}>
                {card.chip}
              </Sticker>
            ) : null}
          </div>
        </div>
      </div>
    </Frame>
  );
}

function BenchView({ card, palette }: { card: Extract<StoryCard, { id: 'bench' }>; palette: CardPalette }) {
  const mode = useStoryMotion();
  return (
    <Frame kicker="Share of sessions" ink={palette.ink}>
      <div className="flex flex-1 flex-col justify-center">
        {card.single ? (
          <>
            <Rise>
              <p className="font-gatwick text-[4.8cqw] font-bold">You build with one agent.</p>
            </Rise>
            <Slam>
              <BigType text={card.segments[0].agent} color={palette.ink} shadow={`0.04em 0.05em 0 ${palette.accent}`} />
              <p className="mt-[2cqw] font-gatwick text-[8cqw] font-black leading-none">{card.segments[0].percent}%</p>
              <p className="mt-[1cqw] text-[3.6cqw] font-semibold">of sessions</p>
            </Slam>
          </>
        ) : (
          <>
            <Slam delay={0.15}>
              <BigType text="Your bench was stacked" color={palette.ink} />
            </Slam>
            <div className="mt-[5cqw] flex h-[16cqw] overflow-hidden border-[0.5cqw] border-[#0B0B0F]">
              {card.segments.map((segment, index) => {
                const swatch = agentSwatch(segment.agent);
                const inner = (
                  <div className="flex h-full items-center justify-center px-[1cqw]" style={{ background: swatch.bg, color: swatch.ink }}>
                    {segment.percent >= 16 ? (
                      <span className="font-gatwick text-[4.4cqw] font-black">{segment.percent}%</span>
                    ) : null}
                  </div>
                );
                if (mode !== 'full') {
                  return (
                    <div key={segment.agent} style={{ width: `${segment.percent}%` }}>
                      {inner}
                    </div>
                  );
                }
                return (
                  <motion.div
                    key={segment.agent}
                    initial={{ width: 0 }}
                    animate={{ width: `${segment.percent}%` }}
                    transition={{ delay: 0.45 + index * 0.15, duration: 0.55, ease: EASE_OUT }}
                    className="h-full"
                  >
                    {inner}
                  </motion.div>
                );
              })}
            </div>
            <div className="mt-[3cqw] space-y-[1.4cqw]">
              {card.segments.map((segment) => {
                const swatch = agentSwatch(segment.agent);
                return (
                  <div key={segment.agent} className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-[1.6cqw] font-gatwick text-[4.2cqw] font-black">
                      <span className="h-[3.2cqw] w-[3.2cqw]" style={{ background: swatch.bg }} />
                      {segment.agent}
                    </span>
                    <span className="font-mono text-[3.4cqw] font-bold tabular-nums">
                      {segment.percent}%{segment.sessions ? ` · ${segment.sessions}` : ''}
                    </span>
                  </div>
                );
              })}
            </div>
          </>
        )}
        {card.tokenNote ? (
          <p className="mt-[3.5cqw] max-w-[28ch] text-[3.5cqw] font-semibold leading-snug">{card.tokenNote}</p>
        ) : (
          <p className="mt-[3.5cqw] text-[3.4cqw] font-semibold">Counted by sessions, not tokens.</p>
        )}
        {card.multi ? (
          <div className="mt-[3cqw]">
            <Sticker bg={palette.accent} ink="#FFFFFF" rotate={-2}>
              Multi-agent operator
            </Sticker>
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

function ArchetypeView({ card, palette }: { card: Extract<StoryCard, { id: 'archetype' }>; palette: CardPalette }) {
  const mode = useStoryMotion();
  const pointer = usePointer();
  const [flipped, setFlipped] = useState(mode !== 'full');

  useEffect(() => {
    if (mode !== 'full') {
      setFlipped(true);
      return;
    }
    setFlipped(false);
    const timer = window.setTimeout(() => setFlipped(true), 1200);
    return () => window.clearTimeout(timer);
  }, [mode, card.name]);

  const tilt =
    mode === 'full'
      ? `rotateX(${(0.5 - pointer.y) * 8}deg) rotateY(${(pointer.x - 0.5) * 10}deg)`
      : 'none';

  const front = (
    <div className="flex h-full flex-col">
      <p className="font-mono text-[2.8cqw] font-bold uppercase tracking-[0.16em]">
        {card.forming ? 'Not enough for an archetype yet' : "You're a"}
      </p>
      <div className="mt-[2cqw]">
        <BigType text={card.name} color={palette.ink} shadow={`0.04em 0.05em 0 ${palette.accent}`} />
      </div>
      {card.line ? <p className="mt-[3cqw] max-w-[24ch] font-gatwick text-[4.6cqw] font-bold leading-tight">{card.line}</p> : null}
      {card.proof ? <p className="mt-[2.5cqw] max-w-[32ch] text-[3.4cqw] font-semibold leading-snug">{card.proof}</p> : null}
      {card.traits.length ? (
        <div className="mt-auto flex flex-wrap gap-[1.8cqw] pt-[3cqw]">
          {card.traits.map((trait, index) => (
            <Sticker key={trait} bg={index % 2 === 0 ? palette.accent : palette.accent2} ink={index % 2 === 0 ? palette.ink : '#FFFFFF'} rotate={index % 2 === 0 ? -2 : 2}>
              {trait}
            </Sticker>
          ))}
        </div>
      ) : null}
    </div>
  );

  return (
    <Frame kicker="Archetype" ink={palette.ink}>
      <div className="relative flex flex-1 items-center" style={{ perspective: 1200 }}>
        <motion.div
          className="relative w-full border-[0.7cqw] border-[#0B0B0F] bg-[#FFF4E0]/15 p-[4.5cqw]"
          style={{
            transform: tilt,
            background:
              'linear-gradient(#fff4e014, #fff4e014) padding-box, conic-gradient(from 120deg, #FF4FA3, #FF6A1A, #FFE14A, #5CF2C0, #2B4BFF, #FF4FA3) border-box',
            border: '0.7cqw solid transparent',
            minHeight: '62%',
          }}
          animate={mode === 'full' ? { rotateY: flipped ? 180 : 0 } : undefined}
          transition={{ duration: 0.7, ease: EASE_BACK }}
        >
          {mode === 'full' ? (
            <>
              <div className="min-h-[48cqw]" style={{ backfaceVisibility: 'hidden' }}>
                <p className="font-gatwick text-[6cqw] font-black leading-[0.95]">Based on how you build, you are…</p>
              </div>
              <div
                className="absolute inset-[4.5cqw]"
                style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
              >
                {front}
              </div>
            </>
          ) : (
            front
          )}
        </motion.div>
        {mode === 'full' && flipped
          ? Array.from({ length: 14 }, (_, index) => (
              <motion.span
                key={index}
                className="absolute h-[1.6cqw] w-[1.6cqw]"
                style={{
                  left: `${8 + ((index * 17) % 84)}%`,
                  top: '55%',
                  background: index % 3 === 0 ? palette.accent : index % 3 === 1 ? palette.accent2 : palette.accent3,
                }}
                initial={{ opacity: 1, y: 0, scale: 0.4 }}
                animate={{ opacity: 0, y: -80 - (index % 5) * 18, scale: 1 }}
                transition={{ duration: 0.8, delay: 0.05 * (index % 4), ease: EASE_OUT }}
              />
            ))
          : null}
      </div>
    </Frame>
  );
}

function EvidenceView({ card, palette }: { card: Extract<StoryCard, { id: 'evidence' }>; palette: CardPalette }) {
  const word = card.strength.toUpperCase();
  return (
    <Frame kicker="What founders see" ink={palette.ink}>
      <div className="flex flex-1 flex-col justify-center">
        <Rise>
          <p className="font-mono text-[2.8cqw] font-bold uppercase tracking-[0.16em]">Evidence strength</p>
        </Rise>
        <Slam delay={0.25}>
          <div className="relative mt-[4cqw] inline-block max-w-full">
            <div
              className="pointer-events-none absolute -inset-x-[1.4cqw] -inset-y-[0.7cqw] rounded-full border-[1.1cqw]"
              style={{ borderColor: palette.accent }}
            />
            <BigType text={word} color={palette.ink} />
          </div>
        </Slam>
        <Rise delay={0.7}>
          <p className="mt-[5cqw] max-w-[28ch] text-[3.8cqw] font-semibold leading-snug">
            This is the evidence strength on your DevLabs profile. It measures how much proof is on file, not a grade out of 100.
          </p>
          {card.confidence ? (
            <div className="mt-[3cqw]">
              <Sticker bg={palette.accent} ink="#FFFFFF" rotate={-2}>
                {card.confidence} confidence
              </Sticker>
            </div>
          ) : null}
        </Rise>
        {card.stats.length ? (
          <div className="mt-[4cqw] grid grid-cols-2 gap-[1.6cqw]">
            {card.stats.map((stat) => (
              <div key={stat.label} className="border-[0.4cqw] border-[#0B0B0F] bg-white/70 px-[2cqw] py-[1.8cqw]">
                <p className="font-gatwick text-[6cqw] font-black leading-none">{stat.value}</p>
                <p className="mt-[0.8cqw] font-mono text-[2.4cqw] font-bold uppercase leading-tight tracking-[0.06em]">{stat.label}</p>
              </div>
            ))}
          </div>
        ) : null}
        {card.agents.length ? (
          <div className="mt-[3cqw] flex flex-wrap gap-[1.4cqw]">
            {card.agents.map((agent) => {
              const swatch = agentSwatch(agent);
              return (
                <Sticker key={agent} bg={swatch.bg} ink={swatch.ink} rotate={0}>
                  {agent}
                </Sticker>
              );
            })}
          </div>
        ) : null}
      </div>
    </Frame>
  );
}

export type ShareHandlers = {
  variantId: PosterVariantId;
  setVariantId: (id: PosterVariantId) => void;
  hideName: boolean;
  setHideName: (value: boolean) => void;
  urlLabel: string;
  busy: boolean;
  toast: string;
  caption: string;
  setCaption: (value: string) => void;
  canEditCaption: boolean;
  identities: Array<{ id: string; label: string }>;
  selectedIdentityId: string | null;
  onSaveIdentity?: (id: string) => void;
  savingIdentity?: boolean;
  onStory: () => void;
  onX: () => void;
  onLinkedIn: () => void;
  onDownload: () => void;
  onCopyLink: () => void;
  onCopyCaption: () => void;
  onReplay: () => void;
  onBack: () => void;
  onGetWrapped?: () => void;
  getWrappedLabel?: string;
  onClaim?: () => void;
  claimLabel?: string;
  posterRef: React.RefObject<HTMLDivElement | null>;
};

function ShareView({
  model,
  palette,
  share,
  index,
  total,
}: {
  model: StoryModel;
  palette: CardPalette;
  share: ShareHandlers;
  index: number;
  total: number;
}) {
  const mode = useStoryMotion();
  return (
    <div className="relative z-10 flex h-full flex-col px-[5.5cqw] pb-[4cqw] pt-[12.5cqw]" style={{ color: palette.ink }}>
      <div className="flex items-center justify-between">
        <p className="font-mono text-[2.6cqw] font-bold uppercase tracking-[0.16em]">Share your Wrapped</p>
        <p className="font-mono text-[2.5cqw] font-bold">
          {index}/{total}
        </p>
      </div>
      <p className="mt-[1cqw] font-gatwick text-[6.4cqw] font-black uppercase leading-[0.9] tracking-[-0.04em]">
        Show the work.
      </p>
      <div className="mt-[2cqw] flex min-h-0 flex-1 items-center justify-center">
        <div
          className="h-full max-h-full w-auto max-w-full shadow-[0_18px_40px_rgba(0,0,0,0.28)]"
          style={{
            aspectRatio: '9 / 16',
            transform: mode === 'full' ? 'rotate(-3.5deg)' : 'rotate(-2deg)',
          }}
        >
          <div ref={share.posterRef} className="h-full w-full">
            <SharePoster
              poster={model.poster}
              variantId={share.variantId}
              hideName={share.hideName}
              urlLabel={share.urlLabel}
            />
          </div>
        </div>
      </div>
      <div className="mt-[2cqw] flex items-center justify-center gap-[2cqw]">
        {(['yellow', 'pink', 'blue', 'lime'] as PosterVariantId[]).map((id) => {
          const bg = id === 'yellow' ? '#FFE14A' : id === 'pink' ? '#FF2BD6' : id === 'blue' ? '#2B4BFF' : '#C6FF3D';
          return (
            <button
              key={id}
              type="button"
              aria-label={`${id} poster`}
              onClick={() => share.setVariantId(id)}
              className="h-[5.2cqw] w-[5.2cqw] rounded-full border-[0.45cqw]"
              style={{ background: bg, borderColor: share.variantId === id ? '#0B0B0F' : 'transparent' }}
            />
          );
        })}
        <button
          type="button"
          onClick={() => share.setHideName(!share.hideName)}
          className="font-mono text-[2.5cqw] font-bold uppercase tracking-[0.08em] underline"
        >
          {share.hideName ? 'Show name' : 'Hide name'}
        </button>
      </div>
      <button
        type="button"
        onClick={share.onStory}
        disabled={share.busy}
        className="mt-[2cqw] flex h-12 items-center justify-center bg-[#0B0B0F] px-4 font-gatwick text-[4cqw] font-black uppercase tracking-[-0.03em] text-white disabled:opacity-60"
      >
        {share.busy ? 'Preparing…' : 'Share to Story'}
      </button>
      <div className="mt-[1.6cqw] grid grid-cols-4 gap-[1.4cqw]">
        <IconButton label="X" onClick={share.onX} disabled={share.busy}>
          𝕏
        </IconButton>
        <IconButton label="LinkedIn" onClick={share.onLinkedIn} disabled={share.busy}>
          in
        </IconButton>
        <IconButton label="Download" onClick={share.onDownload} disabled={share.busy}>
          ↓
        </IconButton>
        <IconButton label="Copy link" onClick={share.onCopyLink} disabled={share.busy}>
          ⌁
        </IconButton>
      </div>
      <div className="mt-[1.6cqw] flex flex-wrap items-center justify-between gap-2 font-mono text-[2.6cqw] font-bold uppercase tracking-[0.08em]">
        <button type="button" onClick={share.onCopyCaption} className="underline">
          Copy caption
        </button>
        <button type="button" onClick={share.onReplay} className="underline">
          Replay
        </button>
        <button type="button" onClick={share.onBack} className="underline">
          Back
        </button>
        {share.onGetWrapped ? (
          <button type="button" onClick={share.onGetWrapped} className="underline">
            {share.getWrappedLabel || 'Get yours'}
          </button>
        ) : null}
        {share.onClaim ? (
          <button type="button" onClick={share.onClaim} className="underline">
            {share.claimLabel || 'Claim on DevLabs'}
          </button>
        ) : null}
      </div>
      {share.canEditCaption ? (
        <label className="mt-[1.4cqw] block font-mono text-[2.3cqw] font-bold uppercase tracking-[0.1em]">
          Caption
          <textarea
            value={share.caption}
            onChange={(event) => share.setCaption(event.target.value)}
            rows={2}
            className="mt-[0.6cqw] w-full resize-none border-[0.35cqw] border-[#0B0B0F] bg-white px-2 py-1 font-sans text-[3cqw] font-medium normal-case tracking-normal text-[#0B0B0F]"
          />
        </label>
      ) : null}
      {share.identities.length > 1 && share.onSaveIdentity ? (
        <div className="mt-[1.2cqw] flex flex-wrap gap-[1cqw]">
          {share.identities.map((identity) => (
            <button
              key={identity.id}
              type="button"
              disabled={share.savingIdentity}
              onClick={() => share.onSaveIdentity?.(identity.id)}
              className="border-[0.35cqw] border-[#0B0B0F] px-[1.4cqw] py-[0.7cqw] font-mono text-[2.3cqw] font-bold uppercase"
              style={{ background: share.selectedIdentityId === identity.id ? '#0B0B0F' : 'transparent', color: share.selectedIdentityId === identity.id ? '#FFE14A' : '#0B0B0F' }}
            >
              {identity.label}
            </button>
          ))}
        </div>
      ) : null}
      {share.toast ? (
        <p role="status" className="mt-[1.2cqw] bg-[#0B0B0F] px-2 py-1 text-center font-mono text-[2.6cqw] font-bold text-white">
          {share.toast}
        </p>
      ) : null}
    </div>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex h-14 flex-col items-center justify-center bg-white text-[#0B0B0F] disabled:opacity-60"
    >
      <span className="font-gatwick text-[4.4cqw] font-black leading-none">{children}</span>
      <span className="mt-[0.4cqw] font-mono text-[2.1cqw] font-bold uppercase tracking-[0.06em]">{label}</span>
    </button>
  );
}

export function StoryCardView({
  card,
  model,
  palette,
  index,
  total,
  share,
}: {
  card: StoryCard;
  model: StoryModel;
  palette: CardPalette;
  index: number;
  total: number;
  share?: ShareHandlers;
}) {
  let body: React.ReactNode = null;
  if (card.id === 'intro') body = <IntroView card={card} palette={palette} />;
  else if (card.id === 'hours') body = <HoursView card={card} palette={palette} />;
  else if (card.id === 'tokens') body = <TokensView card={card} palette={palette} />;
  else if (card.id === 'model') body = <ModelView card={card} palette={palette} />;
  else if (card.id === 'peak') body = <PeakView card={card} palette={palette} />;
  else if (card.id === 'bench') body = <BenchView card={card} palette={palette} />;
  else if (card.id === 'archetype') body = <ArchetypeView card={card} palette={palette} />;
  else if (card.id === 'evidence') body = <EvidenceView card={card} palette={palette} />;
  else if (share) body = <ShareView model={model} palette={palette} share={share} index={index + 1} total={total} />;
  return <PlaceCtx.Provider value={{ index: index + 1, total }}>{body}</PlaceCtx.Provider>;
}
