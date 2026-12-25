import { PACKAGES } from '../../core/packages';
import type { PanelCount } from '../../core/types';

/** What the sun can feed, in the order the line reaches it. Every package reaches further than the one before. */
export const LOADS = [
  { label: 'Світло', icon: '<path d="M12 2v5M4 16a8 8 0 0 1 16 0zM9.5 19.5h5"/>' },
  { label: 'Холодильник', icon: '<path d="M6 2.5h12v18H6zM6 9.5h12M9.2 5v2M9.2 12.5v3"/>' },
  {
    label: 'Плита',
    icon: '<path d="M4 3h16v18H4zM4 7.5h16M7 5.3h3"/><circle cx="12" cy="14.2" r="3.6"/>',
  },
  { label: 'Батарея', icon: '<path d="M6 5h12v16H6zM10 2.5h4M13 8.5 10 13.2h4L11 18"/>' },
];

/** Meaning only. Real figures appear after the calculation, so nothing here is a number except the panels. */
const MEANING: Record<PanelCount, { text: string; loads: number; story: string }> = {
  6: {
    text: 'Менший рахунок за світло',
    loads: 2,
    story: 'Удень сонце живить світло, роутер і холодильник. Решта працює від мережі.',
  },
  12: {
    text: 'Дім живе від сонця вдень',
    loads: 3,
    story:
      'Удень сонце живить і велику техніку: плиту, пральну машину. Увечері дім переходить на мережу.',
  },
  18: {
    text: 'Запас на вечір і відключення',
    loads: 4,
    story: 'Удень сонце живить дім і заряджає батарею. Увечері та під час відключень працює вона.',
  },
};
export const OFFERS = PACKAGES.map((p) => ({ ...p, ...MEANING[p.count] }));

export const icon = (i: number) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true">${LOADS[i].icon}</svg>`;
