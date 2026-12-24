import './packages.css';
import type { Section } from '../../core/types';

export const packages: Section = {
  id: 'packages', nav: 'Пакети',
  scene: { hour: 13, panels: 1, open: 0, home: 0, neighbors: 0 },
  pose: { yaw: -0.35, pitch: 0.46, zoom: 1 },
  html: `
    <div class="wrap split">
      <div data-slot></div>
      <div><h2>Скільки сонця вам потрібно?</h2><p>Базовий, Оптимальний, Автономний.</p></div>
    </div>`,
};
