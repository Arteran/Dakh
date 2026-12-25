import { clamp01 } from './math';

/** Sky behind the little house of the clock: [hour, r, g, b]. Stronger than the page sky, so the clock reads on top of it. */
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
  const from = SKY[i - 1];
  const to = SKY[i];
  const t = clamp01((hour - from[0]) / (to[0] - from[0]));
  const channels = [1, 2, 3].map((k) => Math.round(from[k] + (to[k] - from[k]) * t));
  return `rgb(${channels.join(' ')})`;
}
