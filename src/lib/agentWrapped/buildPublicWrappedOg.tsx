import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import React from 'react';
import { ImageResponse } from '@vercel/og';
import type { AgentWrappedReport } from '@/lib/agentWrapped/types';
import { deriveStory, type HoursCard, type TokensCard } from '@/components/builder/wrapped/spotify/deriveStory';

let fontPromise: Promise<ArrayBuffer> | null = null;

function loadFont() {
  if (!fontPromise) {
    fontPromise = readFile(join(process.cwd(), 'public/fonts/PPGatwick-Bold.otf')).then(
      (buf) => Uint8Array.from(buf).buffer
    );
  }
  return fontPromise;
}

export async function buildPublicWrappedOg(report: AgentWrappedReport) {
  const story = deriveStory(report);
  const hours = story.cards.find((card): card is HoursCard => card.id === 'hours');
  const tokens = story.cards.find((card): card is TokensCard => card.id === 'tokens');
  const hero = tokens?.totalLabel || (hours ? hours.heroLabel : story.poster.archetype || 'Wrapped');
  const unit = tokens ? 'tokens' : hours ? 'hours' : 'agent wrapped';
  const support = hours && tokens ? `${hours.heroLabel} hours · ${hours.periodLabel}` : story.poster.line || 'From local agent logs';
  const name = story.poster.name || 'Agent Wrapped';
  const font = await loadFont();

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#FFE14A',
          color: '#0B0B0F',
          padding: '64px',
          fontFamily: 'Gatwick',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 28 }}>
          <div>AGENT WRAPPED</div>
          <div>Powered by DevLabs</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 42 }}>{name}</div>
          <div style={{ fontSize: 168, lineHeight: 0.9, letterSpacing: -4 }}>{hero}</div>
          <div style={{ fontSize: 48 }}>{unit}</div>
          <div style={{ fontSize: 32, marginTop: 16 }}>{support}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28 }}>Verified from approved local agent logs</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: 'Gatwick', data: font, weight: 700 }],
    }
  );
}
