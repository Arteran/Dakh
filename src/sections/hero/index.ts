import './hero.css';
import type { Section } from '../../core/types';

export const hero: Section = {
  id: 'hero',
  scene: { hour: 7.4, panels: 0, open: 0, home: 0, neighbors: 0 },
  pose: { yaw: 0.5, pitch: 0.42, zoom: 1 },
  html: `
    <div class="wrap">
      <h1>Один день на вашому даху</h1>
      <p>Прогорніть від світанку до ночі й подивіться, як сонце заряджає будинок.</p>
      <div data-slot></div>
    </div>`,
};
