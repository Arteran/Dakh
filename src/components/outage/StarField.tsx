import clsx from 'clsx';
import { random } from '@/scene/model/geo';

const pick = random(20);

/** Stars marked "wide" or "tall" would shine through the text of the wide or the phone layout and are left out there. */
const STARS = Array.from({ length: 110 }, (_, id) => {
  const x = pick(0, 100);
  const y = pick(0, 100);
  const size = pick(1.2, 2.6).toFixed(1);
  const opacity = pick(0.35, 1).toFixed(2);
  const className = clsx({ wide: x < 40 && y < 82, tall: y < 42 || y > 74 });
  return { id, x: `${x.toFixed(1)}%`, y: `${y.toFixed(1)}%`, size, opacity, className };
});

/** The stars that come out when the district is dark. */
export function StarField() {
  return (
    <svg className="outage__stars" aria-hidden="true" fill="currentColor">
      {STARS.map(({ id, x, y, size, opacity, className }) => (
        <rect
          key={id}
          className={className}
          x={x}
          y={y}
          width={size}
          height={size}
          opacity={opacity}
        />
      ))}
    </svg>
  );
}
