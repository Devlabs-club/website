import React, { useLayoutEffect, useRef, useState } from 'react';
import type { PosterFacts } from './deriveStory';

function Fitted({ text }: { text: string }) {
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
  return (
    <div ref={ref} className="w-full">
      <div className="font-display uppercase leading-none tracking-[-0.03em]" style={{ fontSize: size, whiteSpace: 'nowrap', paddingTop: '0.04em', paddingBottom: '0.06em' }}>
        {text}
      </div>
    </div>
  );
}

export const SharePoster: React.FC<{
  poster: PosterFacts;
  urlLabel: string;
}> = ({ poster, urlLabel }) => {
  const archetype = poster.archetype || 'Wrapped';
  const words = archetype.trim().split(/\s+/).filter(Boolean);
  const stats = poster.stats.slice(0, 4);

  return (
    <div
      className="flex h-full w-full flex-col bg-[#F6F1E6] px-[7cqw] py-[7cqw] text-[#111111]"
      style={{ containerType: 'inline-size', fontFamily: '"Space Grotesk", system-ui, sans-serif' }}
    >
      <p className="font-grotesk text-[3.4cqw] font-medium">Agent Wrapped</p>
      {poster.name ? <p className="mt-[3cqw] font-grotesk text-[4.6cqw] font-semibold">{poster.name}</p> : <div className="mt-[3cqw]" />}
      <div className="mt-[2cqw]">
        {words.map((word) => (
          <Fitted key={word} text={word} />
        ))}
      </div>
      <div className={`mt-auto grid gap-[3.5cqw] ${stats.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {stats.map((stat) => (
          <div key={stat.id}>
            <p className="font-display text-[11cqw] leading-none tracking-[-0.03em]">{stat.value}</p>
            <p className="mt-[1cqw] font-grotesk text-[3cqw] font-medium">{stat.kicker}</p>
          </div>
        ))}
      </div>
      <div className="mt-[5cqw] flex items-end justify-between gap-[3cqw] font-grotesk text-[2.8cqw] font-medium leading-snug">
        <p>Verified · local logs</p>
        <p className="max-w-[46%] text-right">{urlLabel}</p>
      </div>
    </div>
  );
};
