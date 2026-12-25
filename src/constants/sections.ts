import type { SectionId, SectionView } from '@/types/scene';

/** The day, in page order. */
export const SECTIONS: SectionView[] = [
  {
    id: 'hero',
    scene: { hour: 7.4, panels: 0, open: 0, home: 0, neighbors: 0 },
    // Seen from the south-west: the morning sun is on the right, a little behind the house, and lights the bare south slope
    pose: { yaw: -0.62, pitch: 0.34, zoom: 1 },
  },
  {
    id: 'panels',
    nav: 'Як це працює',
    scene: { hour: 10, panels: 1, open: 0, home: 0, neighbors: 0 },
    // From above and from the west: the only side that shows both slopes, the chimney and its shadow
    pose: { yaw: -0.98, pitch: 0.86, zoom: 1 },
  },
  {
    id: 'packages',
    nav: 'Пакети',
    scene: { hour: 13, panels: 1, open: 0, home: 0, neighbors: 0 },
    pose: { yaw: -0.16, pitch: 0.44, zoom: 1.18 },
  },
  {
    id: 'outage',
    nav: 'Без світла',
    scene: { hour: 20.5, panels: 1, open: 1, home: 1, neighbors: 1 },
    pose: { yaw: 0.2, pitch: 0.34, zoom: 1.2 },
  },
  {
    id: 'estimate',
    nav: 'Розрахунок',
    scene: { hour: 23, panels: 1, open: 0, home: 1, neighbors: 0 },
    pose: { yaw: -0.45, pitch: 0.36, zoom: 1.05 },
  },
];

export const sectionView = (id: SectionId) => SECTIONS.find((section) => section.id === id)!;
