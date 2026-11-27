"use client";

import React, { useMemo } from "react";
import {
  companyFavicon,
  homeBuilderRows,
  type HomeBuilderCard,
} from "@/components/founder/founderHomeBuilders";

type Props = {
  /** Top band fades down; bottom band fades up. Marquees themselves scroll flat. */
  placement: "top" | "bottom";
  className?: string;
};

function ProfileCard({ card }: { card: HomeBuilderCard }) {
  return (
    <article className="founder-arc-card flex w-[22rem] shrink-0 items-start gap-3 rounded-2xl border border-[#ece7e1] bg-white px-4 py-3.5 shadow-[0_10px_28px_rgba(16,24,40,0.06)] sm:w-[24rem]">
      <img
        src={card.avatar}
        alt=""
        className="h-14 w-14 shrink-0 rounded-full object-cover"
        loading="lazy"
      />
      <div className="min-w-0 flex-1 text-left">
        <p className="truncate text-[15px] font-bold tracking-tight text-black">{card.name}</p>
        <p className="mt-0.5 truncate text-sm text-black/55">{card.headline}</p>
        <p className="mt-1 truncate text-xs text-black/40">
          {card.location} · {card.company} · {card.availability}
        </p>
        <div className="mt-2 flex min-w-0 items-center gap-2">
          <img
            src={companyFavicon(card.companyDomain)}
            alt=""
            className="h-4 w-4 shrink-0 rounded-[3px] object-contain"
            loading="lazy"
          />
          <p className="truncate text-xs font-medium text-black/55">{card.roleTitle}</p>
        </div>
      </div>
    </article>
  );
}

function MarqueeRow({
  cards,
  reverse,
  durationSec,
}: {
  cards: HomeBuilderCard[];
  reverse?: boolean;
  durationSec: number;
}) {
  const loop = useMemo(() => [...cards, ...cards, ...cards], [cards]);
  return (
    <div className="founder-arc-row relative overflow-hidden">
      <div
        className={`founder-arc-track flex w-max gap-4 ${reverse ? "founder-arc-track--reverse" : ""}`}
        style={{ ["--arc-duration" as string]: `${durationSec}s` }}
      >
        {loop.map((card, index) => (
          <ProfileCard key={`${card.name}-${index}`} card={card} />
        ))}
      </div>
    </div>
  );
}

/**
 * Three flat scrolling builder rows with an arc-shaped fade mask + orange glow.
 * Odd rows reverse direction (right → left).
 */
export default function BuilderArcMarquee({ placement, className = "" }: Props) {
  const rows = useMemo(() => homeBuilderRows(placement === "top" ? 1 : 5), [placement]);

  return (
    <div
      className={`founder-arc-band founder-arc-band--${placement} pointer-events-none absolute inset-x-0 ${
        placement === "top" ? "top-0" : "bottom-0"
      } ${className}`}
      aria-hidden="true"
    >
      <div className="founder-arc-glow" />
      <div className="founder-arc-fade" />
      <div className={`relative z-[1] flex flex-col gap-3 px-0 py-4 sm:gap-3.5 sm:py-5 ${placement === "top" ? "pt-3" : "pb-3"}`}>
        {rows.map((cards, index) => (
          <MarqueeRow
            key={`${placement}-${index}`}
            cards={cards}
            reverse={index % 2 === 1}
            durationSec={38 + index * 7}
          />
        ))}
      </div>
    </div>
  );
}
