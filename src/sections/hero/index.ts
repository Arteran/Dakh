import './hero.css';
import { Object3D, Vector3 } from 'three';
import { sunDirection } from '../../core/daylight';
import { clamp01, lerp, ramp } from '../../core/math';
import type { Section } from '../../core/types';
import { createMarks } from './marks';

const BEFORE_DAWN = 6, OPENING = 7.4;
/** Hours the sun gains over the first part of the scroll, before the stage starts blending into 10:00. */
const EARLY_SCROLL = 0.9;
const RISE_SECONDS = 3.4;
/** Point the camera looks at: the sun orbits it, so its place on screen matches the direction of the shadows. */
const CENTRE = new Vector3(0, 0.85, 0);

const scene = { hour: OPENING, panels: 0, open: 0, home: 0, neighbors: 0 };
const sunPoint = new Object3D(), dir = new Vector3();
let disc: HTMLElement, veil: HTMLElement;
let marks: ReturnType<typeof createMarks>;
let risen = 0, started = false, redness = -1, faded = -1;

export const hero: Section = {
  id: 'hero',
  scene,
  // Seen from the south-west: the morning sun is on the right, a little behind the house, and lights the bare south slope
  pose: { yaw: -0.62, pitch: 0.34, zoom: 1 },
  html: `
    <div class="hero__sky" aria-hidden="true"><div class="hero__veil"></div><div class="hero__sun"></div></div>
    <h1><span>Один день</span> <span>на вашому</span> <span>даху</span></h1>
    <div class="hero__house" data-slot></div>
    <div class="hero__text">
      <p class="lead"><strong>Ставимо сонячні станції на приватні будинки.</strong> Прогорніть від світанку до ночі й подивіться, як сонце заряджає будинок.</p>
      <a class="btn" href="#estimate">Порахувати мій дах</a>
    </div>
    <a class="hero__next" href="#panels">Гортайте вниз: о 10:00 ляжуть панелі</a>`,

  mount({ el, extras, store }) {
    disc = el.querySelector('.hero__sun')!; veil = el.querySelector('.hero__veil')!;
    marks = createMarks();
    extras.add(sunPoint, marks.root);
    store.subscribe((s) => marks.choose(s.panelCount));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && scrollY < 10 && !location.hash) scene.hour = BEFORE_DAWN;
    else risen = 1;
  },

  frame({ weight, state, dt, reducedMotion }, ctx) {
    // The sunrise plays once, and only for those who start at the top
    if (reducedMotion || (!started && weight < 1)) risen = 1;
    started = true;
    risen = Math.min(1, risen + dt / RISE_SECONDS);
    const ease = 1 - (1 - risen) ** 3;
    scene.hour = lerp(BEFORE_DAWN, OPENING, ease) + EARLY_SCROLL * clamp01(scrollY / (innerHeight * 0.45));

    // The key light never drops below 10 degrees; before dawn it is off, and the disc is still under the edge of the island
    sunDirection(state.hour, dir);
    const below = 1 - ramp(ease, 0, 0.92), away = ramp(state.hour, OPENING, 10);
    sunPoint.position.copy(dir).multiplyScalar(lerp(2.75, 4.4, away)).add(CENTRE);
    sunPoint.position.y -= below * 2.2;
    // Large at the horizon, smaller the higher it climbs
    const { x, y } = ctx.project(sunPoint);
    disc.style.transform = `translate(${x.toFixed(1)}px, ${(y + scrollY).toFixed(1)}px) scale(${lerp(1, 0.4, away).toFixed(3)})`;
    disc.style.opacity = String(ramp(weight, 0.02, 0.2));

    marks.draw(ramp(risen, 0.55, 1));

    // In one column the house flies down across the text: plain text steps aside (see hero.css), the button stays
    const fade = Math.round((1 - ramp(weight, 0.88, 0.99)) * 50) / 50;
    if (fade !== faded) { faded = fade; ctx.el.style.setProperty('--passing', String(fade)); }

    const red = Math.round((1 - ease) * 50) / 50;
    if (red !== redness) { redness = red; veil.style.opacity = String(red); disc.style.setProperty('--red', `${red * 65}%`); }
  },
};
