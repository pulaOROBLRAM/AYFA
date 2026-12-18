import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';
import { MockSkinProvider } from '../api/mockProvider';
import { makeSampleResult } from '../data/sampleResult';
import { ScanProvider } from '../state/ScanContext';

interface Options {
  /** Start with consent given. */
  consent?: boolean;
  /** Start on a finished report (as if the analysis had just completed). */
  withResult?: boolean;
}

/** Renders the whole app at `route` with a fast, deterministic provider. */
export function renderApp(route: string, { consent = false, withResult = false }: Options = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ScanProvider
        provider={new MockSkinProvider(0)}
        minAnalyzeMs={0}
        initialState={{
          consent,
          ...(withResult ? { status: 'ready' as const, result: makeSampleResult() } : {}),
        }}
      >
        <App />
      </ScanProvider>
    </MemoryRouter>,
  );
}
