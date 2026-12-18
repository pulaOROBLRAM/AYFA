import type { CSSProperties } from 'react';

/**
 * Animation delay as a CSS custom property. Elements with the `.rise` or `.pop`
 * class read it as `animation-delay`, so stagger timing stays in React and the
 * animation itself stays in CSS.
 */
export const delay = (seconds: number): CSSProperties =>
  ({ '--delay': `${seconds}s` }) as CSSProperties;
