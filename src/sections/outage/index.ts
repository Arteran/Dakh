import './outage.css';
import type { Section } from '../../core/types';

export const outage: Section = {
  id: 'outage', nav: 'Без світла',
  scene: { hour: 20.5, panels: 1, open: 1, home: 1, neighbors: 1 },
  pose: { yaw: 0.3, pitch: 0.4, zoom: 1.05 },
  html: `
    <div class="wrap split">
      <div><h2>Що буде, коли вимкнуть світло?</h2><p>Удень панелі зарядили батарею. Увечері від неї працюють лампи, холодильник і роутер.</p></div>
      <div data-slot></div>
    </div>`,
};
