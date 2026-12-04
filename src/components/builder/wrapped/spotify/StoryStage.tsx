import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import type { AgentWrappedReport } from '@/lib/agentWrapped/types';
import { buildShareUrl } from '@/lib/agentWrapped/buildprintAttribution';
import type { StoryViewerRole } from '../WrappedStoryPlayer';
import { StoryCardView, type ShareHandlers } from './cards';
import { analyticsCardKey, buildShareCaptions, cardDuration, deriveStory } from './deriveStory';
import { downloadBlob, exportPosterBlob } from './exportCard';
import { MeshBackdrop } from './MeshBackdrop';
import { PointerProvider, StoryMotionProvider, type MotionMode } from './motionBits';
import { CARD_PALETTES, type PosterVariantId } from './palette';

type Props = {
  report: AgentWrappedReport;
  viewer?: StoryViewerRole;
  freeze?: boolean;
  initialIndex?: number;
  onExit: () => void;
  onShare?: (channel: string, phase: 'started' | 'completed') => void;
  onShared?: () => void;
  onGetWrapped?: () => void;
  getWrappedLabel?: string;
  claimHref?: string;
  claimLabel?: string;
  onSaveIdentity?: (id: string) => void;
  savingIdentity?: boolean;
  canEditCaption?: boolean;
};

function isControl(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest('button, a, input, textarea, label, select'));
}

function absoluteUrl(publicUrl: string) {
  if (typeof window === 'undefined') return publicUrl;
  if (publicUrl.startsWith('http')) return publicUrl;
  return `${window.location.origin}${publicUrl.startsWith('/') ? publicUrl : `/${publicUrl}`}`;
}

export const StoryStage: React.FC<Props> = ({
  report,
  viewer = 'signed_out',
  freeze = false,
  initialIndex = 0,
  onExit,
  onShare,
  onShared,
  onGetWrapped,
  getWrappedLabel,
  claimHref,
  claimLabel,
  onSaveIdentity,
  savingIdentity,
  canEditCaption = false,
}) => {
  const story = useMemo(() => deriveStory(report), [report]);
  const [index, setIndex] = useState(() => Math.max(0, Math.min(story.cards.length - 1, initialIndex)));
  const [paused, setPaused] = useState(freeze);
  const [dir, setDir] = useState(1);
  const [pointer, setPointer] = useState({ x: 0.5, y: 0.5 });
  const [variantId, setVariantId] = useState<PosterVariantId>('yellow');
  const [hideName, setHideName] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const posterRef = useRef<HTMLDivElement>(null);
  const holdTimer = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number; t: number } | null>(null);
  const prefersReduced = useReducedMotion();
  const mode: MotionMode = freeze || prefersReduced ? 'instant' : 'full';
  const card = story.cards[Math.min(index, story.cards.length - 1)];
  const palette = CARD_PALETTES[card.id];
  const total = story.cards.length;

  useEffect(() => {
    setIndex((current) => Math.max(0, Math.min(story.cards.length - 1, current)));
  }, [story.cards.length]);

  const go = useCallback(
    (next: number) => {
      setDir(next >= index ? 1 : -1);
      setIndex(Math.max(0, Math.min(total - 1, next)));
    },
    [index, total]
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && target.closest('input, textarea')) return;
      if (event.key === 'ArrowRight') go(index + 1);
      if (event.key === 'ArrowLeft') go(index - 1);
      if (event.key === 'Escape') onExit();
      if (event.key === ' ') {
        event.preventDefault();
        setPaused((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, onExit]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2400);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const urlFor = useCallback(
    (channel: string) => {
      const base = absoluteUrl(report.share.publicUrl || `/builder/wrapped/${report.builderId}`);
      const tracked = buildShareUrl(base, { card: analyticsCardKey(card.id), channel });
      try {
        const url = new URL(tracked);
        url.searchParams.set('utm_source', channel);
        return url.toString();
      } catch {
        return tracked;
      }
    },
    [card.id, report.builderId, report.share.publicUrl]
  );

  const captions = useMemo(() => buildShareCaptions(story, urlFor('x')), [story, urlFor]);
  const [caption, setCaption] = useState(captions.linkedin);
  useEffect(() => {
    setCaption(captions.linkedin);
  }, [captions.linkedin]);

  const fileBase = `agentwrapped-${(report.share.publicUrl || report.builderId).split('/').filter(Boolean).pop() || 'card'}`;

  const makeBlob = async () => {
    if (!posterRef.current) return null;
    try {
      return await exportPosterBlob(posterRef.current);
    } catch {
      return null;
    }
  };

  const openExternal = (href: string) => {
    const opened = window.open(href, '_blank', 'noopener,noreferrer');
    if (opened) return;
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const share: ShareHandlers = {
    variantId,
    setVariantId,
    hideName,
    setHideName,
    urlLabel: urlFor('copy').replace(/^https?:\/\//, ''),
    busy,
    toast,
    caption,
    setCaption,
    canEditCaption,
    identities: (report.buildprint?.earnedIdentities || []).map((item) => ({ id: item.id, label: item.label })),
    selectedIdentityId: report.buildprint?.selectedPublicIdentityId || report.buildprint?.primaryIdentityId || null,
    onSaveIdentity,
    savingIdentity,
    onReplay: () => go(0),
    onBack: onExit,
    onGetWrapped,
    getWrappedLabel,
    onClaim: claimHref
      ? () => {
          window.location.href = claimHref;
        }
      : undefined,
    claimLabel,
    posterRef,
    onCopyLink: async () => {
      onShare?.('link', 'started');
      try {
        await navigator.clipboard.writeText(urlFor('copy'));
        setToast('Link copied');
        onShare?.('link', 'completed');
      } catch {
        setToast('Could not copy the link');
      }
    },
    onCopyCaption: async () => {
      try {
        await navigator.clipboard.writeText(caption || captions.instagram);
        setToast('Caption copied');
      } catch {
        setToast('Could not copy the caption');
      }
    },
    onDownload: async () => {
      setBusy(true);
      onShare?.('download', 'started');
      const blob = await makeBlob();
      setBusy(false);
      if (!blob) {
        setToast('Could not create the image');
        return;
      }
      downloadBlob(blob, `${fileBase}.png`);
      setToast('Image downloaded');
      onShare?.('download', 'completed');
    },
    onStory: async () => {
      setBusy(true);
      onShare?.('native', 'started');
      const blob = await makeBlob();
      const file = blob ? new File([blob], `${fileBase}.png`, { type: 'image/png' }) : null;
      try {
        if (file && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: 'Agent Wrapped', text: caption || captions.instagram });
          setToast('Shared');
          onShared?.();
        } else if (blob) {
          downloadBlob(blob, `${fileBase}.png`);
          setToast('Image downloaded. Open Instagram on your phone to post it.');
        } else if (navigator.share) {
          await navigator.share({ title: 'Agent Wrapped', text: caption, url: urlFor('instagram') });
          setToast('Shared');
        } else {
          setToast('Could not create the image');
        }
        onShare?.('native', 'completed');
      } catch {
        setToast('');
      } finally {
        setBusy(false);
      }
    },
    onX: () => {
      const url = urlFor('x');
      const text = buildShareCaptions(story, url).x;
      onShare?.('x', 'started');
      openExternal(`https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`);
      onShare?.('x', 'completed');
    },
    onLinkedIn: async () => {
      const url = urlFor('linkedin');
      const text = caption || buildShareCaptions(story, url).linkedin;
      onShare?.('linkedin', 'started');
      try {
        await navigator.clipboard.writeText(text);
        setToast('Caption copied. Paste it into your post.');
      } catch {
        setToast('Paste your own caption. LinkedIn only takes the link.');
      }
      openExternal(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`);
      onShare?.('linkedin', 'completed');
    },
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isControl(event.target)) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    start.current = { x: event.clientX, y: event.clientY, t: Date.now() };
    holdTimer.current = window.setTimeout(() => setPaused(true), 200);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    if (holdTimer.current) window.clearTimeout(holdTimer.current);
    const began = start.current;
    start.current = null;
    const dx = event.clientX - began.x;
    const dy = event.clientY - began.y;
    const held = Date.now() - began.t >= 200;
    setPaused(false);
    if (held && Math.hypot(dx, dy) < 14) return;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? index + 1 : index - 1);
      return;
    }
    if (dy > 72 && dy > Math.abs(dx)) {
      onExit();
      return;
    }
    if (Math.hypot(dx, dy) > 14) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const rel = (event.clientX - rect.left) / Math.max(1, rect.width);
    go(rel < 0.3 ? index - 1 : index + 1);
  };

  return (
    <div className="fixed inset-0 z-40 overflow-hidden text-[#0B0B0F]" style={{ background: palette.bg, fontFamily: 'Manrope, system-ui, sans-serif' }}>
      <style>{`
        @keyframes wrapped-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        @keyframes wrapped-blob-a { 0% { transform: translate3d(0,0,0) scale(1); } 50% { transform: translate3d(8%, 6%, 0) scale(1.12); } 100% { transform: translate3d(0,0,0) scale(1); } }
        @keyframes wrapped-blob-b { 0% { transform: translate3d(0,0,0) scale(1.05); } 50% { transform: translate3d(-10%, 8%, 0) scale(0.92); } 100% { transform: translate3d(0,0,0) scale(1.05); } }
        @keyframes wrapped-pulse { 0%, 100% { transform: translate(-50%, -50%) scale(1); } 50% { transform: translate(-50%, -50%) scale(1.06); } }
        @keyframes wrapped-tap { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(4px); } }
        @media (prefers-reduced-motion: reduce) {
          .wrapped-blob, .wrapped-pulse { animation: none !important; }
        }
      `}</style>
      <div className="pointer-events-none absolute inset-0 hidden md:block" style={{ background: palette.bg }} />
      <div className="relative flex h-full items-center justify-center md:p-6">
        <div
          data-story-stage
          data-card={card.id}
          className={`relative h-[100dvh] w-full overflow-hidden md:h-[min(94dvh,980px)] md:w-[calc(min(94dvh,980px)*0.5625)] md:rounded-[32px] md:shadow-[0_30px_80px_rgba(0,0,0,0.28)] ${paused ? 'wrapped-paused' : ''}`}
          style={{ containerType: 'inline-size', touchAction: 'none' }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            if (holdTimer.current) window.clearTimeout(holdTimer.current);
            start.current = null;
            setPaused(false);
          }}
          onPointerMove={(event) => {
            if (card.id !== 'archetype') return;
            const rect = event.currentTarget.getBoundingClientRect();
            setPointer({
              x: (event.clientX - rect.left) / Math.max(1, rect.width),
              y: (event.clientY - rect.top) / Math.max(1, rect.height),
            });
          }}
          onContextMenu={(event) => event.preventDefault()}
        >
          <MeshBackdrop palette={palette} paused={paused} animate={mode === 'full'} />
          <div className="absolute left-[5%] right-[5%] top-[max(12px,env(safe-area-inset-top))] z-30 flex gap-[5px]">
            {story.cards.map((item, itemIndex) => (
              <button
                key={item.id}
                type="button"
                aria-label={`Card ${itemIndex + 1}`}
                onClick={() => go(itemIndex)}
                className="h-[4px] flex-1 overflow-hidden rounded-full"
                style={{ background: `${palette.ink}33` }}
              >
                {itemIndex < index ? (
                  <span className="block h-full w-full" style={{ background: palette.ink }} />
                ) : itemIndex === index ? (
                  <span
                    key={`${item.id}-${index}`}
                    className="block h-full w-full origin-left"
                    style={{
                      background: palette.ink,
                      animationName: freeze ? 'none' : 'wrapped-progress',
                      animationDuration: `${cardDuration(item.id)}ms`,
                      animationTimingFunction: 'linear',
                      animationFillMode: 'forwards',
                      animationPlayState: paused ? 'paused' : 'running',
                      transform: freeze ? 'scaleX(1)' : undefined,
                    }}
                    onAnimationEnd={(event) => {
                      if (event.animationName !== 'wrapped-progress' || freeze || paused) return;
                      setDir(1);
                      setIndex((current) => (current === index ? Math.min(total - 1, current + 1) : current));
                    }}
                  />
                ) : null}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onExit}
            className="absolute right-[4%] top-[max(28px,calc(env(safe-area-inset-top)+18px))] z-30 flex h-8 w-8 items-center justify-center rounded-full"
            style={{ color: palette.ink }}
          >
            <X className="h-5 w-5" />
          </button>
          <StoryMotionProvider mode={mode}>
            <PointerProvider x={pointer.x} y={pointer.y}>
              <AnimatePresence mode="wait" custom={dir}>
                <motion.div
                  key={card.id}
                  className="absolute inset-0"
                  custom={dir}
                  initial={mode === 'instant' ? false : { opacity: 0, x: dir * 70, rotate: dir * -2.5 }}
                  animate={{ opacity: 1, x: 0, rotate: 0 }}
                  exit={mode === 'instant' ? { opacity: 0 } : { opacity: 0, x: dir * -50 }}
                  transition={{ duration: mode === 'instant' ? 0.01 : 0.34, ease: [0.16, 1, 0.3, 1] }}
                >
                  <StoryCardView card={card} model={story} palette={palette} index={index} total={total} share={share} />
                </motion.div>
              </AnimatePresence>
            </PointerProvider>
          </StoryMotionProvider>
          {card.id === 'share' ? null : (
            <p className="pointer-events-none absolute bottom-[max(8px,env(safe-area-inset-bottom))] left-0 right-0 z-20 text-center font-mono text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: palette.ink }}>
              Powered by DevLabs
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
