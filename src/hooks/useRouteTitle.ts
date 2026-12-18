import { useEffect } from 'react';
import { APP_NAME } from '../config/content';

/**
 * Single-page-app accessibility basics, once per screen:
 *  - a unique document title (WCAG 2.4.2), announced by screen readers
 *  - focus moves to the screen's <h1>, so keyboard and screen-reader users
 *    start at the top of the new screen instead of on a control that vanished
 */
export function useRouteTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
    const heading = document.querySelector<HTMLElement>('main h1');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  }, [title]);
}
