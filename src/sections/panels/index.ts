import './panels.css';
import type { Section } from '../../core/types';

export const panels: Section = {
  id: 'panels', nav: 'Як це працює',
  scene: { hour: 10, panels: 1, open: 0, home: 0, neighbors: 0 },
  pose: { yaw: 0.2, pitch: 0.46, zoom: 1 },
  html: `
    <div class="wrap split">
      <div><h2>Панелі лягають туди, де немає тіні</h2>
      <p>Дерева, димар і сусідні будинки затіняють дах. Ми рахуємо ці тіні для вашої адреси й ставимо панелі лише на світлі місця.</p></div>
      <div data-slot></div>
    </div>`,
};
