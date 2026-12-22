import type { AnalysisResult } from '../types';
import { parseAnalysisResult } from './parse';
import type { AnalyzeOptions, SkinAnalysisProvider } from './provider';

/**
 * Talks to YOUR backend, never to the skin-analysis vendor directly, so API
 * keys stay on the server.
 *
 *   POST {baseUrl}/analyze        multipart/form-data
 *     photo      the selfie (image/jpeg)
 *     savePhoto  "true" | "false"
 *   → 200 application/json        see AnalysisResult in src/types.ts
 *   → 422                         no usable face in the photo
 */
export class HttpSkinProvider implements SkinAnalysisProvider {
  constructor(
    private readonly baseUrl: string,
    /** Optional vendor to ask the backend for ("perfectcorp" | "facepp"), for testing. */
    private readonly skinProvider?: string,
  ) {}

  async analyze(photo: Blob, options?: AnalyzeOptions): Promise<AnalysisResult> {
    const body = new FormData();
    body.append('photo', photo, 'selfie.jpg');
    body.append('savePhoto', String(options?.savePhoto === true));

    const query = this.skinProvider ? `?provider=${encodeURIComponent(this.skinProvider)}` : '';
    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/analyze${query}`, {
      method: 'POST',
      body,
      signal: options?.signal,
    });

    if (response.status === 422) {
      throw new Error(
        'We couldn’t find a clear face in that photo. Try again in good light, facing the camera.',
      );
    }
    if (!response.ok) {
      // Keep the backend's reason visible in the browser console for testing.
      console.warn('[analyze]', response.status, await response.text().catch(() => ''));
      throw new Error('The analysis service isn’t available right now. Please try again.');
    }
    return parseAnalysisResult(await response.json());
  }
}
