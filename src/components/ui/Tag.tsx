import clsx from 'clsx';
import type { ComponentProps } from 'react';

interface TagProps extends ComponentProps<'span'> {
  /** The thing it names is working. */
  isOn?: boolean;
  /** A line leads from the label to the thing it names. */
  hasLead?: boolean;
}

/** A label pinned to the 3D house. */
export function Tag({ isOn, hasLead, className, ...props }: TagProps) {
  return (
    <span
      className={clsx('tag', { 'tag--lead': hasLead, 'tag--on': isOn }, className)}
      {...props}
    />
  );
}
