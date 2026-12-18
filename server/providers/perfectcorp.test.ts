// @vitest-environment node
import { PerfectCorpProvider, parsePerfectCorpOutput } from './perfectcorp';
import { NoFaceError, ProviderError } from './types';

const photo = { bytes: new Uint8Array([1, 2, 3]), contentType: 'image/jpeg', fileName: 'selfie.jpg' };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const SUCCESS_OUTPUT = {
  task_status: 'success',
  results: {
    output: [
      { type: 'moisture', ui_score: 58, raw_score: 40 },
      { type: 'redness', ui_score: 64, raw_score: 55 },
      { type: 'age_spot', ui_score: 47, raw_score: 30 },
      { type: 'pore', region: 'forehead', ui_score: 90, raw_score: 88 },
      { type: 'pore', region: 'whole', ui_score: 71, raw_score: 60 },
      { type: 'wrinkle', ui_score: 66, raw_score: 50 },
      { type: 'texture', ui_score: 74, raw_score: 66 },
      { type: 'oiliness', ui_score: 69, raw_score: 61 },
      { type: 'acne', ui_score: 82, raw_score: 80 },
      { type: 'all', score: 75.7 },
    ],
  },
};

/** A fake Perfect Corp: File API → S3 PUT → create task → poll (running, then the given final state). */
function fakeApi(final: Record<string, unknown>) {
  const calls: { url: string; method: string; body?: unknown; auth?: string | null }[] = [];
  let polls = 0;
  const fetchImpl = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';
    const headers = new Headers(init?.headers);
    calls.push({
      url,
      method,
      auth: headers.get('Authorization'),
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : init?.body,
    });
    if (url.endsWith('/s2s/v2.0/file')) {
      return json({
        status: 200,
        data: {
          files: [
            {
              file_id: 'file-123',
              requests: [{ method: 'PUT', url: 'https://s3.example/upload', headers: { 'Content-Type': 'image/jpeg' } }],
            },
          ],
        },
      });
    }
    if (url === 'https://s3.example/upload') return new Response(null, { status: 200 });
    if (url.endsWith('/s2s/v2.1/task/skin-analysis') && method === 'POST') {
      return json({ status: 200, data: { task_id: 'task-9' } });
    }
    if (url.endsWith('/s2s/v2.1/task/skin-analysis/task-9')) {
      polls += 1;
      return json({ status: 200, data: polls === 1 ? { task_status: 'running' } : final });
    }
    return json({ error: 'not found' }, 404);
  });
  return { fetchImpl: fetchImpl as unknown as typeof fetch, calls };
}

describe('PerfectCorpProvider', () => {
  it('uploads, creates a task with our 8 SD actions, polls, and maps the scores', async () => {
    const { fetchImpl, calls } = fakeApi(SUCCESS_OUTPUT);
    const provider = new PerfectCorpProvider({ apiKey: 'test-key', fetchImpl, pollIntervalMs: 0 });

    const result = await provider.score(photo);

    expect(result.concerns).toEqual([
      { id: 'hydration', score: 58 },
      { id: 'redness', score: 64 },
      { id: 'darkSpots', score: 47 },
      { id: 'pores', score: 71 },
      { id: 'fineLines', score: 66 },
      { id: 'texture', score: 74 },
      { id: 'oiliness', score: 69 },
      { id: 'blemishes', score: 82 },
    ]);
    expect(result.overall).toBe(76);

    const task = calls.find((c) => c.url.endsWith('/task/skin-analysis') && c.method === 'POST');
    expect(task?.body).toEqual({
      src_file_id: 'file-123',
      dst_actions: ['moisture', 'redness', 'age_spot', 'pore', 'wrinkle', 'texture', 'oiliness', 'acne'],
      format: 'json',
    });
    expect(calls.find((c) => c.url.endsWith('/file'))?.auth).toBe('Bearer test-key');
    // The photo bytes go to the pre-signed URL, not to the API host.
    expect(calls.find((c) => c.url === 'https://s3.example/upload')?.method).toBe('PUT');
  });

  it('turns "no face" task errors into NoFaceError (no units are charged for it)', async () => {
    const { fetchImpl } = fakeApi({
      task_status: 'error',
      error: 'error_no_face',
      error_message: 'No face detected in the source image.',
    });
    const provider = new PerfectCorpProvider({ apiKey: 'k', fetchImpl, pollIntervalMs: 0 });
    await expect(provider.score(photo)).rejects.toBeInstanceOf(NoFaceError);
  });

  it('reports a bad key and an empty unit balance clearly', async () => {
    const unauthorized = vi.fn(async () => json({ status: 401, error: 'Invalid API key' }, 401));
    await expect(
      new PerfectCorpProvider({ apiKey: 'bad', fetchImpl: unauthorized as unknown as typeof fetch }).score(photo),
    ).rejects.toThrow(/invalid api key/i);

    const broke = vi.fn(async () => json({ status: 400, error_code: 'CreditInsufficiency' }, 400));
    await expect(
      new PerfectCorpProvider({ apiKey: 'k', fetchImpl: broke as unknown as typeof fetch }).score(photo),
    ).rejects.toThrow(/units/i);
  });

  it('refuses to run without a key', async () => {
    await expect(new PerfectCorpProvider().score(photo)).rejects.toBeInstanceOf(ProviderError);
  });

  it('uses hd_ actions in HD mode', () => {
    expect(new PerfectCorpProvider({ quality: 'hd' }).actions()[0]).toBe('hd_moisture');
    const hd = parsePerfectCorpOutput(
      { results: { output: [{ type: 'hd_pore', region: 'whole', ui_score: 70 }] } },
      'hd',
    );
    expect(hd.concerns).toEqual([{ id: 'pores', score: 70 }]);
  });
});
