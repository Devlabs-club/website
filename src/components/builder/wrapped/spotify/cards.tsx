import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { StoryCard, StoryModel } from './deriveStory';
import type { CardPalette, PosterVariantId } from './palette';
import { CountReadout, useStoryMotion } from './motionBits';
import { RibbonField } from './RibbonField';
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
      probe.textContent = text.toUpperCase();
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

function CardFrame({
  palette,
  seed,
  scrim = 'bottom',
  subtle = false,
  children,
}: {
  palette: CardPalette;
  seed: string;
  scrim?: 'bottom' | 'center' | 'none';
  subtle?: boolean;
  children: React.ReactNode;
}) {
  const veil =
    scrim === 'bottom'
      ? 'linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.34) 36%, rgba(0,0,0,0.05) 62%, transparent 78%)'
      : scrim === 'center'
        ? 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.28) 42%, transparent 74%)'
        : 'none';
  return (
    <div className="relative h-full overflow-hidden">
      <RibbonField variant={palette.wallpaper} seed={seed} subtle={subtle} />
      {scrim === 'none' ? null : <div className="pointer-events-none absolute inset-0 z-[1]" style={{ background: veil }} />}
      <div className="relative z-10 h-full" style={{ textShadow: scrim === 'none' ? undefined : '0 8px 22px rgba(0,0,0,0.55)' }}>
        {children}
      </div>
    </div>
  );
}

function countParts(label: string) {
  const match = label.match(/^([\d,.]+)(.*)$/);
  if (!match) return { value: 0, final: label, suffix: '' };
  return { value: Number(match[1].replace(/,/g, '')) || 0, final: match[1], suffix: match[2] };
}

function IntroView({ card, palette }: { card: Extract<StoryCard, { id: 'intro' }>; palette: CardPalette }) {
  return (
    <CardFrame palette={palette} seed="intro">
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
  const parts = countParts(card.heroLabel);
  const line = card.estimated ? `${card.periodLabel}. Estimated.` : card.periodLabel;
  return (
    <CardFrame palette={palette} seed="hours">
      <div className="flex h-full flex-col justify-end px-[7cqw] pb-[12cqw]">
        <HeroWord text={card.heroLabel} color={palette.ink}>
          <CountReadout value={parts.value} final={parts.final} suffix={parts.suffix} />
        </HeroWord>
        <div className="mt-[3cqw]">
          <Support color={palette.ink}>hours · {line}</Support>
        </div>
      </div>
    </CardFrame>
  );
}

function TokensView({ card, palette }: { card: Extract<StoryCard, { id: 'tokens' }>; palette: CardPalette }) {
  const parts = countParts(card.totalLabel);
  const line = card.cursorEstimated ? 'Tokens. Cursor’s share is estimated.' : 'Tokens.';
  return (
    <CardFrame palette={palette} seed="tokens" scrim="center">
      <div className="flex h-full flex-col justify-center px-[7cqw]">
        <HeroWord text={card.totalLabel} color={palette.ink}>
          <CountReadout value={parts.value} final={parts.final} suffix={parts.suffix} />
        </HeroWord>
        <div className="mt-[4cqw]">
          <Support color={palette.ink}>{line}</Support>
        </div>
      </div>
    </CardFrame>
  );
}

function ModelView({ card, palette }: { card: Extract<StoryCard, { id: 'model' }>; palette: CardPalette }) {
  return (
    <CardFrame palette={palette} seed="model">
      <div className="flex h-full flex-col justify-end px-[7cqw] pb-[14cqw]">
        <HeroWord text={card.hero} color={palette.ink} />
        <div className="mt-[4cqw]">
          <Support color={palette.ink}>{card.percent}% of your sessions.</Support>
        </div>
      </div>
    </CardFrame>
  );
}

function PeakView({ card, palette }: { card: Extract<StoryCard, { id: 'peak' }>; palette: CardPalette }) {
  const mode = useStoryMotion();
  const max = Math.max(...card.buckets, 1);
  return (
    <CardFrame palette={palette} seed="peak">
      <div className="flex h-full flex-col">
      <div className="relative z-10 flex flex-1 flex-col justify-end px-[7cqw] pb-[4cqw]">
        <HeroWord text={card.hero} color={palette.ink} />
        <div className="mt-[3cqw]">
          <Support color={palette.ink}>When you build.</Support>
        </div>
      </div>
      <div className="flex h-[34%] items-end gap-[0.8cqw] px-[5cqw] pb-[8cqw]">
        {card.buckets.map((value, index) => {
          const height = Math.max(8, Math.round((value / max) * 100));
          const hot = index === card.hour;
          return (
            <motion.div
              key={index}
              className="flex-1 origin-bottom"
              style={{ height: `${height}%`, background: hot ? palette.shape : 'rgba(244,247,255,0.72)' }}
              initial={mode === 'instant' ? false : { scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: mode === 'instant' ? 0 : 0.05 + index * 0.015, duration: mode === 'instant' ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            />
          );
        })}
      </div>
      </div>
    </CardFrame>
  );
}

function BenchView({ card, palette }: { card: Extract<StoryCard, { id: 'bench' }>; palette: CardPalette }) {
  const rows = card.segments.slice(0, 4);
  return (
    <CardFrame palette={palette} seed="bench" scrim="center">
    <div className="flex h-full flex-col justify-center px-[7cqw] py-[16cqw]">
      <p className="font-grotesk text-[4.2cqw] font-medium" style={{ color: palette.ink }}>
        Your bench
      </p>
      <ol className="mt-[6cqw] space-y-[3.2cqw]">
        {rows.map((segment, index) => (
          <li key={segment.agent} className="flex items-baseline gap-[3cqw]">
            <span className="w-[1.2em] font-grotesk text-[4cqw] font-medium opacity-70">{index + 1}</span>
            <span className="min-w-0 flex-1 truncate font-display text-[9cqw] uppercase leading-none tracking-[-0.03em]">
              {segment.agent}
            </span>
            <span className="font-display text-[9cqw] leading-none tracking-[-0.03em]">{segment.percent}%</span>
          </li>
        ))}
      </ol>
      <p className="mt-[7cqw] max-w-[22ch] font-grotesk text-[4.2cqw] font-medium leading-snug" style={{ color: palette.ink }}>
        {card.tokenNote || 'Share of sessions.'}
      </p>
    </div>
    </CardFrame>
  );
}

function ArchetypeView({ card, palette }: { card: Extract<StoryCard, { id: 'archetype' }>; palette: CardPalette }) {
  const words = card.name.trim().split(/\s+/).filter(Boolean);
  const line = card.forming ? card.proof : card.line;
  return (
    <CardFrame palette={palette} seed="archetype" scrim="center">
    <div className="flex h-full flex-col items-center justify-center px-[7cqw] text-center">
      <div className="relative z-10 w-full">
        {words.map((word) => (
          <HeroWord key={word} text={word} color={palette.ink} />
        ))}
        {line ? (
          <div className="mt-[5cqw] flex justify-center">
            <Support color={palette.ink}>{line}</Support>
          </div>
        ) : null}
      </div>
    </div>
    </CardFrame>
  );
}

function EvidenceView({ card, palette }: { card: Extract<StoryCard, { id: 'evidence' }>; palette: CardPalette }) {
  return (
    <CardFrame palette={palette} seed="evidence" scrim="center">
      <div className="flex h-full flex-col justify-center px-[7cqw]">
        <HeroWord text={card.strength} color={palette.ink} />
        <div className="mt-[5cqw]">
          <Support color={palette.ink}>Not a grade out of 100.</Support>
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

function ShareView({ model, palette, share }: { model: StoryModel; palette: CardPalette; share: ShareHandlers }) {
  return (
    <CardFrame palette={palette} seed="share" subtle scrim="none">
    <div className="relative z-10 flex h-full flex-col px-[6cqw] pb-[5cqw] pt-[12cqw]" style={{ color: palette.ink }}>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="h-full max-h-full w-auto max-w-full" style={{ aspectRatio: '9 / 16' }}>
          <div ref={share.posterRef} className="h-full w-full">
            <SharePoster poster={model.poster} urlLabel={share.urlLabel} />
          </div>
        </div>
      </div>
      <div className="mt-[3cqw] grid grid-cols-2 gap-[1.6cqw]">
        <TextButton onClick={share.onStory} disabled={share.busy} ink="#111111" fill={palette.shape}>
          {share.busy ? 'Preparing…' : 'Share to Story'}
        </TextButton>
        <TextButton onClick={share.onX} disabled={share.busy} ink={palette.bg} fill={palette.ink}>
          Post to X
        </TextButton>
        <TextButton onClick={share.onLinkedIn} disabled={share.busy} ink={palette.bg} fill={palette.ink}>
          LinkedIn
        </TextButton>
        <TextButton onClick={share.onDownload} disabled={share.busy} ink={palette.bg} fill={palette.ink}>
          Download
        </TextButton>
      </div>
      <div className="mt-[2.4cqw] flex flex-wrap gap-x-[3.5cqw] gap-y-1 font-grotesk text-[3.2cqw] font-medium">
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
            className="mt-1 w-full resize-none bg-[#F6F1E6] px-2 py-1 text-[3.2cqw] text-[#111111]"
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
      {share.toast ? (
        <p role="status" className="mt-[2cqw] font-grotesk text-[3.2cqw] font-medium">
          {share.toast}
        </p>
      ) : null}
    </div>
    </CardFrame>
  );
}

function TextButton({
  children,
  onClick,
  disabled,
  ink,
  fill,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  ink: string;
  fill: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="h-12 px-2 font-grotesk text-[3.4cqw] font-semibold disabled:opacity-60"
      style={{ background: fill, color: ink }}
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
