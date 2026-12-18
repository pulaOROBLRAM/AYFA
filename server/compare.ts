/**
 * Runs the same photos through every configured provider and writes a report.
 *
 *   npm run compare -- <folder-or-photo> [--only perfectcorp|facepp] [--dry-run]
 *
 * Writes reports/compare-<timestamp>.json (mapped scores + each vendor's raw
 * response) and reports/compare-<timestamp>.csv (one row per photo and concern).
 * Perfect Corp charges 12 units per photo (SD, 8 concerns); --dry-run shows
 * what would run without calling anything.
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { CONCERN_LABELS, CONCERN_ORDER } from '../src/data/concerns';
import { loadServerEnv } from './env';
import { createProviders, isProviderId, NoFaceError, ProviderError, type ScoringProvider } from './providers';

const TYPES: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' };
const PERFECTCORP_UNITS_PER_PHOTO = 12;

loadServerEnv();
const args = process.argv.slice(2);
const target = args.find((a) => !a.startsWith('--'));
const onlyIndex = args.indexOf('--only');
const only = onlyIndex >= 0 ? args[onlyIndex + 1] : undefined;
const dryRun = args.includes('--dry-run');

if (!target) {
  console.error('Usage: npm run compare -- <folder-or-photo> [--only perfectcorp|facepp] [--dry-run]');
  process.exit(1);
}
if (only !== undefined && !isProviderId(only)) {
  console.error(`--only must be perfectcorp or facepp, not "${only}".`);
  process.exit(1);
}

const root = resolve(target);
const photos = statSync(root).isDirectory()
  ? readdirSync(root)
      .filter((f) => TYPES[extname(f).toLowerCase()])
      .sort()
      .map((f) => join(root, f))
  : [root];

const providers: ScoringProvider[] = Object.values(createProviders()).filter(
  (p) => (only === undefined || p.id === only) && p.isConfigured(),
);

console.log(`${photos.length} photo(s) · providers: ${providers.map((p) => p.label).join(', ') || 'none configured'}`);
if (providers.some((p) => p.id === 'perfectcorp')) {
  console.log(`Perfect Corp will use about ${photos.length * PERFECTCORP_UNITS_PER_PHOTO} units (charged only on success).`);
}
if (dryRun || providers.length === 0 || photos.length === 0) {
  if (providers.length === 0) console.log('Set API keys in server/.env first (see server/.env.example).');
  process.exit(0);
}

interface Row {
  photo: string;
  provider: string;
  ok: boolean;
  ms: number;
  scores?: Partial<Record<string, number>>;
  overall?: number;
  error?: string;
  raw?: unknown;
}

const rows: Row[] = [];
for (const path of photos) {
  const photo = {
    bytes: new Uint8Array(readFileSync(path)),
    contentType: TYPES[extname(path).toLowerCase()],
    fileName: basename(path),
  };
  for (const p of providers) {
    const started = Date.now();
    try {
      const result = await p.score(photo);
      const scores = Object.fromEntries(result.concerns.map((c) => [c.id, c.score]));
      rows.push({ photo: basename(path), provider: p.id, ok: true, ms: Date.now() - started, scores, overall: result.overall, raw: result.raw });
      console.log(`  ✓ ${basename(path)} · ${p.label} (${Date.now() - started} ms)`);
    } catch (error) {
      const message =
        error instanceof NoFaceError ? `no usable face: ${error.message}`
        : error instanceof ProviderError || error instanceof Error ? error.message
        : String(error);
      rows.push({ photo: basename(path), provider: p.id, ok: false, ms: Date.now() - started, error: message });
      console.log(`  ✗ ${basename(path)} · ${p.label}: ${message}`);
    }
  }
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
mkdirSync('reports', { recursive: true });
const jsonPath = join('reports', `compare-${stamp}.json`);
writeFileSync(jsonPath, JSON.stringify({ createdAt: new Date().toISOString(), rows }, null, 2));

// One row per photo × concern, one column per provider.
const ids = providers.map((p) => p.id);
const csv = [['photo', 'concern', ...ids].join(',')];
for (const photo of [...new Set(rows.map((r) => r.photo))]) {
  for (const concern of CONCERN_ORDER) {
    const cells = ids.map((id) => rows.find((r) => r.photo === photo && r.provider === id)?.scores?.[concern] ?? '');
    csv.push([JSON.stringify(photo), CONCERN_LABELS[concern], ...cells].join(','));
  }
}
const csvPath = join('reports', `compare-${stamp}.csv`);
writeFileSync(csvPath, csv.join('\n') + '\n');

console.log(`\nWrote ${jsonPath}\nWrote ${csvPath}`);
