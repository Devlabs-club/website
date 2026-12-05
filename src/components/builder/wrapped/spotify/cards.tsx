import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { compactHour, type StoryCard, type StoryModel } from './deriveStory';
import type { CardPalette, PosterVariantId } from './palette';
import { CountText, CountUp, Rise, StoryMotionProvider, useStoryMotion } from './motionBits';
import { BrandMark } from './BrandLogo';
import { PeakStrip } from './PeakStrip';
import { StepField, frameInset } from './StepField';
import { SharePoster } from './SharePoster';

function useFitWidth(text: string, fraction = 1) {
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
      probe.style.letterSpacing = '-0.03em';
      probe.style.whiteSpace = 'nowrap';
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      document.body.appendChild(probe);
      const measured = probe.getBoundingClientRect().width || 100;
      probe.remove();
      setSize(Math.max(32, Math.floor(((width * fraction) / measured) * 100 * 0.98)));
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => {});
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [text, fraction]);

  return { ref, size };
}

function HeroWord({
  text,
  color,
  children,
  fraction = 1,
}: {
  text: string;
  color: string;
  children?: React.ReactNode;
  fraction?: number;
}) {
  const { ref, size } = useFitWidth(text, fraction);
  const mode = useStoryMotion();
  const word = (
    <div
      className="font-display uppercase leading-none tracking-[-0.03em]"
      style={{ color, fontSize: size, whiteSpace: 'nowrap', paddingTop: '0.06em', paddingBottom: '0.08em' }}
    >
      {children ?? text}
    </div>
  );
  return (
    <div ref={ref} className="w-full">
      {mode === 'instant' ? (
        word
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 1.06 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        >
          {word}
        </motion.div>
      )}
    </div>
  );
}

function Support({ children, color }: { children: React.ReactNode; color: string }) {
  const mode = useStoryMotion();
  const line = (
    <p className="max-w-[18ch] font-grotesk text-[5.2cqw] font-medium leading-[1.15]" style={{ color }}>
      {children}
    </p>
  );
  if (mode === 'instant') return line;
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.35 }}>
      {line}
    </motion.div>
  );
}

/** Says plainly what the hero number means, so a stranger can read the card. */
function Label({ children, color }: { children: React.ReactNode; color: string }) {
  const mode = useStoryMotion();
  const line = (
    <p className="font-grotesk text-[4.2cqw] font-semibold uppercase tracking-[0.08em]" style={{ color }}>
      {children}
    </p>
  );
  if (mode === 'instant') return line;
  return (
    <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.3 }}>
      {line}
    </motion.div>
  );
}

function Note({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <p className="mt-[2.4cqw] max-w-[30ch] font-grotesk text-[3.6cqw] font-medium leading-snug opacity-70" style={{ color }}>
      {children}
    </p>
  );
}

function CardFrame({ palette, children }: { palette: CardPalette; children: React.ReactNode }) {
  const inset = frameInset(palette.frame.shape);
  return (
    <div className="relative h-full overflow-hidden" style={{ background: palette.frame.field }}>
      <StepField frame={palette.frame} />
      <div className="relative z-10 h-full" style={{ padding: `${inset.y}cqw ${inset.x}cqw` }}>
        {children}
      </div>
    </div>
  );
}

function IntroView({ card, palette }: { card: Extract<StoryCard, { id: 'intro' }>; palette: CardPalette }) {
  return (
    <CardFrame palette={palette}>
      <div className="flex h-full flex-col justify-end px-[7cqw] pb-[12cqw] pt-[16cqw]">
        <HeroWord text="Agent" color={palette.ink} />
        <HeroWord text="Wrapped" color={palette.ink} />
        <div className="mt-[5cqw]">
          <Support color={palette.ink}>{card.name ? `${card.name}.` : 'How you build.'}</Support>
        </div>
      </div>
    </CardFrame>
  );
}

function HoursView({ card, palette }: { card: Extract<StoryCard, { id: 'hours' }>; palette: CardPalette }) {
  const period = card.periodLabel.toLowerCase();
  return (
    <CardFrame palette={palette}>
      <div className="flex h-full flex-col justify-center px-[7cqw]">
        <HeroWord text={card.heroLabel} color={palette.ink} fraction={0.7}>
          <CountUp label={card.heroLabel} tracking={-0.03} />
        </HeroWord>
        <p className="-mt-[1cqw] font-display text-[15cqw] uppercase leading-none tracking-[-0.02em]" style={{ color: palette.ink }}>
          Hours
        </p>
        <div className="mt-[3cqw]">
          <Support color={palette.ink}>
            spent coding with AI agents (<CountText text={period} />)
          </Support>
        </div>
        {card.estimated ? <Note color={palette.ink}>Estimated from session gaps in your local logs.</Note> : null}
      </div>
    </CardFrame>
  );
}

function TokensView({ card, palette }: { card: Extract<StoryCard, { id: 'tokens' }>; palette: CardPalette }) {
  return (
    <CardFrame palette={palette}>
      <div className="flex h-full flex-col justify-center px-[7cqw]">
        <HeroWord text={card.totalLabel} color={palette.ink}>
          <CountUp label={card.totalLabel} tracking={-0.03} />
        </HeroWord>
        <div className="mt-[3cqw]">
          <Support color={palette.ink}>tokens your agents processed</Support>
        </div>
        {card.cursorEstimated ? <Note color={palette.ink}>Cursor’s share is estimated.</Note> : null}
      </div>
    </CardFrame>
  );
}

function ModelView({ card, palette }: { card: Extract<StoryCard, { id: 'model' }>; palette: CardPalette }) {
  return (
    <CardFrame palette={palette}>
      <div className="flex h-full flex-col justify-center px-[7cqw]">
        <Rise className="mb-[4cqw]">
          <BrandMark name={`${card.hero} ${card.detail || ''}`} size="17cqw" />
        </Rise>
        <Label color={palette.ink}>Your top model</Label>
        <div className="mt-[2cqw]">
          <HeroWord text={card.hero} color={palette.ink} />
        </div>
        <div className="mt-[3cqw]">
          <Support color={palette.ink}>
            <CountUp label={`${card.percent}%`} delayMs={450} /> of your sessions
          </Support>
        </div>
      </div>
    </CardFrame>
  );
}

const PEAK_HOT: [string, string] = ['#FF2A1F', '#FF4FB0'];

function PeakView({ card, palette }: { card: Extract<StoryCard, { id: 'peak' }>; palette: CardPalette }) {
  return (
    <CardFrame palette={palette}>
      <div className="flex h-full flex-col justify-center px-[7cqw]">
        <Label color={palette.ink}>Your peak coding hour</Label>
        <div className="mt-[1cqw]">
          <HeroWord text={card.hero} color={palette.ink} fraction={0.62}>
            <CountUp label={card.hero} value={card.hour} format={compactHour} tracking={-0.03} delayMs={250} durationMs={1100} />
          </HeroWord>
        </div>
        <div className="mt-[4cqw]">
          <PeakStrip buckets={card.buckets} peak={card.hour} peakLabel={card.spoken} ink={palette.ink} hot={PEAK_HOT} />
        </div>
      </div>
    </CardFrame>
  );
}

function BenchView({ card, palette }: { card: Extract<StoryCard, { id: 'bench' }>; palette: CardPalette }) {
  const rows = card.segments.slice(0, 4);
  return (
    <CardFrame palette={palette}>
    <div className="flex h-full flex-col justify-center px-[7cqw] py-[16cqw]">
      <Label color={palette.ink}>Your AI tool split</Label>
      <ol className="mt-[6cqw] space-y-[3.2cqw]">
        {rows.map((segment, index) => (
          <li key={segment.agent} className="flex items-baseline gap-[3cqw]">
            <BrandMark name={segment.agent} size="8.5cqw" className="self-center" />
            <span className="min-w-0 flex-1 truncate font-display text-[9cqw] uppercase leading-none tracking-[-0.03em]">
              {segment.agent}
            </span>
            <span className="font-display text-[9cqw] leading-none tracking-[-0.03em]">
              <CountUp label={`${segment.percent}%`} tracking={-0.03} align="end" delayMs={350 + index * 120} />
            </span>
          </li>
        ))}
      </ol>
      <Note color={palette.ink}>
        <CountText text={card.tokenNote || 'Share of your coding sessions per tool.'} />
      </Note>
    </div>
    </CardFrame>
  );
}

function ArchetypeView({ card, palette }: { card: Extract<StoryCard, { id: 'archetype' }>; palette: CardPalette }) {
  const words = card.name.trim().split(/\s+/).filter(Boolean);
  const line = card.forming ? card.proof : card.line;
  return (
    <CardFrame palette={palette}>
    <div className="flex h-full flex-col items-center justify-center px-[7cqw] text-center">
      <div className="relative z-10 w-full">
        <div className="mb-[2cqw]">
          <Label color={palette.ink}>Your coder type</Label>
        </div>
        {words.map((word) => (
          <HeroWord key={word} text={word} color={palette.ink} />
        ))}
        {line ? (
          <div className="mt-[5cqw] flex justify-center">
            <Support color={palette.ink}>
              <CountText text={line} />
            </Support>
          </div>
        ) : null}
      </div>
    </div>
    </CardFrame>
  );
}

function EvidenceView({ card, palette }: { card: Extract<StoryCard, { id: 'evidence' }>; palette: CardPalette }) {
  return (
    <CardFrame palette={palette}>
      <div className="flex h-full flex-col justify-center px-[7cqw]">
        <Label color={palette.ink}>Proof level</Label>
        <div className="mt-[2cqw]">
          <HeroWord text={card.strength} color={palette.ink} />
        </div>
        <div className="mt-[3cqw]">
          <Support color={palette.ink}>Stats read from your local agent logs, not self-reported.</Support>
        </div>
      </div>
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
  const poster = <SharePoster poster={model.poster} urlLabel={share.urlLabel} frame={palette.frame} ink={palette.ink} />;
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
