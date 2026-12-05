import React, { useLayoutEffect, useRef, useState } from 'react';
import type { PosterFacts, PosterStat } from './deriveStory';
import { BrandMark } from './BrandLogo';
import { CountUp, MaskIn, useStoryMotion } from './motionBits';
import { StepField, frameInset, type FrameSpec } from './StepField';

function Fitted({ text, delay, color }: { text: string; delay: number; color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(48);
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
      probe.style.letterSpacing = '-0.04em';
      probe.style.whiteSpace = 'nowrap';
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      document.body.appendChild(probe);
      const measured = probe.getBoundingClientRect().width || 100;
      probe.remove();
      setSize(Math.max(28, Math.floor((width / measured) * 100 * 0.98)));
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => {});
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [text]);
  return (
    <div ref={ref} className="w-full">
      <MaskIn delay={delay}>
        <div
          className="font-display uppercase leading-none tracking-[-0.04em]"
          style={{ color, fontSize: size, whiteSpace: 'nowrap', paddingTop: '0.04em', paddingBottom: '0.05em' }}
        >
          {text}
        </div>
      </MaskIn>
    </div>
  );
}

function leadStats(stats: PosterStat[]) {
  const order: PosterStat['id'][] = ['hours', 'tokens', 'peak', 'model'];
  const picked: PosterStat[] = [];
  for (const id of order) {
    const stat = stats.find((item) => item.id === id);
    if (!stat) continue;
    picked.push(stat);
    if (picked.length === 3) break;
  }
  return picked;
}

function statLabel(stat: PosterStat) {
  if (stat.id === 'hours') return 'Hours';
  if (stat.id === 'tokens') return 'Tokens';
  if (stat.id === 'peak') return 'Peak hour';
  return stat.kicker;
}

function shortUrl(urlLabel: string) {
  return urlLabel.replace(/^https?:\/\//, '').replace(/^www\./, '').split('?')[0];
}

/** Exported share image: stepped frame, edge-to-edge archetype, three labeled numbers. */
export const SharePoster: React.FC<{
  poster: PosterFacts;
  urlLabel: string;
  frame: FrameSpec;
  ink: string;
  accent: string;
}> = ({ poster, urlLabel, frame, ink, accent }) => {
  const mode = useStoryMotion();
  const archetype = poster.archetype || 'Wrapped';
  const words = archetype.trim().split(/\s+/).filter(Boolean);
  const stats = leadStats(poster.stats);
  const inset = frameInset(frame.shape);
  const padX = 8 + inset.x;
  const padTop = 14 + inset.y * 1.5;
  const padBottom = 8 + inset.y * 2.6;

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      data-export-bg={frame.field}
      style={{ containerType: 'inline-size', background: frame.field, color: ink, fontFamily: '"Space Grotesk", system-ui, sans-serif' }}
    >
      <StepField frame={frame} />
      <div
        className="relative z-10 flex h-full flex-col"
        style={{ padding: `${padTop}cqw ${padX}cqw ${padBottom}cqw` }}
      >
        <div>
          {words.map((word, index) => (
            <Fitted key={`${word}-${index}`} text={word} delay={0.62 + index * 0.12} color={ink} />
          ))}
        </div>
        <div className="mt-auto">
          {stats.length ? (
            <div className="flex items-end justify-between gap-[2cqw]">
              {stats.map((stat, index) => (
                <MaskIn key={stat.id} delay={mode === 'instant' ? 0 : 0.9 + index * 0.06} className="min-w-0">
                  <p className="font-display text-[15cqw] leading-none tracking-[-0.04em]">
                    <CountUp label={stat.value} from={stat.id === 'peak' ? 1 : 0} tracking={-0.04} delayMs={980} />
                  </p>
                  <p
                    className="mt-[1.4cqw] truncate font-grotesk text-[2.7cqw] font-semibold uppercase leading-none tracking-[0.12em]"
                    style={{ color: accent }}
                  >
                    {statLabel(stat)}
                  </p>
                </MaskIn>
              ))}
            </div>
          ) : null}
          <MaskIn delay={mode === 'instant' ? 0 : 1.05} className="mt-[4.5cqw]">
            <div className="flex items-center gap-[1.6cqw]">
              {poster.agents.slice(0, 3).map((agent) => (
                <BrandMark key={agent} name={agent} size="7.2cqw" />
              ))}
            </div>
            <div className="mt-[1.8cqw] flex items-center justify-between gap-[3cqw] font-grotesk text-[3cqw] font-medium leading-snug">
              <p className="min-w-0 flex-1 truncate">{poster.name}</p>
              <p className="max-w-[52%] shrink-0 truncate text-right opacity-80">{shortUrl(urlLabel)}</p>
            </div>
          </MaskIn>
        </div>
      </div>
    </div>
  );
};
