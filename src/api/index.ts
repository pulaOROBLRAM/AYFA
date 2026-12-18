import { HttpSkinProvider } from './httpProvider';
import { MockSkinProvider } from './mockProvider';
import type { SkinAnalysisProvider } from './provider';

const baseUrl = import.meta.env.VITE_API_BASE_URL;

/** Real backend when VITE_API_BASE_URL is set, otherwise the mock. */
export const skinProvider: SkinAnalysisProvider = baseUrl
  ? new HttpSkinProvider(baseUrl, import.meta.env.VITE_SKIN_PROVIDER || undefined)
  : new MockSkinProvider();

export type { AnalyzeOptions, SkinAnalysisProvider } from './provider';
