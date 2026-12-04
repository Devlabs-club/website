import type { StoryCardId } from './deriveStory';

export type CardPalette = {
  bg: string;
  ink: string;
  /** One solid shape color. Not a gradient stop. */
  shape: string;
};

/** Two solid colors per card, plus one shape. Flat pairs, no mesh. */
export const CARD_PALETTES: Record<StoryCardId, CardPalette> = {
  intro: { bg: '#FF3D8A', ink: '#F6F1E6', shape: '#1A27FF' },
  hours: { bg: '#D6FF3F', ink: '#111111', shape: '#111111' },
  tokens: { bg: '#FF5C1C', ink: '#FFF4E4', shape: '#FFF4E4' },
  model: { bg: '#1A27FF', ink: '#F6F1E6', shape: '#FF3D8A' },
  peak: { bg: '#FFF4E4', ink: '#111111', shape: '#FF5C1C' },
  bench: { bg: '#111111', ink: '#D6FF3F', shape: '#D6FF3F' },
  archetype: { bg: '#FF3D8A', ink: '#111111', shape: '#F6F1E6' },
  evidence: { bg: '#1A27FF', ink: '#F6F1E6', shape: '#D6FF3F' },
  share: { bg: '#111111', ink: '#F6F1E6', shape: '#D6FF3F' },
};

export const POSTER_VARIANTS = [
  { id: 'yellow', bg: '#F6F1E6', ink: '#111111' },
  { id: 'pink', bg: '#FF3D8A', ink: '#111111' },
  { id: 'blue', bg: '#1A27FF', ink: '#F6F1E6' },
  { id: 'lime', bg: '#D6FF3F', ink: '#111111' },
] as const;

export type PosterVariantId = (typeof POSTER_VARIANTS)[number]['id'];

export function agentSwatch(agent: string): { bg: string; ink: string } {
  const key = agent.toLowerCase();
  if (key.includes('claude')) return { bg: '#FF5C1C', ink: '#111111' };
  if (key.includes('cursor')) return { bg: '#1A27FF', ink: '#F6F1E6' };
  if (key.includes('codex')) return { bg: '#FF3D8A', ink: '#111111' };
  return { bg: '#D6FF3F', ink: '#111111' };
}

export const EASE_OUT = [0.16, 1, 0.3, 1] as const;
export const EASE_BACK = [0.16, 1, 0.3, 1] as const;
