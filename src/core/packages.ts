import type { PanelCount } from './types';

/** The three packages, from the smallest. The shop, the form and the model viewer share this list. */
export const PACKAGES: { count: PanelCount; name: string }[] = [
  { count: 6, name: 'Базовий' },
  { count: 12, name: 'Оптимальний' },
  { count: 18, name: 'Автономний' },
];
