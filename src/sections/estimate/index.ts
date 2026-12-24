import './estimate.css';
import type { Section } from '../../core/types';
import { formHtml, mountForm } from './form';
import { createStars } from './stars';

/** Island size the stage fits into the slot, and how far above the ridge the figure starts, in scene units. */
const FIT = { width: 6.4, height: 4.7 }, ABOVE_RIDGE = 0.7, RIDGE = 1.25;
const still = matchMedia('(prefers-reduced-motion: reduce)');

let stars: ReturnType<typeof createStars>;
let scale = 100;

export const estimate: Section = {
  id: 'estimate', nav: 'Розрахунок',
  scene: { hour: 23, panels: 1, open: 0, home: 1, neighbors: 0 },
  pose: { yaw: -0.45, pitch: 0.36, zoom: 1.05 },
  html: `<div class="wrap estimate"><div data-slot></div><div class="estimate__side">${formHtml}</div></div>`,

  mount({ el, store, extras }) {
    stars = createStars(extras);
    const slot = el.querySelector<HTMLElement>('[data-slot]')!, side = el.querySelector<HTMLElement>('.estimate__side')!;

    // Layout is read only when a size changes, never in frame()
    const measure = () => {
      const s = el.getBoundingClientRect(), a = slot.getBoundingClientRect(), b = side.getBoundingClientRect();
      scale = Math.min(a.width / FIT.width, a.height / FIT.height) * estimate.pose.zoom;
      const room = a.top + a.height / 2 - s.top - (RIDGE + ABOVE_RIDGE) * scale - 24;
      stars.layout({
        width: s.width, height: s.height, quiet: { x: b.left - s.left, y: b.top - s.top, w: b.width, h: b.height },
        size: Math.max(40, Math.min(scale * 1.05, room / 1.38)),
      });
    };
    const resize = new ResizeObserver(measure); resize.observe(el); resize.observe(slot); resize.observe(side);

    mountForm(el, store, (done) => {
      if (done) stars.setFigure(store.state.panelCount);
      stars.gather(done);
      measure();
      // On a phone the house is above the form: bring it back, the ending happens over its roof
      if (done && slot.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
    });
  },

  frame({ weight, dt, time, reducedMotion }, { el, house, project }) {
    const ridge = project(house.anchors.ridge);
    stars.frame(ridge.x, ridge.y - ABOVE_RIDGE * scale, el.getBoundingClientRect().top, weight, dt, time, reducedMotion);
  },
};
