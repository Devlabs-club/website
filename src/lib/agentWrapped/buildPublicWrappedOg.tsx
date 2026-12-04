import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import React from 'react';
import { ImageResponse } from '@vercel/og';
import type { AgentWrappedReport } from '@/lib/agentWrapped/types';
import { deriveStory, type HoursCard, type TokensCard } from '@/components/builder/wrapped/spotify/deriveStory';

let fontPromise: Promise<{ data: ArrayBuffer; name: string }> | null = null;

function loadFont() {
  if (!fontPromise) {
    fontPromise = (async () => {
      try {
        const css = await fetch('https://fonts.googleapis.com/css2?family=Anton&display=swap', {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          },
        });
        const text = await css.text();
        const url = text.match(/url\((https:[^)]+)\)/)?.[1];
        if (!url) throw new Error('no font url');
        const font = await fetch(url);
        if (!font.ok) throw new Error('font fetch');
        return { data: await font.arrayBuffer(), name: 'Anton' };
      } catch {
        const buf = await readFile(join(process.cwd(), 'public/fonts/PPGatwick-Bold.otf'));
        return { data: Uint8Array.from(buf).buffer, name: 'Gatwick' };
      }
    })();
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
          background: '#D6FF3F',
          color: '#111111',
          padding: '72px',
          fontFamily: font.name,
        }}
      >
        <div style={{ display: 'flex', fontSize: 28 }}>{name}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 168, lineHeight: 0.86, letterSpacing: -2 }}>{hero}</div>
          <div style={{ fontSize: 42, marginTop: 12 }}>{unit}</div>
          <div style={{ fontSize: 32, marginTop: 16 }}>{support}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 24 }}>Agent Wrapped · DevLabs</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [{ name: font.name, data: font.data, weight: 400 }],
    }
  );
}
