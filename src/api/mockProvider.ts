import { makeSampleResult } from '../data/sampleResult';
import type { AnalysisResult } from '../types';
import type { AnalyzeOptions, SkinAnalysisProvider } from './provider';

/** Returns the design's sample data after a short fake delay. No network. */
export class MockSkinProvider implements SkinAnalysisProvider {
  constructor(private readonly latencyMs = 900) {}

  analyze(_photo: Blob, options?: AnalyzeOptions): Promise<AnalysisResult> {
    return new Promise((resolve, reject) => {
      const signal = options?.signal;
      if (signal?.aborted) {
        reject(new DOMException('Aborted', 'AbortError'));
        return;
      }
      const timer = setTimeout(() => resolve(makeSampleResult()), this.latencyMs);
      signal?.addEventListener(
        'abort',
        () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        },
        { once: true },
      );
    });
  }
}
