import type { ReactNode } from 'react';
import type { LoadId } from '@/constants/loads';

const SHAPES: Record<LoadId, ReactNode> = {
  light: <path d="M12 2v5M4 16a8 8 0 0 1 16 0zM9.5 19.5h5" />,
  fridge: <path d="M6 2.5h12v18H6zM6 9.5h12M9.2 5v2M9.2 12.5v3" />,
  stove: (
    <>
      <path d="M4 3h16v18H4zM4 7.5h16M7 5.3h3" />
      <circle cx="12" cy="14.2" r="3.6" />
    </>
  ),
  battery: <path d="M6 5h12v16H6zM10 2.5h4M13 8.5 10 13.2h4L11 18" />,
};

export function LoadIcon({ id }: { id: LoadId }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {SHAPES[id]}
    </svg>
  );
}
