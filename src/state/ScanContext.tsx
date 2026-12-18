import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { skinProvider } from '../api';
import type { SkinAnalysisProvider } from '../api/provider';
import { MIN_ANALYZE_MS } from '../config/content';
import type { AnalysisResult } from '../types';

export type ScanStatus = 'idle' | 'analyzing' | 'ready' | 'error';

interface ScanState {
  consent: boolean;
  status: ScanStatus;
  result: AnalysisResult | null;
  error: string | null;
}

type Action =
  | { type: 'consent'; value: boolean }
  | { type: 'start' }
  | { type: 'success'; result: AnalysisResult }
  | { type: 'failure'; message: string }
  | { type: 'reset' };

function reducer(state: ScanState, action: Action): ScanState {
  switch (action.type) {
    case 'consent':
      return { ...state, consent: action.value };
    case 'start':
      return { ...state, status: 'analyzing', result: null, error: null };
    case 'success':
      return { ...state, status: 'ready', result: action.result, error: null };
    case 'failure':
      return { ...state, status: 'error', result: null, error: action.message };
    case 'reset':
      return { ...state, status: 'idle', result: null, error: null };
  }
}

interface ScanContextValue extends ScanState {
  setConsent: (value: boolean) => void;
  /** Sends the photo for analysis. The photo is never stored in app state. */
  analyze: (photo: Blob) => Promise<void>;
  /** Aborts an analysis that is still running (no-op otherwise). */
  cancel: () => void;
  /** Back to the camera: clears result and error, keeps consent. */
  reset: () => void;
}

const ScanContext = createContext<ScanContextValue | null>(null);

interface ScanProviderProps {
  children: ReactNode;
  /** Defaults to the mock, or the HTTP backend when VITE_API_BASE_URL is set. */
  provider?: SkinAnalysisProvider;
  /** Minimum time the analyzing screen is shown. Tests pass 0. */
  minAnalyzeMs?: number;
  /** For tests and storybook-style previews. */
  initialState?: Partial<ScanState>;
}

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });

export function ScanProvider({
  children,
  provider = skinProvider,
  minAnalyzeMs = MIN_ANALYZE_MS,
  initialState,
}: ScanProviderProps) {
  const [state, dispatch] = useReducer(reducer, {
    consent: false,
    status: 'idle',
    result: null,
    error: null,
    ...initialState,
  });

  const statusRef = useRef(state.status);
  useEffect(() => {
    statusRef.current = state.status;
  }, [state.status]);

  const abortRef = useRef<AbortController | null>(null);

  const setConsent = useCallback((value: boolean) => dispatch({ type: 'consent', value }), []);

  const analyze = useCallback(
    async (photo: Blob) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      dispatch({ type: 'start' });
      try {
        const [result] = await Promise.all([
          provider.analyze(photo, { signal: controller.signal, savePhoto: false }),
          wait(minAnalyzeMs, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        dispatch({ type: 'success', result });
      } catch (error) {
        if (controller.signal.aborted) return;
        dispatch({
          type: 'failure',
          message: error instanceof Error ? error.message : 'Something went wrong. Please try again.',
        });
      }
    },
    [provider, minAnalyzeMs],
  );

  const reset = useCallback(() => {
    abortRef.current?.abort();
    dispatch({ type: 'reset' });
  }, []);

  const cancel = useCallback(() => {
    if (statusRef.current === 'analyzing') reset();
  }, [reset]);

  const value = useMemo<ScanContextValue>(
    () => ({ ...state, setConsent, analyze, cancel, reset }),
    [state, setConsent, analyze, cancel, reset],
  );

  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>;
}

export function useScan(): ScanContextValue {
  const value = useContext(ScanContext);
  if (!value) throw new Error('useScan must be used inside <ScanProvider>.');
  return value;
}
