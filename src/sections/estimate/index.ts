import './estimate.css';
import { FIT } from '../../core/stage';
import type { Section } from '../../core/types';
import { formHtml, mountForm } from './form';
import { createStars } from './stars';

/** The ridge above the point the camera looks at, and how far above the ridge the figure starts, in scene units. */
const RIDGE = 1.25,
  ABOVE_RIDGE = 0.7;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const pose = { yaw: -0.45, pitch: 0.36, zoom: 1.05 };

export const estimate: Section = {
  id: 'estimate',
  nav: 'Розрахунок',
  scene: { hour: 23, panels: 1, open: 0, home: 1, neighbors: 0 },
  pose,
  html: `<div class="wrap estimate"><div data-slot></div><div class="estimate__side">${formHtml}</div></div>`,

  mount({ el, store, extras, house, project }) {
    const stars = createStars(extras);
    const slot = el.querySelector<HTMLElement>('[data-slot]')!,
      side = el.querySelector<HTMLElement>('.estimate__side')!;
    let scale = 100;

    const measure = () => {
      const s = el.getBoundingClientRect(),
        a = slot.getBoundingClientRect(),
        b = side.getBoundingClientRect();
      scale = Math.min(a.width / FIT.width, a.height / FIT.height) * pose.zoom;
      const room = a.top + a.height / 2 - s.top - (RIDGE + ABOVE_RIDGE) * scale - 24;
      stars.layout({
        width: s.width,
        height: s.height,
        quiet: { x: b.left - s.left, y: b.top - s.top, w: b.width, h: b.height },
        size: Math.max(40, Math.min(scale * 1.05, room / 1.38)),
      });
    };
    const resize = new ResizeObserver(measure);
    resize.observe(el);
    resize.observe(slot);
    resize.observe(side);

    mountForm(el, store, (sentCount) => {
      if (sentCount) stars.setFigure(sentCount);
      stars.gather(sentCount !== null);
      measure();
      // On a phone the house is above the form: bring it back, the ending happens over its roof
      if (sentCount && slot.getBoundingClientRect().top < 0)
        el.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
    });

    return ({ weight, dt, time, reducedMotion, rect }) => {
      const ridge = project(house.anchors.ridge);
      stars.frame(
        ridge.x,
        ridge.y - ABOVE_RIDGE * scale,
        rect.top,
        weight,
        dt,
        time,
        reducedMotion,
      );
    };
  },
};
