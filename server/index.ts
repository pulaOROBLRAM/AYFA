import { serve } from '@hono/node-server';
import { createApp } from './app';
import { loadServerEnv } from './env';
import { createProviders, isProviderId } from './providers';

loadServerEnv();

const providers = createProviders();
const defaultProvider = isProviderId(process.env.SKIN_PROVIDER) ? process.env.SKIN_PROVIDER : 'perfectcorp';
const port = Number(process.env.PORT ?? 8787);
const allowedOrigin = process.env.ALLOWED_ORIGIN ?? 'http://localhost:5173';

const app = createApp({ providers, defaultProvider, allowedOrigin });

serve({ fetch: app.fetch, port }, () => {
  console.log(`Skin analysis API on http://localhost:${port} (default provider: ${defaultProvider})`);
  for (const p of Object.values(providers)) {
    console.log(`  ${p.label.padEnd(13)} ${p.isConfigured() ? 'ready' : 'no API key (set it in server/.env)'}`);
  }
});
