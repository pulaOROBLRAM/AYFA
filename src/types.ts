/** The 8 concerns the report scores. */
export type ConcernId =
  | 'hydration'
  | 'redness'
  | 'darkSpots'
  | 'pores'
  | 'fineLines'
  | 'texture'
  | 'oiliness'
  | 'blemishes';

export interface ConcernScore {
  id: ConcernId;
  /** 0–100. Higher is healthier. */
  score: number;
}

export type RoutinePeriod = 'am' | 'pm';

export interface RoutineStep {
  id: string;
  period: RoutinePeriod;
  /** e.g. "Cleanser", "Serum", "SPF 50". Shown upper-case by CSS. */
  type: string;
  /** One-line reason this step was picked. */
  why: string;
  productName: string;
  /** Display string, already formatted (e.g. "$24"). */
  price: string;
}

export interface ClinicService {
  id: string;
  name: string;
  why: string;
  /** e.g. "3 sessions · every 4 weeks" */
  plan: string;
  price: string;
  /** Pre-selected when the treatment plan opens. */
  recommended: boolean;
}

/**
 * Everything the app needs after one analysis. Your backend returns this shape:
 * provider scores → your recommendation engine → plain-language explanations.
 */
export interface AnalysisResult {
  id: string;
  /** True for mock/sample data. Shows the SAMPLE badge on the report. */
  isSample: boolean;
  /** Which skin-scoring vendor produced the scores (e.g. "Perfect Corp"). Shown while testing. */
  provider?: string;
  /** 0–100. */
  overall: number;
  concerns: ConcernScore[];
  /** The concerns to work on first, lowest score first. */
  focusAreas: ConcernId[];
  /** Plain-language explanation per concern. */
  explanations: Partial<Record<ConcernId, string>>;
  routine: RoutineStep[];
  services: ClinicService[];
}
