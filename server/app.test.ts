// @vitest-environment node
import { parseAnalysisResult } from '../src/api/parse';
import { createApp } from './app';
import { buildAnalysisResult } from './engine';
import { NoFaceError, type ProviderId, type ScoringProvider } from './providers';

const SCORES = [
  { id: 'hydration' as const, score: 58 },
  { id: 'darkSpots' as const, score: 47 },
  { id: 'pores' as const, score: 71 },
  { id: 'blemishes' as const, score: 82 },
];

function fakeProvider(id: ProviderId, behaviour: 'ok' | 'noface' | 'unconfigured'): ScoringProvider {
  return {
    id,
    label: id === 'perfectcorp' ? 'Perfect Corp' : 'Face++',
    isConfigured: () => behaviour !== 'unconfigured',
    score: async () => {
      if (behaviour === 'noface') throw new NoFaceError('No face detected in the source image.');
      return { concerns: SCORES, raw: {} };
    },
  };
}

const app = (perfectcorp: 'ok' | 'noface' | 'unconfigured', facepp: 'ok' | 'noface' | 'unconfigured' = 'unconfigured') =>
  createApp({
    providers: { perfectcorp: fakeProvider('perfectcorp', perfectcorp), facepp: fakeProvider('facepp', facepp) },
    defaultProvider: 'perfectcorp',
    allowedOrigin: 'http://localhost:5173',
  });

const photoForm = (type = 'image/jpeg') => {
  const form = new FormData();
  form.append('photo', new File([new Uint8Array([1, 2, 3])], 'selfie.jpg', { type }));
  form.append('savePhoto', 'false');
  return form;
};

describe('server', () => {
  it('/analyze returns a result the React app accepts', async () => {
    const res = await app('ok').request('/analyze', { method: 'POST', body: photoForm() });
    expect(res.status).toBe(200);
    const result = parseAnalysisResult(await res.json());
    expect(result.provider).toBe('Perfect Corp');
    expect(result.isSample).toBe(false);
    expect(result.focusAreas).toEqual(['darkSpots', 'hydration']);
    expect(result.routine).toHaveLength(8);
  });

  it('answers 422 when there is no usable face (the app shows its retake message)', async () => {
    const res = await app('noface').request('/analyze', { method: 'POST', body: photoForm() });
    expect(res.status).toBe(422);
  });

  it('answers 503 for a provider without keys and 400 for an unknown one or a bad file', async () => {
    expect((await app('ok').request('/analyze?provider=facepp', { method: 'POST', body: photoForm() })).status).toBe(503);
    expect((await app('ok').request('/analyze?provider=nope', { method: 'POST', body: photoForm() })).status).toBe(400);
    expect((await app('ok').request('/analyze', { method: 'POST', body: photoForm('image/gif') })).status).toBe(400);
  });

  it('/compare runs every configured provider and keeps going when one fails', async () => {
    const res = await app('ok', 'noface').request('/compare', { method: 'POST', body: photoForm() });
    const body = (await res.json()) as { results: Record<string, { ok: boolean; error?: { code?: string } }> };
    expect(body.results.perfectcorp.ok).toBe(true);
    expect(body.results.facepp).toMatchObject({ ok: false, error: { code: 'no_face' } });
  });

  it('/health says which providers have keys', async () => {
    const body = await (await app('ok').request('/health')).json();
    expect(body.providers.perfectcorp.configured).toBe(true);
    expect(body.providers.facepp.configured).toBe(false);
  });
});

describe('buildAnalysisResult', () => {
  it('picks the two lowest scores as focus areas and pre-selects their clinic services', () => {
    const result = buildAnalysisResult({ concerns: SCORES, raw: {} }, 'Test', 'id-1');
    expect(result.overall).toBe(65);
    expect(result.focusAreas).toEqual(['darkSpots', 'hydration']);
    expect(result.services.filter((s) => s.recommended).map((s) => s.id)).toEqual(['darkSpots', 'hydration']);
    expect(result.explanations.pores).toMatch(/refined/);
    expect(result.routine.find((s) => s.id === 'am-serum')?.why).toMatch(/dark spots/);
  });
});
