import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

interface Look {
  variant?: 'primary' | 'outline';
  size?: 'md' | 'sm';
}

const classes = ({ variant = 'primary', size = 'md' }: Look, extra?: string) =>
  ['btn', `btn--${variant}`, size === 'sm' && 'btn--sm', extra].filter(Boolean).join(' ');

export function Button({
  variant,
  size,
  className,
  type = 'button',
  ...rest
}: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={classes({ variant, size }, className)} {...rest} />;
}

/** A router <Link> that looks like a button (navigation = link, not button). */
export function LinkButton({ variant, size, className, ...rest }: Look & LinkProps) {
  return <Link className={classes({ variant, size }, className)} {...rest} />;
}
