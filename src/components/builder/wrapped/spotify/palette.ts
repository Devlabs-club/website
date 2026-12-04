import type { StoryCardId } from './deriveStory';

export type CardPalette = {
  bg: string;
  ink: string;
  accent: string;
  accent2: string;
  accent3: string;
};

/** Saturated Spotify-style blocks. No near-black fields. */
export const CARD_PALETTES: Record<StoryCardId, CardPalette> = {
  intro: { bg: '#FF2BD6', ink: '#0B0B0F', accent: '#C6FF3D', accent2: '#2B4BFF', accent3: '#FFE14A' },
  hours: { bg: '#FFE14A', ink: '#0B0B0F', accent: '#2B4BFF', accent2: '#FF6A1A', accent3: '#FF2BD6' },
  tokens: { bg: '#FF3B1F', ink: '#0B0B0F', accent: '#FFE14A', accent2: '#FFF4E0', accent3: '#2B4BFF' },
  model: { bg: '#2B4BFF', ink: '#FFFFFF', accent: '#FF4FA3', accent2: '#9B6BFF', accent3: '#1A2F9A' },
  peak: { bg: '#FF6A1A', ink: '#0B0B0F', accent: '#FFE14A', accent2: '#3B1AFF', accent3: '#FFFFFF' },
  bench: { bg: '#C6FF3D', ink: '#0B0B0F', accent: '#7A2CFF', accent2: '#FF6A1A', accent3: '#2B4BFF' },
  archetype: { bg: '#FF4FA3', ink: '#0B0B0F', accent: '#FFE14A', accent2: '#5CF2C0', accent3: '#2B4BFF' },
  evidence: { bg: '#5CF2C0', ink: '#0B0B0F', accent: '#7A2CFF', accent2: '#FF6A1A', accent3: '#2B4BFF' },
  share: { bg: '#FF6A1A', ink: '#0B0B0F', accent: '#FFE14A', accent2: '#FFFFFF', accent3: '#FF2BD6' },
};

export const POSTER_VARIANTS = [
  { id: 'yellow', bg: '#FFE14A', ink: '#0B0B0F' },
  { id: 'pink', bg: '#FF2BD6', ink: '#0B0B0F' },
  { id: 'blue', bg: '#2B4BFF', ink: '#FFFFFF' },
  { id: 'lime', bg: '#C6FF3D', ink: '#0B0B0F' },
] as const;

export type PosterVariantId = (typeof POSTER_VARIANTS)[number]['id'];

export function agentSwatch(agent: string): { bg: string; ink: string } {
  const key = agent.toLowerCase();
  if (key.includes('claude')) return { bg: '#FF6A1A', ink: '#0B0B0F' };
  if (key.includes('cursor')) return { bg: '#2B4BFF', ink: '#FFFFFF' };
  if (key.includes('codex')) return { bg: '#7A2CFF', ink: '#FFFFFF' };
  if (key.includes('manual')) return { bg: '#0B0B0F', ink: '#FFE14A' };
  return { bg: '#FF2BD6', ink: '#0B0B0F' };
}

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_BACK = [0.34, 1.56, 0.64, 1] as const;
