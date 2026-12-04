import React from 'react';
import type { PosterFacts } from './deriveStory';
import { heroCqw } from './deriveStory';
import type { PosterVariantId } from './palette';
import { POSTER_VARIANTS } from './palette';

export const SharePoster: React.FC<{
  poster: PosterFacts;
  variantId: PosterVariantId;
  hideName: boolean;
  urlLabel: string;
}> = ({ poster, variantId, hideName, urlLabel }) => {
  const variant = POSTER_VARIANTS.find((item) => item.id === variantId) || POSTER_VARIANTS[0];
  const archetype = poster.archetype || 'Agent Wrapped';
  const words = archetype.trim().split(/\s+/).filter(Boolean);
  const size = heroCqw(archetype);

  return (
    <div
      className="flex h-full w-full flex-col overflow-hidden px-[6.5cqw] py-[6cqw]"
      style={{ background: variant.bg, color: variant.ink, containerType: 'inline-size' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex h-[8cqw] w-[8cqw] items-center justify-center rounded-[1.4cqw] bg-white">
          <img src="/logo.png" alt="" className="h-[5.4cqw] w-[5.4cqw] object-contain" />
        </span>
        <span className="font-mono text-[2.6cqw] font-bold uppercase tracking-[0.14em]">Agent Wrapped</span>
      </div>

      {hideName || !poster.name ? (
        <div className="h-[3cqw]" />
      ) : (
        <p className="mt-[4cqw] font-gatwick text-[5.2cqw] font-black leading-tight tracking-[-0.04em]">{poster.name}</p>
      )}

      <h3
        className="mt-[2cqw] font-gatwick font-black uppercase leading-[0.86] tracking-[-0.045em]"
        style={{ fontSize: `${Math.min(size, 15)}cqw` }}
      >
        {(words.length > 1 ? words : [archetype]).map((word, index) => (
          <span key={`${word}-${index}`} className="block">
            {word}
          </span>
        ))}
      </h3>

      {poster.line ? (
        <p className="mt-[2.5cqw] max-w-[34ch] text-[3.3cqw] font-semibold leading-snug">{poster.line}</p>
      ) : null}

      {poster.stats.length ? (
        <div className={`mt-auto grid gap-[1.6cqw] ${poster.stats.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
          {poster.stats.map((stat) => (
            <div
              key={stat.id}
              className="border-[0.5cqw] border-[#0B0B0F] px-[2.2cqw] py-[2cqw]"
              style={{ background: stat.bg, color: stat.ink }}
            >
              <p className="font-mono text-[2.3cqw] font-bold uppercase tracking-[0.12em]">{stat.kicker}</p>
              <p className="mt-[0.6cqw] font-gatwick text-[8.2cqw] font-black leading-none tracking-[-0.04em]">{stat.value}</p>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-auto" />
      )}

      <div className="mt-[2.4cqw] flex flex-wrap items-center gap-[1.2cqw]">
        {poster.agents.map((agent) => (
          <span key={agent} className="border-[0.35cqw] border-current px-[1.4cqw] py-[0.7cqw] font-mono text-[2.3cqw] font-bold uppercase tracking-[0.08em]">
            {agent}
          </span>
        ))}
        {poster.evidence ? (
          <span className="bg-[#0B0B0F] px-[1.4cqw] py-[0.7cqw] font-mono text-[2.3cqw] font-bold uppercase tracking-[0.08em] text-[#C6FF3D]">
            {poster.evidence} evidence
          </span>
        ) : null}
      </div>

      <div className="mt-[3cqw] flex items-end justify-between gap-3 font-mono text-[2.5cqw] font-bold leading-tight">
        <p className="max-w-[62%]">Verified by approved local agent analysis</p>
        <p className="max-w-[48%] text-right">{urlLabel}</p>
      </div>
    </div>
  );
};
