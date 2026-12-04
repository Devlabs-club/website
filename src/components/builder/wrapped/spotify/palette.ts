import type { StoryCardId } from './deriveStory';
import type { WallpaperId } from './RibbonField';

export type CardPalette = {
  bg: string;
  ink: string;
  /** Accent for the hot data mark and the primary share button. */
  shape: string;
  wallpaper: WallpaperId;
};

/** Neighbors use different wallpapers. Ink stays light so type holds on the ribbons. */
export const CARD_PALETTES: Record<StoryCardId, CardPalette> = {
  intro: { bg: '#071433', ink: '#F4F7FF', shape: '#FF2D8A', wallpaper: 'cobalt' },
  hours: { bg: '#070806', ink: '#F6F1E6', shape: '#C6FF3A', wallpaper: 'halftone' },
  tokens: { bg: '#2A1408', ink: '#FFF6E8', shape: '#FFF1D6', wallpaper: 'ember' },
  model: { bg: '#120814', ink: '#FFF5FB', shape: '#FF2BD6', wallpaper: 'violet' },
  peak: { bg: '#071433', ink: '#F4F7FF', shape: '#FF2D8A', wallpaper: 'cobalt' },
  bench: { bg: '#070806', ink: '#F6F1E6', shape: '#FF6A1A', wallpaper: 'halftone' },
  archetype: { bg: '#2A1408', ink: '#FFF6E8', shape: '#FFF1D6', wallpaper: 'ember' },
  evidence: { bg: '#120814', ink: '#FFF5FB', shape: '#FF2BD6', wallpaper: 'violet' },
  share: { bg: '#070806', ink: '#F6F1E6', shape: '#D6FF3F', wallpaper: 'cobalt' },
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
