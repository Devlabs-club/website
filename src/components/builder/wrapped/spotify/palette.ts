import type { StoryCardId } from './deriveStory';
import type { FrameSpec } from './StepField';

export type CardPalette = {
  bg: string;
  ink: string;
  /** Accent for the hot data mark and the primary share button. */
  shape: string;
  frame: FrameSpec;
};

/** Neighbors never share a frame shape. Ink sits on the open center, so it contrasts with `frame.field`. */
export const CARD_PALETTES: Record<StoryCardId, CardPalette> = {
  intro: { bg: '#000000', ink: '#FFFFFF', shape: '#FF4FB0', frame: { shape: 'holo', tone: 'cyanViolet', field: '#000000' } },
  hours: { bg: '#000000', ink: '#FFFFFF', shape: '#D8FF3A', frame: { shape: 'diamond', tone: 'green', field: '#000000' } },
  tokens: { bg: '#000000', ink: '#FFFFFF', shape: '#41EEFF', frame: { shape: 'tunnel', tone: 'cyanViolet', field: '#000000' } },
  model: { bg: '#000000', ink: '#FFFFFF', shape: '#FF4FB0', frame: { shape: 'hourglass', tone: 'pink', field: '#000000' } },
  peak: { bg: '#FFE600', ink: '#0B0B0B', shape: '#FF2A5F', frame: { shape: 'flat', tone: 'redPink', field: '#FFE600' } },
  bench: { bg: '#000000', ink: '#FFFFFF', shape: '#5ED0FF', frame: { shape: 'corners', tone: 'blue', field: '#000000' } },
  archetype: { bg: '#1ED760', ink: '#0B0B0B', shape: '#0B0B0B', frame: { shape: 'flat', tone: 'darkGreen', field: '#1ED760' } },
  evidence: { bg: '#000000', ink: '#FFFFFF', shape: '#FF9AD0', frame: { shape: 'diamond', tone: 'redPink', field: '#000000' } },
  share: { bg: '#000000', ink: '#FFFFFF', shape: '#D8FF3A', frame: { shape: 'tunnel', tone: 'cyanViolet', field: '#000000' } },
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
