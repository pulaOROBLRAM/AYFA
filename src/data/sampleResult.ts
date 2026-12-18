import type { AnalysisResult } from '../types';
import { PLACEHOLDER_PRICE, PLACEHOLDER_PRODUCT } from '../config/content';

/**
 * Sample data from the design. Used by the mock provider and by tests.
 * In production this shape comes from your backend.
 */
export function makeSampleResult(): AnalysisResult {
  const product = { productName: PLACEHOLDER_PRODUCT, price: PLACEHOLDER_PRICE };
  return {
    id: 'sample',
    isSample: true,
    overall: 66,
    concerns: [
      { id: 'hydration', score: 58 },
      { id: 'redness', score: 64 },
      { id: 'darkSpots', score: 47 },
      { id: 'pores', score: 71 },
      { id: 'fineLines', score: 66 },
      { id: 'texture', score: 74 },
      { id: 'oiliness', score: 69 },
      { id: 'blemishes', score: 82 },
    ],
    focusAreas: ['darkSpots', 'hydration'],
    explanations: {
      hydration:
        'Skin looks a little dry, especially on the cheeks. A hydrating serum and moisturizer can help.',
      redness: 'Mild redness around the nose. Gentle, fragrance-free products are a good fit.',
      darkSpots:
        'Some uneven tone and spots on the cheeks. Daily SPF plus a brightening serum are the main steps.',
      pores: 'Pores look fairly refined. A weekly exfoliant keeps them clear.',
      fineLines:
        'A few fine lines around the eyes. A retinol-style night product can help over time.',
      texture: 'Skin texture looks mostly smooth.',
      oiliness: 'Balanced, with some shine on the T-zone.',
      blemishes: 'Very few blemishes found.',
    },
    routine: [
      { id: 'am-cleanser', period: 'am', type: 'Cleanser', why: 'Gentle, won’t add to redness', ...product },
      { id: 'am-serum', period: 'am', type: 'Serum', why: 'Brightening, targets dark spots', ...product },
      { id: 'am-moisturizer', period: 'am', type: 'Moisturizer', why: 'Boosts hydration', ...product },
      { id: 'am-spf', period: 'am', type: 'SPF 50', why: 'Stops spots from getting darker', ...product },
      { id: 'pm-cleanser', period: 'pm', type: 'Cleanser', why: 'Removes SPF and makeup', ...product },
      { id: 'pm-treatment', period: 'pm', type: 'Treatment', why: 'Retinol-style, for fine lines', ...product },
      { id: 'pm-serum', period: 'pm', type: 'Serum', why: 'Hydrating, overnight repair', ...product },
      { id: 'pm-night-cream', period: 'pm', type: 'Night cream', why: 'Locks in moisture', ...product },
    ],
    services: [
      {
        id: 'peel',
        name: 'Chemical peel',
        why: 'Evens tone and fades dark spots',
        plan: '3 sessions · every 4 weeks',
        price: PLACEHOLDER_PRICE,
        recommended: true,
      },
      {
        id: 'facial',
        name: 'Hydrating facial',
        why: 'Deep hydration for dry cheeks',
        plan: '1 session · monthly',
        price: PLACEHOLDER_PRICE,
        recommended: true,
      },
      {
        id: 'microneedling',
        name: 'Microneedling',
        why: 'Softens fine lines, smooths texture',
        plan: '3 sessions · every 4–6 weeks',
        price: PLACEHOLDER_PRICE,
        recommended: false,
      },
      {
        id: 'led',
        name: 'LED light therapy',
        why: 'Calms mild redness',
        plan: '6 sessions · weekly',
        price: PLACEHOLDER_PRICE,
        recommended: false,
      },
    ],
  };
}
