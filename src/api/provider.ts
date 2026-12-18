import type { AnalysisResult } from '../types';

export interface AnalyzeOptions {
  signal?: AbortSignal;
  /**
   * Ask the backend to keep the photo after analysis. Always false today:
   * the design promises the photo is deleted unless the person opts in, and
   * there is no opt-in control yet.
   */
  savePhoto?: boolean;
}

/**
 * The one seam between the UI and "whatever analyzes the photo".
 *
 * Phase 1: HttpSkinProvider → your backend → Perfect Corp (+ your engine + Gemini).
 * Phase 2: swap the backend's analysis for your own model. This interface and
 * every screen stay the same.
 */
export interface SkinAnalysisProvider {
  analyze(photo: Blob, options?: AnalyzeOptions): Promise<AnalysisResult>;
}
