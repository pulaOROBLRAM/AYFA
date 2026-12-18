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
  constructor(private readonly baseUrl: string) {}

  async analyze(photo: Blob, options?: AnalyzeOptions): Promise<AnalysisResult> {
    const body = new FormData();
    body.append('photo', photo, 'selfie.jpg');
    body.append('savePhoto', String(options?.savePhoto === true));

    const response = await fetch(`${this.baseUrl.replace(/\/$/, '')}/analyze`, {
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
      throw new Error('The analysis service isn’t available right now. Please try again.');
    }
    return parseAnalysisResult(await response.json());
  }
}
