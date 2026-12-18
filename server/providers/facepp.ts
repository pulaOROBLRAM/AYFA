import type { ConcernId, ConcernScore } from '../../src/types';
import {
  NoFaceError,
  ProviderError,
  clampScore,
  type PhotoInput,
  type ProviderScores,
  type ScoringProvider,
} from './types';

/**
 * Face++ (Megvii) Skin Analyze, international endpoint. FOR INTERNAL TESTING ONLY:
 * Megvii is on the US Entity List, so this needs approval before any production use.
 *
 * The official docs need a console sign-in. The request and response shape here
 * follows the published Skin Analyze format (result.<item> = { value: 0|1,
 * confidence: 0–1 }); check it against the first real response, which the
 * comparison report keeps in full.
 *
 * Face++ answers "is this concern present?" per item, not a 0–100 severity.
 * We turn that into a score: p = chance the concern is present, score = 100 − 70p,
 * so a clear "no" is ~100 and a sure "yes" is 30. It has no redness item, so
 * redness is left out of Face++ results.
 */

const DEFAULT_URL = 'https://api-us.faceplusplus.com/facepp/v1/skinanalyze';

/** Which Face++ items feed each of our concerns (averaged). */
export const FACEPP_ITEMS: Partial<Record<ConcernId, string[]>> = {
  blemishes: ['acne'],
  darkSpots: ['skin_spot'],
  pores: ['pores_forehead', 'pores_left_cheek', 'pores_right_cheek', 'pores_jaw'],
  fineLines: ['forehead_wrinkle', 'crows_feet', 'eye_finelines', 'glabella_wrinkle', 'nasolabial_fold'],
  texture: ['blackhead'],
};

/** skin_type.details keys: 0 oily, 1 dry, 2 normal, 3 combination. */
const SKIN_TYPE_ITEM: Partial<Record<ConcernId, string>> = {
  oiliness: '0',
  hydration: '1',
};

export interface FaceppOptions {
  apiKey?: string;
  apiSecret?: string;
  url?: string;
  fetchImpl?: typeof fetch;
}

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);

export class FaceppProvider implements ScoringProvider {
  readonly id = 'facepp' as const;
  readonly label = 'Face++';
  private readonly apiKey: string;
  private readonly apiSecret: string;
  private readonly url: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: FaceppOptions = {}) {
    this.apiKey = options.apiKey ?? '';
    this.apiSecret = options.apiSecret ?? '';
    this.url = options.url ?? DEFAULT_URL;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0 && this.apiSecret.length > 0;
  }

  async score(photo: PhotoInput, signal?: AbortSignal): Promise<ProviderScores> {
    if (!this.isConfigured()) {
      throw new ProviderError(this.id, 'FACEPP_API_KEY and FACEPP_API_SECRET are not set.');
    }
    const form = new FormData();
    form.append('api_key', this.apiKey);
    form.append('api_secret', this.apiSecret);
    form.append(
      'image_file',
      new Blob([photo.bytes as BlobPart], { type: photo.contentType }),
      photo.fileName,
    );

    const response = await this.fetchImpl(this.url, { method: 'POST', body: form, signal });
    const body: unknown = await response.json().catch(() => null);
    const errorMessage = isDict(body) && typeof body.error_message === 'string' ? body.error_message : undefined;

    if (!response.ok || errorMessage) {
      const message = errorMessage ?? `HTTP ${response.status}`;
      if (/NO_FACE|IMAGE_ERROR|INVALID_IMAGE_SIZE|IMAGE_FILE_TOO_LARGE/i.test(message)) {
        throw new NoFaceError(message);
      }
      if (/AUTHENTICATION_ERROR|AUTHORIZATION_ERROR/i.test(message)) {
        throw new ProviderError(this.id, 'Invalid API key or secret.', 'auth');
      }
      if (/CONCURRENCY_LIMIT_EXCEEDED/i.test(message)) {
        throw new ProviderError(this.id, 'Free-tier rate limit hit. Wait a moment and retry.', 'rate_limit');
      }
      throw new ProviderError(this.id, message);
    }
    return { ...parseFaceppResult(body), raw: body };
  }
}

/** Chance (0–1) that an item is present, from Face++'s value + confidence. */
function presence(item: unknown): number | undefined {
  if (!isDict(item)) return undefined;
  const value = Number(item.value);
  const confidence = Number(item.confidence);
  if (!Number.isFinite(value) || !Number.isFinite(confidence)) return undefined;
  const c = Math.max(0, Math.min(1, confidence));
  return value >= 1 ? c : 1 - c;
}

const toScore = (p: number): number => clampScore(100 - 70 * p);

export function parseFaceppResult(body: unknown): Omit<ProviderScores, 'raw'> {
  const result = isDict(body) && isDict(body.result) ? body.result : undefined;
  if (!result) throw new NoFaceError();

  const concerns: ConcernScore[] = [];

  for (const [id, items] of Object.entries(FACEPP_ITEMS) as [ConcernId, string[]][]) {
    const ps = items.map((name) => presence(result[name])).filter((p): p is number => p !== undefined);
    if (ps.length > 0) concerns.push({ id, score: toScore(ps.reduce((a, b) => a + b, 0) / ps.length) });
  }

  const details =
    isDict(result.skin_type) && isDict(result.skin_type.details) ? result.skin_type.details : {};
  for (const [id, key] of Object.entries(SKIN_TYPE_ITEM) as [ConcernId, string][]) {
    const p = presence(details[key]);
    if (p !== undefined) concerns.push({ id, score: toScore(p) });
  }

  if (concerns.length === 0) throw new ProviderError('facepp', 'No skin scores in the result.');
  return { concerns };
}
