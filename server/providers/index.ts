import { FaceppProvider } from './facepp';
import { PerfectCorpProvider } from './perfectcorp';
import type { ProviderId, ScoringProvider } from './types';

export const PROVIDER_IDS: ProviderId[] = ['perfectcorp', 'facepp'];

export const isProviderId = (v: unknown): v is ProviderId =>
  typeof v === 'string' && (PROVIDER_IDS as string[]).includes(v);

/** Builds every connector from environment variables (keys never leave the server). */
export function createProviders(env: NodeJS.ProcessEnv = process.env): Record<ProviderId, ScoringProvider> {
  return {
    perfectcorp: new PerfectCorpProvider({
      apiKey: env.PERFECTCORP_API_KEY,
      baseUrl: env.PERFECTCORP_BASE_URL || undefined,
      quality: env.PERFECTCORP_QUALITY === 'hd' ? 'hd' : 'sd',
    }),
    facepp: new FaceppProvider({
      apiKey: env.FACEPP_API_KEY,
      apiSecret: env.FACEPP_API_SECRET,
      url: env.FACEPP_URL || undefined,
    }),
  };
}

export * from './types';
