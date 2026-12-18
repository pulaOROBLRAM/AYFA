import { makeSampleResult } from '../data/sampleResult';
import type { AnalysisResult } from '../types';
import { parseAnalysisResult } from './parse';

describe('parseAnalysisResult', () => {
  it('accepts the sample result unchanged', () => {
    const sample = makeSampleResult();
    expect(parseAnalysisResult(JSON.parse(JSON.stringify(sample)))).toEqual(sample);
  });

  it('derives overall and focus areas when the backend leaves them out', () => {
    const partial: Partial<AnalysisResult> = makeSampleResult();
    delete partial.overall;
    delete partial.focusAreas;
    const parsed = parseAnalysisResult(partial);
    expect(parsed.overall).toBe(66);
    expect(parsed.focusAreas).toEqual(['darkSpots', 'hydration']);
  });

  it('rejects malformed responses with a readable error', () => {
    expect(() => parseAnalysisResult(null)).toThrow(/unexpected response/i);
    expect(() => parseAnalysisResult({ concerns: [] })).toThrow(/unexpected response/i);
    expect(() =>
      parseAnalysisResult({ concerns: [{ id: 'hydration', score: 140 }] }),
    ).toThrow(/unexpected response/i);
    expect(() =>
      parseAnalysisResult({ concerns: [{ id: 'not-a-concern', score: 50 }] }),
    ).toThrow(/unexpected response/i);
  });
});
