import { SUNRISE, SUNSET } from '../core/daylight';
import { clamp01 } from '../core/math';
import { formatHour } from '../core/time';

/** Sky behind the little house: [hour, r, g, b]. Stronger than the page sky, so the clock reads on top of it. */
const SKY = [
  [0, 38, 52, 98],
  [5, 52, 62, 110],
  [6, 214, 116, 96],
  [7.4, 255, 160, 110],
  [9, 178, 212, 226],
  [13, 96, 180, 232],
  [16.5, 130, 190, 222],
  [18.3, 247, 184, 122],
  [19.4, 226, 110, 78],
  [20.2, 104, 66, 96],
  [21, 44, 60, 112],
  [24, 38, 52, 98],
];

export function clockSky(hour: number): string {
  let i = 1;
  while (i < SKY.length - 1 && SKY[i][0] < hour) i++;
  const a = SKY[i - 1],
    b = SKY[i],
    t = clamp01((hour - a[0]) / (b[0] - a[0]));
  return `rgb(${[1, 2, 3].map((k) => Math.round(a[k] + (b[k] - a[k]) * t)).join(' ')})`;
}

/** Only for the style guide: the site itself does not show it. The sun (or the moon) crosses the sky over a small roof, the time is its window. */
export function createClock() {
  const el = document.createElement('div');
  el.className = 'clock';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 120 84">
    <rect class="clock__sky" width="120" height="80"/>
    <g class="clock__stars"><rect x="18" y="12" width="2" height="2"/><rect x="41" y="22" width="1.6" height="1.6"/><rect x="77" y="8" width="1.6" height="1.6"/><rect x="104" y="20" width="2" height="2"/></g>
    <path class="clock__path" d="M10 58A50 41 0 0 1 110 58"/>
    <circle class="clock__sun" r="9"/>
    <path class="clock__moon" d="M-1.5-8.5A8.5 8.5 0 1 0 8.5 1.5A7 7 0 0 1-1.5-8.5Z"/>
    <path class="clock__house" d="M0 84V52L60 30L84 38.8V29H93V42.1L120 52V84Z"/>
    <text x="60" y="75"></text></svg>`;
  const part = <T extends SVGElement>(name: string) => el.querySelector<T>(name)!;
  const sky = part('.clock__sky'),
    sun = part('.clock__sun'),
    moon = part('.clock__moon'),
    text = part('text');
  let minute = -1,
    step = -1,
    night: boolean | undefined;

  /** Safe to call every frame: compares integers and touches the DOM only when the minute changes. */
  function setHour(hour: number) {
    const now = Math.round(hour * 60);
    if (now === minute) return;
    minute = now;
    const h = (now / 60) % 24,
      isDay = h >= SUNRISE && h < SUNSET;
    const p = isDay
      ? (h - SUNRISE) / (SUNSET - SUNRISE)
      : ((h - SUNSET + 24) % 24) / (24 - SUNSET + SUNRISE);
    const at = `translate(${(60 - 50 * Math.cos(p * Math.PI)).toFixed(2)} ${(58 - 41 * Math.sin(p * Math.PI)).toFixed(2)})`;
    (isDay ? sun : moon).setAttribute('transform', at);
    if (night === undefined || night === isDay) {
      night = !isDay;
      el.toggleAttribute('data-night', night);
      sun.style.display = night ? 'none' : '';
      moon.style.display = night ? '' : 'none';
    }
    const five = Math.round(now / 5);
    if (five === step) return;
    step = five;
    text.textContent = formatHour(five / 12);
    sky.setAttribute('fill', clockSky(h));
  }
  return { el, setHour };
}
