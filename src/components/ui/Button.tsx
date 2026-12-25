import clsx from 'clsx';
import type { ComponentProps } from 'react';

interface ButtonStyle {
  /** One main button on a page, the rest are quiet: outlined. */
  variant?: 'main' | 'quiet';
}

const buttonClass = (variant: ButtonStyle['variant'], className?: string) =>
  clsx('btn', { 'btn--quiet': variant === 'quiet' }, className);

export function Button({ variant, className, ...props }: ComponentProps<'button'> & ButtonStyle) {
  return <button type="button" className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({ variant, className, ...props }: ComponentProps<'a'> & ButtonStyle) {
  return <a className={buttonClass(variant, className)} {...props} />;
}
