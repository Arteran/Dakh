import './estimate.css';
import type { Section } from '../../core/types';

export const estimate: Section = {
  id: 'estimate', nav: 'Розрахунок',
  scene: { hour: 23, panels: 1, open: 0, home: 1, neighbors: 0 },
  pose: { yaw: -0.45, pitch: 0.42, zoom: 1 },
  html: `
    <div class="wrap split">
      <div data-slot></div>
      <div><h2>Порахуємо ваш дах</h2><p>Залиште адресу й телефон.</p></div>
    </div>`,
};
