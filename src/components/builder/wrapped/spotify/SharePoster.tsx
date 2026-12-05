import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { PosterFacts, PosterStat } from './deriveStory';
import { BrandMark } from './BrandLogo';
import { CountUp, useStoryMotion } from './motionBits';
import { StepField, frameInset, type FrameSpec } from './StepField';

function Fitted({ text, delay, color }: { text: string; delay: number; color: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(48);
  const mode = useStoryMotion();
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
      setSize(Math.max(28, Math.floor((width / measured) * 100 * 0.98)));
    };
    measure();
    document.fonts?.ready.then(measure).catch(() => {});
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [text]);
  const word = (
    <div
      className="font-display uppercase leading-[0.92] tracking-[-0.03em]"
      style={{ color, fontSize: size, whiteSpace: 'nowrap', paddingTop: '0.04em', paddingBottom: '0.04em' }}
    >
      {text}
    </div>
  );
  return (
    <div ref={ref} className="w-full">
      {mode === 'instant' ? (
        word
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 1.05 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ delay, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        >
          {word}
        </motion.div>
      )}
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

/** Exported share image: stepped frame, archetype, three numbers, name and URL. */
export const SharePoster: React.FC<{
  poster: PosterFacts;
  urlLabel: string;
  frame: FrameSpec;
  ink: string;
}> = ({ poster, urlLabel, frame, ink }) => {
  const mode = useStoryMotion();
  const archetype = poster.archetype || 'Wrapped';
  const words = archetype.trim().split(/\s+/).filter(Boolean);
  const stats = leadStats(poster.stats);
  const inset = frameInset(frame.shape);

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      data-export-bg={frame.field}
      style={{ containerType: 'inline-size', background: frame.field, color: ink, fontFamily: '"Space Grotesk", system-ui, sans-serif' }}
    >
      <StepField frame={frame} />
      <div
        className="relative z-10 flex h-full flex-col"
        style={{ padding: `${9 + inset.y * 1.4}cqw ${7 + inset.x}cqw ${6 + inset.y * 2.4}cqw` }}
      >
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          {words.map((word, index) => (
            <Fitted key={`${word}-${index}`} text={word} delay={0.1 + index * 0.08} color={ink} />
          ))}
        </div>
        {stats.length ? (
          <motion.div
            className="flex items-end justify-between gap-[3cqw]"
            initial={mode === 'instant' ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: mode === 'instant' ? 0 : 0.35, duration: mode === 'instant' ? 0 : 0.4 }}
          >
            {stats.map((stat) => (
              <div key={stat.id} className="min-w-0">
                <p className="font-display text-[11cqw] leading-none tracking-[-0.03em]">
                  <CountUp label={stat.value} from={stat.id === 'peak' ? 1 : 0} tracking={-0.03} delayMs={500} />
                </p>
                <p className="mt-[1.2cqw] truncate font-grotesk text-[2.6cqw] font-semibold uppercase tracking-[0.08em] opacity-70">
                  {statLabel(stat)}
                </p>
              </div>
            ))}
          </motion.div>
        ) : null}
        <div className="mt-[6cqw] flex items-center justify-between gap-[3cqw] font-grotesk text-[2.8cqw] font-medium leading-snug opacity-80">
          <div className="flex min-w-0 flex-1 items-center gap-[1.4cqw]">
            {poster.agents.slice(0, 3).map((agent) => (
              <BrandMark key={agent} name={agent} size="5cqw" />
            ))}
            <p className="ml-[0.6cqw] min-w-0 truncate">{poster.name}</p>
          </div>
          <p className="max-w-[56%] shrink-0 truncate text-right">{shortUrl(urlLabel)}</p>
        </div>
      </div>
    </div>
  );
};
