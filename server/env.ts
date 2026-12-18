import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Loads server/.env into process.env if it exists (Node 20.12+). */
export function loadServerEnv(): void {
  const path = fileURLToPath(new URL('./.env', import.meta.url));
  if (existsSync(path)) process.loadEnvFile(path);
}
