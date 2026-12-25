import type { PanelCount } from '@/types/choices';

export interface SolarPackage {
  count: PanelCount;
  name: string;
  text: string;
  /** How many of LOADS the sun feeds. */
  loads: number;
  story: string;
}

/** From the smallest. Real figures appear after the calculation, so nothing here is a number except the panels. */
export const PACKAGES: SolarPackage[] = [
  {
    count: 6,
    name: 'Базовий',
    text: 'Менший рахунок за світло',
    loads: 2,
    story: 'Удень сонце живить світло, роутер і холодильник. Решта працює від мережі.',
  },
  {
    count: 12,
    name: 'Оптимальний',
    text: 'Дім живе від сонця вдень',
    loads: 3,
    story:
      'Удень сонце живить і велику техніку: плиту, пральну машину. Увечері дім переходить на мережу.',
  },
  {
    count: 18,
    name: 'Автономний',
    text: 'Запас на вечір і відключення',
    loads: 4,
    story: 'Удень сонце живить дім і заряджає батарею. Увечері та під час відключень працює вона.',
  },
];

export const packageOf = (count: PanelCount) => PACKAGES.find((item) => item.count === count)!;
export const describePackage = (count: PanelCount) => `${packageOf(count).name}, ${count} панелей`;
