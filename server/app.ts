import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { buildAnalysisResult } from './engine';
import {
  NoFaceError,
  ProviderError,
  isProviderId,
  type PhotoInput,
  type ProviderId,
  type ScoringProvider,
} from './providers';

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png']);

export interface AppOptions {
  providers: Record<ProviderId, ScoringProvider>;
  defaultProvider: ProviderId;
  allowedOrigin: string;
}

/**
 * The backend the React app talks to (see README "Backend contract").
 *
 *   GET  /health                       which vendors have keys configured
 *   POST /analyze?provider=<id>        photo → AnalysisResult from one vendor
 *   POST /compare                      photo → every configured vendor, side by side
 *
 * The photo is only held in memory for the request and is never written to disk.
 */
export function createApp({ providers, defaultProvider, allowedOrigin }: AppOptions) {
  const app = new Hono();
  app.use('*', cors({ origin: allowedOrigin }));

  app.get('/health', (c) =>
    c.json({
      ok: true,
      defaultProvider,
      providers: Object.fromEntries(
        Object.values(providers).map((p) => [p.id, { label: p.label, configured: p.isConfigured() }]),
      ),
    }),
  );

  app.post('/analyze', async (c) => {
    const requested = c.req.query('provider') ?? defaultProvider;
    if (!isProviderId(requested)) return c.json({ error: `Unknown provider "${requested}".` }, 400);
    const provider = providers[requested];
    if (!provider.isConfigured()) {
      return c.json({ error: `${provider.label} has no API key configured on the server.` }, 503);
    }

    const photo = await readPhoto(c.req.raw);
    if ('error' in photo) {
      console.warn('[analyze] rejected photo:', photo.error);
      return c.json({ error: photo.error }, 400);
    }

    try {
      const scores = await provider.score(photo, c.req.raw.signal);
      return c.json(buildAnalysisResult(scores, provider.label));
    } catch (error) {
      return errorResponse(c, error);
    }
  });

  app.post('/compare', async (c) => {
    const photo = await readPhoto(c.req.raw);
    if ('error' in photo) {
      console.warn('[analyze] rejected photo:', photo.error);
      return c.json({ error: photo.error }, 400);
    }

    const configured = Object.values(providers).filter((p) => p.isConfigured());
    if (configured.length === 0) return c.json({ error: 'No provider has API keys configured.' }, 503);

    const entries = await Promise.all(
      configured.map(async (p) => {
        const started = Date.now();
        try {
          const scores = await p.score(photo, c.req.raw.signal);
          return [p.id, { ok: true, ms: Date.now() - started, result: buildAnalysisResult(scores, p.label) }];
        } catch (error) {
          return [p.id, { ok: false, ms: Date.now() - started, error: describe(error) }];
        }
      }),
    );
    return c.json({ results: Object.fromEntries(entries) });
  });

  return app;
}

async function readPhoto(request: Request): Promise<PhotoInput | { error: string }> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return { error: 'Send the photo as multipart/form-data in a field named "photo".' };
  }
  const file = form.get('photo');
  if (!(file instanceof File)) return { error: 'Missing "photo" file.' };
  if (!ALLOWED_TYPES.has(file.type)) return { error: 'The photo must be a JPEG or PNG.' };
  if (file.size > MAX_BYTES) return { error: 'The photo must be under 10 MB.' };
  return {
    bytes: new Uint8Array(await file.arrayBuffer()),
    contentType: file.type,
    fileName: file.type === 'image/png' ? 'selfie.png' : 'selfie.jpg',
  };
}

function describe(error: unknown): { message: string; code?: string } {
  if (error instanceof NoFaceError) return { message: error.message, code: 'no_face' };
  if (error instanceof ProviderError) return { message: error.message, code: error.code };
  return { message: error instanceof Error ? error.message : 'Unknown error' };
}

function errorResponse(c: { json: (body: unknown, status: 422 | 502) => Response }, error: unknown) {
  if (error instanceof NoFaceError) return c.json({ error: error.message }, 422);
  // Log the vendor's reason on the server; the app shows a generic message.
  console.error('[analyze]', error);
  return c.json({ error: describe(error).message }, 502);
}
