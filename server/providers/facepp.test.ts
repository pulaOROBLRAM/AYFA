// @vitest-environment node
import { FaceppProvider, parseFaceppResult } from './facepp';
import { NoFaceError } from './types';

const photo = { bytes: new Uint8Array([1, 2, 3]), contentType: 'image/jpeg', fileName: 'selfie.jpg' };
const item = (value: number, confidence: number) => ({ value, confidence });

const RESULT = {
  request_id: 'r1',
  result: {
    acne: item(1, 0.9), // surely acne → low score
    skin_spot: item(0, 1), // surely no spots → 100
    pores_forehead: item(1, 1),
    pores_left_cheek: item(0, 1),
    pores_right_cheek: item(0, 1),
    pores_jaw: item(0, 1),
    forehead_wrinkle: item(0, 0.8),
    crows_feet: item(0, 0.8),
    eye_finelines: item(0, 0.8),
    glabella_wrinkle: item(0, 0.8),
    nasolabial_fold: item(0, 0.8),
    blackhead: item(1, 0.5),
    skin_type: { skin_type: 0, details: { 0: item(1, 0.7), 1: item(0, 0.9), 2: item(0, 0.9), 3: item(0, 0.9) } },
  },
};

describe('parseFaceppResult', () => {
  it('turns present/absent + confidence into 0–100 scores (higher is healthier)', () => {
    const { concerns } = parseFaceppResult(RESULT);
    const score = Object.fromEntries(concerns.map((c) => [c.id, c.score]));
    expect(score.blemishes).toBe(37); // 100 − 70 × 0.9
    expect(score.darkSpots).toBe(100);
    expect(score.pores).toBe(83); // one of four regions → p = 0.25
    expect(score.fineLines).toBe(86); // p = 0.2
    expect(score.texture).toBe(65); // p = 0.5
    expect(score.oiliness).toBe(51); // oily, p = 0.7
    expect(score.hydration).toBe(93); // not dry, p = 0.1
    // Face++ has no redness item.
    expect(score.redness).toBeUndefined();
  });

  it('treats a response with no result as "no usable face"', () => {
    expect(() => parseFaceppResult({ error_message: 'NO_FACE_FOUND' })).toThrow(NoFaceError);
  });
});

describe('FaceppProvider', () => {
  it('posts key, secret and the photo as multipart, then parses', async () => {
    let sent: FormData | undefined;
    const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      sent = init?.body as FormData;
      return new Response(JSON.stringify(RESULT), { status: 200 });
    });
    const provider = new FaceppProvider({ apiKey: 'k', apiSecret: 's', fetchImpl: fetchImpl as unknown as typeof fetch });
    const result = await provider.score(photo);
    expect(sent?.get('api_key')).toBe('k');
    expect(sent?.get('api_secret')).toBe('s');
    expect(sent?.get('image_file')).toBeInstanceOf(Blob);
    expect(result.concerns.length).toBe(7);
  });

  it('maps Face++ error messages', async () => {
    const reply = (msg: string, status: number) =>
      vi.fn(async () => new Response(JSON.stringify({ error_message: msg }), { status })) as unknown as typeof fetch;
    const make = (fetchImpl: typeof fetch) => new FaceppProvider({ apiKey: 'k', apiSecret: 's', fetchImpl });

    await expect(make(reply('NO_FACE_FOUND', 200)).score(photo)).rejects.toBeInstanceOf(NoFaceError);
    await expect(make(reply('AUTHENTICATION_ERROR', 401)).score(photo)).rejects.toThrow(/key or secret/i);
    await expect(make(reply('CONCURRENCY_LIMIT_EXCEEDED', 403)).score(photo)).rejects.toThrow(/rate limit/i);
  });
});
