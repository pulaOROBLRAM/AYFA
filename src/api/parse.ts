import { CONCERN_ORDER } from '../data/concerns';
import type {
  AnalysisResult,
  ClinicService,
  ConcernId,
  ConcernScore,
  RoutineStep,
} from '../types';

const CONCERN_IDS = new Set<string>(CONCERN_ORDER);

type Dict = Record<string, unknown>;

const isDict = (v: unknown): v is Dict => typeof v === 'object' && v !== null && !Array.isArray(v);
const isConcernId = (v: unknown): v is ConcernId => typeof v === 'string' && CONCERN_IDS.has(v);
const bad = (what: string): never => {
  throw new Error(`The analysis service sent an unexpected response (${what}).`);
};

function str(o: Dict, key: string, what: string): string {
  const v = o[key];
  return typeof v === 'string' ? v : bad(`${what}.${key}`);
}

function parseConcern(v: unknown): ConcernScore {
  if (!isDict(v) || !isConcernId(v.id)) return bad('concerns');
  const score = v.score;
  if (typeof score !== 'number' || score < 0 || score > 100) return bad('concerns.score');
  return { id: v.id, score };
}

function parseStep(v: unknown): RoutineStep {
  if (!isDict(v)) return bad('routine');
  const period = v.period;
  if (period !== 'am' && period !== 'pm') return bad('routine.period');
  return {
    id: str(v, 'id', 'routine'),
    period,
    type: str(v, 'type', 'routine'),
    why: str(v, 'why', 'routine'),
    productName: str(v, 'productName', 'routine'),
    price: str(v, 'price', 'routine'),
  };
}

function parseService(v: unknown): ClinicService {
  if (!isDict(v)) return bad('services');
  return {
    id: str(v, 'id', 'services'),
    name: str(v, 'name', 'services'),
    why: str(v, 'why', 'services'),
    plan: str(v, 'plan', 'services'),
    price: str(v, 'price', 'services'),
    recommended: v.recommended === true,
  };
}

const list = <T,>(v: unknown, parse: (item: unknown) => T, what: string): T[] =>
  Array.isArray(v) ? v.map(parse) : bad(what);

/**
 * Validates untrusted JSON from the backend and fills in what can be derived.
 * Throws a readable Error on anything malformed, so the UI shows its error
 * state instead of crashing on `undefined`.
 */
export function parseAnalysisResult(data: unknown): AnalysisResult {
  if (!isDict(data)) return bad('body');

  const concerns = list(data.concerns, parseConcern, 'concerns');
  if (concerns.length === 0) bad('concerns');

  const lowestFirst = [...concerns].sort((a, b) => a.score - b.score).map((c) => c.id);
  const focusAreas = Array.isArray(data.focusAreas)
    ? data.focusAreas.filter(isConcernId)
    : lowestFirst.slice(0, 2);

  const overall =
    typeof data.overall === 'number'
      ? Math.round(data.overall)
      : Math.round(concerns.reduce((sum, c) => sum + c.score, 0) / concerns.length);

  const explanations: AnalysisResult['explanations'] = {};
  if (isDict(data.explanations)) {
    for (const [key, value] of Object.entries(data.explanations)) {
      if (isConcernId(key) && typeof value === 'string') explanations[key] = value;
    }
  }

  return {
    id: typeof data.id === 'string' ? data.id : crypto.randomUUID(),
    isSample: data.isSample === true,
    ...(typeof data.provider === 'string' ? { provider: data.provider } : {}),
    overall,
    concerns,
    focusAreas,
    explanations,
    routine: list(data.routine ?? [], parseStep, 'routine'),
    services: list(data.services ?? [], parseService, 'services'),
  };
}
