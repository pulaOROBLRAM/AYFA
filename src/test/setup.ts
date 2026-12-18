import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, expect, vi, type MockInstance } from 'vitest';

// jsdom doesn't implement scrolling. (Server tests run in plain Node, with no window.)
if (typeof window !== 'undefined') window.scrollTo = vi.fn();

// React reports real mistakes through console.error (an effect returning a value,
// missing keys, invalid DOM nesting, state updates outside act). Treat them as failures.
let errorSpy: MockInstance<typeof console.error>;
beforeEach(() => {
  errorSpy = vi.spyOn(console, 'error');
});
afterEach(() => {
  const calls = errorSpy.mock.calls.map((args: unknown[]) =>
    args.map(String).join(' ').slice(0, 300),
  );
  errorSpy.mockRestore();
  expect(calls).toEqual([]);
});
