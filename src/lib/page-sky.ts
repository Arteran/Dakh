import { Color } from 'three';
import { clamp01 } from './math';

/** The colours of the site's sections by the hour: [hour, top, bottom]. */
const SKY: [number, string, string][] = [
  [6, '--sky-dawn-top', '--sky-dawn'],
  [8, '--sky-dawn-top', '--sky-dawn'],
  [10, '--sky-morning', '--sky-morning'],
  [13, '--sky-morning', '--sky-noon'],
  [16.5, '--sky-noon', '--sky-dawn'],
  [18.2, '--sky-dusk', '--sky-sunset'],
  [19.4, '--sky-evening', '--sky-dusk'],
  [20.5, '--sky-evening', '--sky-evening'],
  [23, '--sky-night', '--sky-evening'],
  [24, '--sky-night', '--sky-evening'],
];
const DUSK = 17.4;

const token = (name: string) =>
  new Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
const mix = (from: string, to: string, t: number) =>
  `#${token(from).lerp(token(to), t).getHexString()}`;

/** Paints the page of the model like the site at the same hour. */
export function paintPageSky(hour: number) {
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1][0] <= hour) i++;
  const [start, topFrom, lowFrom] = SKY[i];
  const [end, topTo, lowTo] = SKY[i + 1];
  const t = clamp01((hour - start) / (end - start));
  const { style } = document.body;
  style.setProperty('--top', mix(topFrom, topTo, t));
  style.setProperty('--low', mix(lowFrom, lowTo, t));
  style.setProperty('--text', hour > DUSK ? 'var(--ink-night)' : 'var(--ink)');
}
