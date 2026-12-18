import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useRouteTitle } from '../hooks/useRouteTitle';
import { ArrowLeftIcon } from './Icons';

interface ScreenProps {
  /** Used for the document title and announced on navigation. */
  title: string;
  className?: string;
  children: ReactNode;
}

/** One screen = one <main> landmark. */
export function Screen({ title, className = '', children }: ScreenProps) {
  useRouteTitle(title);
  return <main className={`screen ${className}`.trim()}>{children}</main>;
}

export function BackLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="icon-btn" aria-label={label}>
      <ArrowLeftIcon />
    </Link>
  );
}

interface TopBarProps {
  title: string;
  backTo: string;
  backLabel: string;
  /** Right-hand slot (a badge). Omit to keep the title centered. */
  trailing?: ReactNode;
}

export function TopBar({ title, backTo, backLabel, trailing }: TopBarProps) {
  return (
    <header className="topbar">
      <BackLink to={backTo} label={backLabel} />
      <h1 className="topbar__title">{title}</h1>
      {trailing ?? <span className="topbar__spacer" />}
    </header>
  );
}
