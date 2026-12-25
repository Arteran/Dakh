import clsx from 'clsx';
import type { ComponentProps } from 'react';

interface ChoiceProps extends ComponentProps<'button'> {
  isPicked: boolean;
}

/** A large row that is filled with the sun when it is picked. */
export function Choice({ isPicked, className, ...props }: ChoiceProps) {
  return (
    <button
      type="button"
      className={clsx('choice', className)}
      aria-pressed={isPicked}
      {...props}
    />
  );
}
