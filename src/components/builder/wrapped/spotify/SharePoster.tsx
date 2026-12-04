import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { PosterFacts, PosterStat } from './deriveStory';
import { useStoryMotion } from './motionBits';
import { RibbonField, type WallpaperId } from './RibbonField';

function Fitted({ text, delay }: { text: string; delay: number }) {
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
      style={{ fontSize: size, whiteSpace: 'nowrap', paddingTop: '0.04em', paddingBottom: '0.04em' }}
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

function unitFor(stat: PosterStat) {
  if (stat.id === 'hours') return 'hours';
  if (stat.id === 'tokens') return 'tokens';
  if (stat.id === 'peak') return 'peak hour';
  return stat.kicker;
}

/** The exported share image: one wallpaper, one archetype, three numbers, a quiet signature. */
export const SharePoster: React.FC<{
  poster: PosterFacts;
  urlLabel: string;
  wallpaper: WallpaperId;
  ink: string;
}> = ({ poster, urlLabel, wallpaper, ink }) => {
  const mode = useStoryMotion();
  const archetype = poster.archetype || 'Wrapped';
  const words = archetype.trim().split(/\s+/).filter(Boolean);
  const stats = poster.stats.slice(0, 3);

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      style={{ containerType: 'inline-size', color: ink, fontFamily: '"Space Grotesk", system-ui, sans-serif' }}
    >
      <RibbonField variant={wallpaper} seed="share" />
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(ellipse 90% 46% at 50% 44%, rgba(0,0,0,0.58) 0%, rgba(0,0,0,0.22) 55%, transparent 80%), linear-gradient(to top, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.3) 26%, transparent 42%)',
        }}
      />
      <div className="relative z-10 flex h-full flex-col px-[7cqw] pb-[6cqw] pt-[9cqw]" style={{ textShadow: '0 6px 20px rgba(0,0,0,0.5)' }}>
        <div className="flex min-h-0 flex-1 flex-col justify-center">
          {words.map((word, index) => (
            <Fitted key={`${word}-${index}`} text={word} delay={0.1 + index * 0.08} />
          ))}
        </div>
        {stats.length ? (
          <motion.div
            className="flex items-end justify-between gap-[4cqw]"
            initial={mode === 'instant' ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: mode === 'instant' ? 0 : 0.35, duration: mode === 'instant' ? 0 : 0.4 }}
          >
            {stats.map((stat) => (
              <div key={stat.id} className="min-w-0">
                <p className="font-display text-[13cqw] leading-none tracking-[-0.02em]">{stat.value}</p>
                <p className="mt-[1.2cqw] truncate font-grotesk text-[3.2cqw] font-medium opacity-75">{unitFor(stat)}</p>
              </div>
            ))}
          </motion.div>
        ) : null}
        <div className="mt-[7cqw] flex items-end justify-between gap-[3cqw] font-grotesk text-[2.8cqw] font-medium leading-snug opacity-80">
          <p className="min-w-0 truncate">{poster.name}</p>
          <p className="max-w-[60%] truncate text-right">{urlLabel}</p>
        </div>
      </div>
    </div>
  );
};
