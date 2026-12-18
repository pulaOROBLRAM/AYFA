import type { ConcernScore } from '../../src/types';

/** What every skin-scoring vendor connector returns. */
export interface ProviderScores {
  /** 0–100, higher is healthier. May cover only some of the 8 concerns. */
  concerns: ConcernScore[];
  /** The vendor's own overall score (0–100), when it gives one. */
  overall?: number;
  /** The vendor's untouched response, kept for the comparison report. */
  raw: unknown;
}

export interface PhotoInput {
  bytes: Uint8Array;
  /** e.g. "image/jpeg" */
  contentType: string;
  fileName: string;
}

/**
 * The seam between our backend and a skin-scoring vendor. Phase 1 plugs in
 * Perfect Corp (and Face++ for comparison); Phase 2 adds our own model here.
 */
export interface ScoringProvider {
  readonly id: ProviderId;
  readonly label: string;
  /** False when its API keys are missing, so the server can say so up front. */
  isConfigured(): boolean;
  score(photo: PhotoInput, signal?: AbortSignal): Promise<ProviderScores>;
}

export type ProviderId = 'perfectcorp' | 'facepp';

/** The photo has no usable face. The API answers 422 for this. */
export class NoFaceError extends Error {
  constructor(message = 'No usable face found in the photo.') {
    super(message);
    this.name = 'NoFaceError';
  }
}

/** Anything else the vendor rejected: bad key, no units left, timeout... */
export class ProviderError extends Error {
  constructor(
    readonly provider: ProviderId,
    message: string,
    readonly code?: string,
  ) {
    super(`${provider}: ${message}`);
    this.name = 'ProviderError';
  }
}

export const clampScore = (n: number): number => Math.max(0, Math.min(100, Math.round(n)));
