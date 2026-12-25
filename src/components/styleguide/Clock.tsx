import { clockSky } from '@/lib/sky';
import { formatHour } from '@/lib/time';
import { SUNRISE, SUNSET } from '@/scene/daylight';

const DAY = SUNSET - SUNRISE;

/** Where the sun or the moon stands on its arc. */
function placeOnArc(hour: number, isDay: boolean) {
  const passed = isDay ? (hour - SUNRISE) / DAY : ((hour - SUNSET + 24) % 24) / (24 - DAY);
  const x = 60 - 50 * Math.cos(passed * Math.PI);
  const y = 58 - 41 * Math.sin(passed * Math.PI);
  return `translate(${x.toFixed(2)} ${y.toFixed(2)})`;
}

/** Only for the style guide: the site itself does not show it. The sun or the moon crosses the sky over a small roof, the time is its window. */
export function Clock({ hour }: { hour: number }) {
  const h = hour % 24;
  const isDay = h >= SUNRISE && h < SUNSET;
  const place = placeOnArc(h, isDay);

  return (
    <div className="clock" aria-hidden="true" data-night={isDay ? undefined : ''}>
      <svg viewBox="0 0 120 84">
        <rect className="clock__sky" width="120" height="80" fill={clockSky(h)} />
        <g className="clock__stars">
          <rect x="18" y="12" width="2" height="2" />
          <rect x="41" y="22" width="1.6" height="1.6" />
          <rect x="77" y="8" width="1.6" height="1.6" />
          <rect x="104" y="20" width="2" height="2" />
        </g>
        <path className="clock__path" d="M10 58A50 41 0 0 1 110 58" />
        {isDay ? (
          <circle className="clock__sun" r="9" transform={place} />
        ) : (
          <path
            className="clock__moon"
            d="M-1.5-8.5A8.5 8.5 0 1 0 8.5 1.5A7 7 0 0 1-1.5-8.5Z"
            transform={place}
          />
        )}
        <path className="clock__house" d="M0 84V52L60 30L84 38.8V29H93V42.1L120 52V84Z" />
        <text x="60" y="75">
          {formatHour(hour)}
        </text>
      </svg>
    </div>
  );
}
