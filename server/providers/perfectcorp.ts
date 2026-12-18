import type { ConcernId } from '../../src/types';
import {
  NoFaceError,
  ProviderError,
  clampScore,
  type PhotoInput,
  type ProviderScores,
  type ScoringProvider,
} from './types';

/**
 * Perfect Corp YouCam "AI Skin Analysis" V2.1.
 * Docs: https://docs.perfectcorp.com/reference/ai_skin_analysis
 *
 * Flow: register the file (File API) → PUT the bytes to the pre-signed URL →
 * create a task with the file id → poll the task until success or error.
 * Units are only charged when a task succeeds.
 */

const DEFAULT_BASE_URL = 'https://yce-api-01.makeupar.com';

/**
 * Our 8 concerns → Perfect Corp's SD action names (8 actions = "5~8 concerns",
 * 12 units per scan). HD names are the same with an `hd_` prefix (16 units) and
 * need a photo whose short side is at least 1080 px; the app sends at most
 * 1280 px on the long side, so SD is the default.
 */
export const PERFECTCORP_ACTIONS: Record<ConcernId, string> = {
  hydration: 'moisture',
  redness: 'redness',
  darkSpots: 'age_spot',
  pores: 'pore',
  fineLines: 'wrinkle',
  texture: 'texture',
  oiliness: 'oiliness',
  blemishes: 'acne',
};

/** Task errors that mean "retake the photo", not "the service is broken". */
const PHOTO_ERRORS = new Set([
  'error_no_face',
  'error_pose',
  'error_face_parsing',
  'error_src_face_too_small',
  'error_src_face_out_of_bound',
  'error_lighting_dark',
  'error_below_min_image_size',
]);

export interface PerfectCorpOptions {
  apiKey?: string;
  baseUrl?: string;
  quality?: 'sd' | 'hd';
  pollIntervalMs?: number;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);

export class PerfectCorpProvider implements ScoringProvider {
  readonly id = 'perfectcorp' as const;
  readonly label = 'Perfect Corp';
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly quality: 'sd' | 'hd';
  private readonly pollIntervalMs: number;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: PerfectCorpOptions = {}) {
    this.apiKey = options.apiKey ?? '';
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/$/, '');
    this.quality = options.quality ?? 'sd';
    this.pollIntervalMs = options.pollIntervalMs ?? 3000;
    this.timeoutMs = options.timeoutMs ?? 90_000;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  isConfigured(): boolean {
    return this.apiKey.length > 0;
  }

  /** The action names sent to Perfect Corp, in our concern order. */
  actions(): string[] {
    const prefix = this.quality === 'hd' ? 'hd_' : '';
    return Object.values(PERFECTCORP_ACTIONS).map((a) => prefix + a);
  }

  async score(photo: PhotoInput, signal?: AbortSignal): Promise<ProviderScores> {
    if (!this.isConfigured()) throw new ProviderError(this.id, 'PERFECTCORP_API_KEY is not set.');

    const fileId = await this.upload(photo, signal);
    const taskId = await this.createTask(fileId, signal);
    const data = await this.poll(taskId, signal);
    return { ...parsePerfectCorpOutput(data, this.quality), raw: data };
  }

  private async api(path: string, init: RequestInit, signal?: AbortSignal): Promise<Dict> {
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      ...init,
      signal,
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        ...init.headers,
      },
    });
    const body: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const code = isDict(body) && typeof body.error_code === 'string' ? body.error_code : undefined;
      const message =
        isDict(body) && typeof body.error === 'string'
          ? body.error
          : `HTTP ${response.status}`;
      if (response.status === 401) throw new ProviderError(this.id, 'Invalid API key.', 'auth');
      if (code === 'CreditInsufficiency') {
        throw new ProviderError(this.id, 'Not enough units left on the account.', code);
      }
      throw new ProviderError(this.id, message, code);
    }
    if (!isDict(body) || !isDict(body.data)) throw new ProviderError(this.id, 'Unexpected response.');
    return body.data;
  }

  private async upload(photo: PhotoInput, signal?: AbortSignal): Promise<string> {
    const data = await this.api(
      '/s2s/v2.0/file',
      {
        method: 'POST',
        body: JSON.stringify({
          files: [
            {
              content_type: photo.contentType,
              file_name: photo.fileName,
              file_size: photo.bytes.byteLength,
            },
          ],
        }),
      },
      signal,
    );
    const file = Array.isArray(data.files) ? data.files[0] : undefined;
    const request = isDict(file) && Array.isArray(file.requests) ? file.requests[0] : undefined;
    if (!isDict(file) || typeof file.file_id !== 'string' || !isDict(request) || typeof request.url !== 'string') {
      throw new ProviderError(this.id, 'File API did not return an upload URL.');
    }

    // The File API only registers the file; the bytes go to this pre-signed URL.
    const headers = isDict(request.headers)
      ? Object.fromEntries(Object.entries(request.headers).map(([k, v]) => [k, String(v)]))
      : { 'Content-Type': photo.contentType };
    const put = await this.fetchImpl(request.url, {
      method: typeof request.method === 'string' ? request.method : 'PUT',
      headers,
      body: new Blob([photo.bytes as BlobPart], { type: photo.contentType }),
      signal,
    });
    if (!put.ok) throw new ProviderError(this.id, `Photo upload failed (HTTP ${put.status}).`);
    return file.file_id;
  }

  private async createTask(fileId: string, signal?: AbortSignal): Promise<string> {
    const data = await this.api(
      '/s2s/v2.1/task/skin-analysis',
      {
        method: 'POST',
        body: JSON.stringify({ src_file_id: fileId, dst_actions: this.actions(), format: 'json' }),
      },
      signal,
    );
    if (typeof data.task_id !== 'string') throw new ProviderError(this.id, 'No task id returned.');
    return data.task_id;
  }

  private async poll(taskId: string, signal?: AbortSignal): Promise<Dict> {
    const deadline = Date.now() + this.timeoutMs;
    for (;;) {
      const data = await this.api(
        `/s2s/v2.1/task/skin-analysis/${encodeURIComponent(taskId)}`,
        { method: 'GET' },
        signal,
      );
      if (data.task_status === 'success') return data;
      if (data.task_status === 'error') {
        const code = typeof data.error === 'string' ? data.error : 'unknown_error';
        const detail = typeof data.error_message === 'string' ? data.error_message : code;
        if (PHOTO_ERRORS.has(code)) throw new NoFaceError(detail);
        throw new ProviderError(this.id, detail, code);
      }
      if (Date.now() > deadline) throw new ProviderError(this.id, 'Analysis timed out.', 'timeout');
      await sleep(this.pollIntervalMs, signal);
    }
  }
}

/**
 * Reads `data.results.output` (format "json"): items with `type`, optional
 * `region`, and `ui_score` (1–100, higher is healthier). Region-based concerns
 * use the "whole" face item; type "all" carries the overall score.
 */
export function parsePerfectCorpOutput(
  data: unknown,
  quality: 'sd' | 'hd' = 'sd',
): Omit<ProviderScores, 'raw'> {
  const results = isDict(data) && isDict(data.results) ? data.results : undefined;
  const output = results && Array.isArray(results.output) ? results.output.filter(isDict) : [];
  const prefix = quality === 'hd' ? 'hd_' : '';

  const scoreFor = (action: string): number | undefined => {
    const items = output.filter((o) => o.type === prefix + action);
    const item =
      items.find((o) => o.region === undefined || o.region === 'whole') ?? items[0];
    const value = item?.ui_score ?? item?.score;
    return typeof value === 'number' ? value : undefined;
  };

  const concerns = (Object.entries(PERFECTCORP_ACTIONS) as [ConcernId, string][])
    .map(([id, action]) => ({ id, score: scoreFor(action) }))
    .filter((c): c is { id: ConcernId; score: number } => c.score !== undefined)
    .map((c) => ({ id: c.id, score: clampScore(c.score) }));

  if (concerns.length === 0) throw new ProviderError('perfectcorp', 'No skin scores in the result.');

  const all = output.find((o) => o.type === 'all');
  const overall = typeof all?.score === 'number' ? clampScore(all.score) : undefined;
  return { concerns, overall };
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}
