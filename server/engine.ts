import { CONCERN_ORDER, isFocus } from '../src/data/concerns';
import type { AnalysisResult, ClinicService, ConcernId, RoutineStep } from '../src/types';
import type { ProviderScores } from './providers/types';

/**
 * OUR recommendation engine: vendor scores in, the app's AnalysisResult out.
 * It never depends on which vendor produced the scores, so swapping Perfect Corp
 * for another vendor (or our own model in Phase 2) changes nothing here.
 *
 * Product names and prices are placeholders until the AmeriYoung catalog and
 * clinic menus are wired in. Explanations are templates; Gemini replaces them later.
 */

const PRODUCT = '[Product name]';
const PRICE = '[Price]';

const EXPLAIN: Record<ConcernId, { focus: string; ok: string }> = {
  hydration: {
    focus: 'Skin looks a little dry. A hydrating serum and a moisturizer can help.',
    ok: 'Hydration looks good.',
  },
  redness: {
    focus: 'Some redness showing. Gentle, fragrance-free products are a good fit.',
    ok: 'Very little redness.',
  },
  darkSpots: {
    focus: 'Some uneven tone and spots. Daily SPF plus a brightening serum are the main steps.',
    ok: 'Skin tone looks fairly even.',
  },
  pores: {
    focus: 'Pores are more visible. A weekly exfoliant keeps them clear.',
    ok: 'Pores look fairly refined.',
  },
  fineLines: {
    focus: 'Some fine lines showing. A retinol-style night product can help over time.',
    ok: 'Few fine lines.',
  },
  texture: {
    focus: 'Texture is a little uneven. Gentle exfoliation helps smooth it.',
    ok: 'Skin texture looks mostly smooth.',
  },
  oiliness: {
    focus: 'Some extra shine. A lightweight, oil-balancing moisturizer helps.',
    ok: 'Oil levels look balanced.',
  },
  blemishes: {
    focus: 'A few blemishes. A gentle salicylic acid treatment can help keep skin clear.',
    ok: 'Very few blemishes found.',
  },
};

/** What the AM serum and PM treatment target, per concern. */
const TARGETED: Record<ConcernId, { amSerum: string; pmTreatment: string }> = {
  hydration: { amSerum: 'Hydrating, boosts moisture', pmTreatment: 'Overnight hydration mask' },
  redness: { amSerum: 'Soothing, calms redness', pmTreatment: 'Barrier-repair treatment' },
  darkSpots: { amSerum: 'Brightening, targets dark spots', pmTreatment: 'Exfoliating, fades spots' },
  pores: { amSerum: 'Niacinamide, refines pores', pmTreatment: 'BHA, clears pores' },
  fineLines: { amSerum: 'Antioxidant, protects skin', pmTreatment: 'Retinol-style, for fine lines' },
  texture: { amSerum: 'Smoothing serum', pmTreatment: 'Gentle exfoliant for texture' },
  oiliness: { amSerum: 'Oil-balancing serum', pmTreatment: 'Clarifying treatment' },
  blemishes: { amSerum: 'Clarifying serum', pmTreatment: 'Salicylic acid, for blemishes' },
};

const SERVICES: Record<ConcernId, Omit<ClinicService, 'id' | 'price' | 'recommended'>> = {
  darkSpots: { name: 'Chemical peel', why: 'Evens tone and fades dark spots', plan: '3 sessions · every 4 weeks' },
  hydration: { name: 'Hydrating facial', why: 'Deep hydration for dry skin', plan: '1 session · monthly' },
  fineLines: { name: 'Microneedling', why: 'Softens fine lines, smooths texture', plan: '3 sessions · every 4–6 weeks' },
  redness: { name: 'LED light therapy', why: 'Calms redness', plan: '6 sessions · weekly' },
  pores: { name: 'Deep-cleansing facial', why: 'Clears and refines pores', plan: '1 session · monthly' },
  texture: { name: 'Microdermabrasion', why: 'Smooths uneven texture', plan: '4 sessions · every 2 weeks' },
  oiliness: { name: 'Clarifying facial', why: 'Balances oil and shine', plan: '1 session · monthly' },
  blemishes: { name: 'Acne facial', why: 'Clears and calms blemishes', plan: '3 sessions · every 2 weeks' },
};

export function buildAnalysisResult(
  scores: ProviderScores,
  provider: string,
  id: string = crypto.randomUUID(),
): AnalysisResult {
  const concerns = CONCERN_ORDER.map((c) => scores.concerns.find((s) => s.id === c)).filter(
    (c): c is NonNullable<typeof c> => c !== undefined,
  );
  const lowestFirst = [...concerns].sort((a, b) => a.score - b.score);
  const focusAreas = lowestFirst.slice(0, 2).map((c) => c.id);
  const overall =
    scores.overall ?? Math.round(concerns.reduce((sum, c) => sum + c.score, 0) / concerns.length);

  const explanations: AnalysisResult['explanations'] = {};
  for (const c of concerns) explanations[c.id] = EXPLAIN[c.id][isFocus(c.score) ? 'focus' : 'ok'];

  const [first, second] = focusAreas;
  const step = (id: string, period: 'am' | 'pm', type: string, why: string): RoutineStep => ({
    id,
    period,
    type,
    why,
    productName: PRODUCT,
    price: PRICE,
  });
  const routine: RoutineStep[] = [
    step('am-cleanser', 'am', 'Cleanser', 'Gentle daily cleanse'),
    step('am-serum', 'am', 'Serum', first ? TARGETED[first].amSerum : 'Antioxidant, protects skin'),
    step('am-moisturizer', 'am', 'Moisturizer', 'Keeps skin hydrated'),
    step('am-spf', 'am', 'SPF 50', 'Protects against sun damage and spots'),
    step('pm-cleanser', 'pm', 'Cleanser', 'Removes SPF and makeup'),
    step('pm-treatment', 'pm', 'Treatment', TARGETED[second ?? first ?? 'fineLines'].pmTreatment),
    step('pm-serum', 'pm', 'Serum', 'Hydrating, overnight repair'),
    step('pm-night-cream', 'pm', 'Night cream', 'Locks in moisture'),
  ];

  // Focus areas first (pre-selected), then the next-lowest scores, four in total.
  const services: ClinicService[] = lowestFirst.slice(0, 4).map((c) => ({
    id: c.id,
    ...SERVICES[c.id],
    price: PRICE,
    recommended: focusAreas.includes(c.id),
  }));

  return {
    id,
    isSample: false,
    provider,
    overall,
    concerns,
    focusAreas,
    explanations,
    routine,
    services,
  };
}
