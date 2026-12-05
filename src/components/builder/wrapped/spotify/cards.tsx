import React, { useLayoutEffect, useRef, useState } from 'react';
import { compactHour, type StoryCard, type StoryModel } from './deriveStory';
import type { CardPalette, PosterVariantId } from './palette';
import { CountText, CountUp, MaskIn, StoryMotionProvider } from './motionBits';
import { BrandMark } from './BrandLogo';
import { PeakStrip } from './PeakStrip';
import { StepField, frameInset, type FrameShape } from './StepField';
import { SharePoster } from './SharePoster';

/** Bright stop of each frame, used only on the type. Flat green stays ink-on-field. */
const TONE_ACCENT: Record<string, string> = {
  green: '#D8FF3A',
  pink: '#FF4FB0',
  cyanViolet: '#41EEFF',
  blue: '#5ED0FF',
  redPink: '#FF9AD0',
};

function frameAccent(palette: CardPalette) {
  if (palette.frame.shape === 'holo') return '#FF4FB0';
  if (palette.frame.tone === 'redPink' && palette.frame.field !== '#000000') return '#FF2A1F';
  if (palette.frame.tone === 'darkGreen') return palette.ink;
  return TONE_ACCENT[palette.frame.tone] || palette.shape;
}

/**
 * Padding that keeps type in the open center of each frame.
 * Diamond / hourglass / flat pinch at the ends; the tunnel's rings eat the rim;
 * corner stairs only crowd the top-left and bottom-right.
 */
function shellPad(shape: FrameShape) {
  const inset = frameInset(shape);
  const extra = {
    holo: { left: 4.5, right: 4.5, top: 14, bottom: 8, anchor: 'end' as const },
    diamond: { left: 5, right: 5, top: 42, bottom: 58, anchor: 'end' as const },
    hourglass: { left: 5, right: 5, top: 40, bottom: 58, anchor: 'end' as const },
    tunnel: { left: 8, right: 8, top: 16, bottom: 19, anchor: 'end' as const },
    corners: { left: 11, right: 24, top: 76, bottom: 28, anchor: 'start' as const },
    flat: { left: 5, right: 5, top: 38, bottom: 54, anchor: 'end' as const },
  }[shape];
  return {
    left: extra.left + inset.x,
    right: extra.right + inset.x,
    top: extra.top + inset.y,
    bottom: extra.bottom + inset.y,
    anchor: extra.anchor,
  };
}

function useFitWidth(text: string, fraction = 1, maxCqw = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(72);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const width = node.clientWidth;
      if (width < 8) return;
      const probe = document.createElement('span');
      probe.textContent = text.toUpperCase().replace(/\d/g, '0');
      probe.style.fontFamily = 'Anton, Impact, sans-serif';
      probe.style.fontSize = '100px';
      probe.style.letterSpacing = '-0.04em';
      probe.style.whiteSpace = 'nowrap';
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      document.body.appendChild(probe);
      const measured = probe.getBoundingClientRect().width || 100;
      probe.remove();
      const stage = node.closest('[data-story-stage]') as HTMLElement | null;
      const cardWidth = stage?.clientWidth || width;
      const fitted = ((width * fraction) / measured) * 100 * 0.98;
      const cap = maxCqw > 0 ? (maxCqw / 100) * cardWidth : Infinity;
      setSize(Math.max(32, Math.floor(Math.min(fitted, cap))));
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => {});
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [text, fraction, maxCqw]);

  return { ref, size };
}

function HeroWord({
  text,
  color,
  children,
  fraction = 1,
  max = 0,
  delay = 0.7,
  measure,
}: {
  text: string;
  color: string;
  children?: React.ReactNode;
  fraction?: number;
  /** Cap the fitted size, in cqw, so a 2-character stat still leaves room for its kicker. */
  max?: number;
  delay?: number;
  /** Fit against this string when the live label grows while it counts (peak hour). */
  measure?: string;
}) {
  const { ref, size } = useFitWidth(measure ?? text, fraction, max);
  const word = (
    <div
      className="font-display uppercase leading-none tracking-[-0.04em]"
      style={{ color, fontSize: size, whiteSpace: 'nowrap', paddingTop: '0.05em', paddingBottom: '0.07em' }}
    >
      {children ?? text}
    </div>
  );
  return (
    <div ref={ref} className="w-full">
      <MaskIn delay={delay}>{word}</MaskIn>
    </div>
  );
}

/** Bench names: fill the column, but cap short names so "Cursor" doesn't dwarf the row. */
function NameLine({ text, max }: { text: string; max: number }) {
  const { ref, size } = useFitWidth(text, 1, max);
  return (
    <div ref={ref} className="mt-[1cqw] w-full">
      <div
        className="font-display uppercase leading-none tracking-[-0.04em]"
        style={{ fontSize: size, whiteSpace: 'nowrap', paddingTop: '0.03em', paddingBottom: '0.04em' }}
      >
        {text}
      </div>
    </div>
  );
}

function Kicker({ children, color, delay = 0.52 }: { children: React.ReactNode; color: string; delay?: number }) {
  return (
    <MaskIn delay={delay}>
      <p className="font-grotesk text-[3.5cqw] font-semibold uppercase leading-[1.15] tracking-[0.14em]" style={{ color }}>
        {children}
      </p>
    </MaskIn>
  );
}

function Sub({ children, color, delay = 0.88 }: { children: React.ReactNode; color: string; delay?: number }) {
  return (
    <MaskIn delay={delay} className="mt-[1.6cqw]">
      <p className="font-grotesk text-[4.8cqw] font-medium leading-[1.12]" style={{ color }}>
        {children}
      </p>
    </MaskIn>
  );
}

function Note({ children, color, delay = 1 }: { children: React.ReactNode; color: string; delay?: number }) {
  return (
    <MaskIn delay={delay} className="mt-[2cqw]">
      <p className="max-w-[28ch] font-grotesk text-[3.4cqw] font-medium leading-snug opacity-70" style={{ color }}>
        {children}
      </p>
    </MaskIn>
  );
}

function CardFrame({ palette, children }: { palette: CardPalette; children: React.ReactNode }) {
  return (
    <div className="relative h-full overflow-hidden" style={{ background: palette.frame.field }}>
      <StepField frame={palette.frame} />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

function Shell({
  palette,
  anchor,
  pad,
  children,
}: {
  palette: CardPalette;
  anchor?: 'start' | 'end' | 'center';
  pad?: Partial<{ left: number; right: number; top: number; bottom: number }>;
  children: React.ReactNode;
}) {
  const base = shellPad(palette.frame.shape);
  const p = { ...base, ...pad };
  const place = anchor ?? base.anchor;
  const justify = place === 'end' ? 'justify-end' : place === 'start' ? 'justify-start' : 'justify-center';
  return (
    <div className={`flex h-full flex-col ${justify}`} style={{ padding: `${p.top}cqw ${p.right}cqw ${p.bottom}cqw ${p.left}cqw` }}>
      {children}
    </div>
  );
}

function IntroView({ card, palette }: { card: Extract<StoryCard, { id: 'intro' }>; palette: CardPalette }) {
  const accent = frameAccent(palette);
  return (
    <CardFrame palette={palette}>
      <Shell palette={palette}>
        <HeroWord text="Agent" color={palette.ink} delay={0.62} />
        <HeroWord text="Wrapped" color={accent} delay={0.76} />
        <Sub color={palette.ink} delay={0.92}>
          {card.name ? `${card.name}.` : 'How you build.'}
        </Sub>
      </Shell>
    </CardFrame>
  );
}

function HoursView({ card, palette }: { card: Extract<StoryCard, { id: 'hours' }>; palette: CardPalette }) {
  const accent = frameAccent(palette);
  const period = card.periodLabel.toLowerCase();
  return (
    <CardFrame palette={palette}>
      <Shell palette={palette}>
        <Kicker color={accent}>Hours</Kicker>
        <div className="mt-[1cqw]">
          <HeroWord text={card.heroLabel} color={palette.ink} max={64} delay={0.68}>
            <CountUp label={card.heroLabel} tracking={-0.04} delayMs={820} />
          </HeroWord>
        </div>
        <Sub color={palette.ink}>
          spent coding with AI agents (<CountText text={period} delayMs={1000} />)
        </Sub>
        {card.estimated ? <Note color={palette.ink}>Estimated from session gaps in your local logs.</Note> : null}
      </Shell>
    </CardFrame>
  );
}

function TokensView({ card, palette }: { card: Extract<StoryCard, { id: 'tokens' }>; palette: CardPalette }) {
  const accent = frameAccent(palette);
  return (
    <CardFrame palette={palette}>
      <Shell palette={palette}>
        <Kicker color={accent}>Tokens your agents processed</Kicker>
        <div className="mt-[1.4cqw]">
          <HeroWord text={card.totalLabel} color={palette.ink} delay={0.7}>
            <CountUp label={card.totalLabel} tracking={-0.04} delayMs={860} />
          </HeroWord>
        </div>
        {card.cursorEstimated ? <Note color={palette.ink}>Cursor’s share is estimated.</Note> : null}
      </Shell>
    </CardFrame>
  );
}

function ModelView({ card, palette }: { card: Extract<StoryCard, { id: 'model' }>; palette: CardPalette }) {
  const accent = frameAccent(palette);
  return (
    <CardFrame palette={palette}>
      <Shell palette={palette}>
        <MaskIn delay={0.52} className="mb-[2cqw]">
          <div className="flex items-center gap-[3cqw]">
            <BrandMark name={`${card.hero} ${card.detail || ''}`} size="18cqw" />
            <p className="font-grotesk text-[3.5cqw] font-semibold uppercase leading-[1.15] tracking-[0.14em]" style={{ color: accent }}>
              Your top model
            </p>
          </div>
        </MaskIn>
        <HeroWord text={card.hero} color={palette.ink} delay={0.7} />
        <Sub color={palette.ink} delay={0.9}>
          <span style={{ color: accent }}>
            <CountUp label={`${card.percent}%`} delayMs={960} />
          </span>{' '}
          of your sessions
        </Sub>
      </Shell>
    </CardFrame>
  );
}

const PEAK_HOT: [string, string] = ['#FF2A1F', '#FF4FB0'];

function PeakView({ card, palette }: { card: Extract<StoryCard, { id: 'peak' }>; palette: CardPalette }) {
  const accent = frameAccent(palette);
  return (
    <CardFrame palette={palette}>
      <Shell palette={palette}>
        <Kicker color={accent}>Your peak coding hour</Kicker>
        <div className="mt-[0.4cqw]">
          <HeroWord text={card.hero} color={palette.ink} measure="10AM" max={46} delay={0.66}>
            <CountUp label={card.hero} value={card.hour} format={compactHour} tracking={-0.04} delayMs={800} durationMs={1100} />
          </HeroWord>
        </div>
        <div className="mt-[3cqw]">
          <PeakStrip buckets={card.buckets} peak={card.hour} peakLabel={card.spoken} ink={palette.ink} hot={PEAK_HOT} />
        </div>
      </Shell>
    </CardFrame>
  );
}

function BenchView({ card, palette }: { card: Extract<StoryCard, { id: 'bench' }>; palette: CardPalette }) {
  const accent = frameAccent(palette);
  const rows = card.segments.slice(0, 4);
  const big = rows.length <= 2;
  return (
    <CardFrame palette={palette}>
      <Shell palette={palette} anchor="start">
        <Kicker color={accent}>Your AI tool split</Kicker>
        <ol className={big ? 'mt-[3.6cqw] space-y-[3.4cqw]' : 'mt-[2.6cqw] space-y-[2.2cqw]'}>
          {rows.map((segment, index) => (
            <li key={segment.agent}>
              <MaskIn delay={0.66 + index * 0.1}>
                <div className="flex items-center gap-[2cqw]">
                  <span className="font-display leading-none" style={{ color: accent, fontSize: big ? '7cqw' : '5cqw' }}>
                    {index + 1}
                  </span>
                  <BrandMark name={segment.agent} size={big ? '12cqw' : '8cqw'} />
                </div>
                <NameLine text={segment.agent} max={big ? 13 : 8} />
                <p
                  className="mt-[0.2cqw] font-display leading-none tracking-[-0.04em]"
                  style={{ color: accent, fontSize: big ? '15cqw' : '9cqw' }}
                >
                  <CountUp label={`${segment.percent}%`} tracking={-0.04} align="end" delayMs={900 + index * 120} />
                </p>
              </MaskIn>
            </li>
          ))}
        </ol>
        <Sub color={palette.ink} delay={0.96}>
          <CountText text={card.tokenNote || 'Share of your coding sessions per tool.'} delayMs={1100} />
        </Sub>
      </Shell>
    </CardFrame>
  );
}

function ArchetypeView({ card, palette }: { card: Extract<StoryCard, { id: 'archetype' }>; palette: CardPalette }) {
  const words = card.name.trim().split(/\s+/).filter(Boolean);
  const line = card.forming ? card.proof : card.line;
  return (
    <CardFrame palette={palette}>
      <Shell palette={palette}>
        <Kicker color={palette.ink}>Your coder type</Kicker>
        <div className="mt-[1.2cqw]">
          {words.map((word, index) => (
            <HeroWord key={`${word}-${index}`} text={word} color={palette.ink} delay={0.64 + index * 0.12} />
          ))}
        </div>
        {line ? (
          <Sub color={palette.ink} delay={0.64 + words.length * 0.12}>
            <CountText text={line} delayMs={1000} />
          </Sub>
        ) : null}
      </Shell>
    </CardFrame>
  );
}

function EvidenceView({ card, palette }: { card: Extract<StoryCard, { id: 'evidence' }>; palette: CardPalette }) {
  const accent = frameAccent(palette);
  return (
    <CardFrame palette={palette}>
      <Shell palette={palette}>
        <Kicker color={accent}>Proof level</Kicker>
        <div className="mt-[1cqw]">
          <HeroWord text={card.strength} color={palette.ink} delay={0.68} />
        </div>
        <Sub color={palette.ink}>Stats read from your local agent logs, not self-reported.</Sub>
      </Shell>
    </CardFrame>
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

const EXPORT_SIZE = { width: 360, height: 640 };

function ShareView({ model, palette, share }: { model: StoryModel; palette: CardPalette; share: ShareHandlers }) {
  const poster = (
    <SharePoster poster={model.poster} urlLabel={share.urlLabel} frame={palette.frame} ink={palette.ink} accent={frameAccent(palette)} />
  );
  return (
    <div className="relative h-full overflow-hidden" style={{ background: palette.bg }}>
      <div
        aria-hidden
        className="pointer-events-none absolute top-0"
        style={{ left: -10000, width: EXPORT_SIZE.width, height: EXPORT_SIZE.height }}
      >
        <StoryMotionProvider mode="instant">
          <div
            ref={share.posterRef}
            data-export-bg={palette.frame.field}
            style={{ width: EXPORT_SIZE.width, height: EXPORT_SIZE.height, background: palette.frame.field }}
          >
            {poster}
          </div>
        </StoryMotionProvider>
      </div>
      <div className="relative z-10 flex h-full flex-col px-[6cqw] pb-[5cqw] pt-[15cqw]" style={{ color: palette.ink }}>
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <div
            className="h-full max-h-full w-auto max-w-full overflow-hidden rounded-[3.5cqw] shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
            style={{ aspectRatio: '9 / 16' }}
          >
            {poster}
          </div>
        </div>
        <div className="mt-[4cqw]">
          <TextButton onClick={share.onStory} disabled={share.busy} ink="#111111" fill={palette.shape} wide>
            {share.busy ? 'Preparing…' : 'Share to Story'}
          </TextButton>
        </div>
        <div className="mt-[2cqw] grid grid-cols-3 gap-[2cqw]">
          <TextButton onClick={share.onX} disabled={share.busy} ink={palette.ink}>
            Post to X
          </TextButton>
          <TextButton onClick={share.onLinkedIn} disabled={share.busy} ink={palette.ink}>
            LinkedIn
          </TextButton>
          <TextButton onClick={share.onDownload} disabled={share.busy} ink={palette.ink}>
            Save image
          </TextButton>
        </div>
        <div className="mt-[3cqw] flex flex-wrap justify-center gap-x-[4cqw] gap-y-1 font-grotesk text-[3.2cqw] font-medium opacity-80">
          <button type="button" onClick={share.onCopyLink} className="underline">
            Copy link
          </button>
          <button type="button" onClick={share.onCopyCaption} className="underline">
            Copy caption
          </button>
          <button type="button" onClick={share.onReplay} className="underline">
            Replay
          </button>
          {share.onGetWrapped ? (
            <button type="button" onClick={share.onGetWrapped} className="underline">
              {share.getWrappedLabel || 'Get yours'}
            </button>
          ) : null}
          {share.onClaim ? (
            <button type="button" onClick={share.onClaim} className="underline">
              {share.claimLabel || 'Claim'}
            </button>
          ) : null}
        </div>
        {share.canEditCaption ? (
          <label className="mt-[2cqw] block font-grotesk text-[3cqw] font-medium">
            Caption
            <textarea
              value={share.caption}
              onChange={(event) => share.setCaption(event.target.value)}
              rows={2}
              className="mt-1 w-full resize-none rounded-[2cqw] bg-white/10 px-2 py-1 text-[3.2cqw] text-inherit"
            />
          </label>
        ) : null}
        {share.identities.length > 1 && share.onSaveIdentity ? (
          <div className="mt-[2cqw] flex flex-wrap gap-[2cqw] font-grotesk text-[3cqw] font-medium">
            {share.identities.map((identity) => (
              <button
                key={identity.id}
                type="button"
                disabled={share.savingIdentity}
                onClick={() => share.onSaveIdentity?.(identity.id)}
                className="underline"
                style={{ opacity: share.selectedIdentityId === identity.id ? 1 : 0.55 }}
              >
                {identity.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {share.toast ? (
        <p
          role="status"
          className="absolute left-1/2 top-[13cqw] z-20 max-w-[86%] -translate-x-1/2 rounded-full px-[4cqw] py-[1.8cqw] text-center font-grotesk text-[3.2cqw] font-medium"
          style={{ background: palette.ink, color: palette.bg }}
        >
          {share.toast}
        </p>
      ) : null}
    </div>
  );
}

function TextButton({
  children,
  onClick,
  disabled,
  ink,
  fill,
  wide = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  ink: string;
  fill?: string;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${wide ? 'h-12 w-full text-[3.8cqw]' : 'h-11 text-[3.4cqw]'} rounded-full px-2 font-grotesk font-semibold disabled:opacity-60`}
      style={fill ? { background: fill, color: ink } : { color: ink, boxShadow: `inset 0 0 0 1px ${ink}40` }}
    >
      {children}
    </button>
  );
}

export function StoryCardView({
  card,
  model,
  palette,
  share,
}: {
  card: StoryCard;
  model: StoryModel;
  palette: CardPalette;
  index: number;
  total: number;
  share?: ShareHandlers;
}) {
  if (card.id === 'intro') return <IntroView card={card} palette={palette} />;
  if (card.id === 'hours') return <HoursView card={card} palette={palette} />;
  if (card.id === 'tokens') return <TokensView card={card} palette={palette} />;
  if (card.id === 'model') return <ModelView card={card} palette={palette} />;
  if (card.id === 'peak') return <PeakView card={card} palette={palette} />;
  if (card.id === 'bench') return <BenchView card={card} palette={palette} />;
  if (card.id === 'archetype') return <ArchetypeView card={card} palette={palette} />;
  if (card.id === 'evidence') return <EvidenceView card={card} palette={palette} />;
  if (share) return <ShareView model={model} palette={palette} share={share} />;
  return null;
}
