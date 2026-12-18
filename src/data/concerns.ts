import type { ConcernId } from '../types';

/** Display order on the report. */
export const CONCERN_ORDER: ConcernId[] = [
  'hydration',
  'redness',
  'darkSpots',
  'pores',
  'fineLines',
  'texture',
  'oiliness',
  'blemishes',
];

export const CONCERN_LABELS: Record<ConcernId, string> = {
  hydration: 'Hydration',
  redness: 'Redness',
  darkSpots: 'Dark spots',
  pores: 'Pores',
  fineLines: 'Fine lines',
  texture: 'Texture',
  oiliness: 'Oiliness',
  blemishes: 'Blemishes',
};

/** Scores below this are flagged "Focus" (label + orange bar). */
export const FOCUS_THRESHOLD = 60;

export const isFocus = (score: number): boolean => score < FOCUS_THRESHOLD;
