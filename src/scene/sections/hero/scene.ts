import { Object3D, Vector3 } from 'three';
import { clamp01, lerp, ramp } from '@/lib/math';
import { sunDirection } from '@/scene/daylight';
import { TARGET } from '@/scene/stage';
import type { SectionContext, SectionScene } from '@/types/scene';
import { createMarks } from './marks';

const BEFORE_DAWN = 6;
/** Hours the sun gains over the first part of the scroll, before the stage starts blending into 10:00. */
const EARLY_SCROLL = 0.9;
const RISE_SECONDS = 3.4;
/** Styles change in steps of 1/50: finer ones cannot be seen. */
const inSteps = (x: number) => Math.round(x * 50) / 50;

interface HeroElements {
  sun: HTMLElement;
  /** The red sky before dawn, over the usual one. */
  veil: HTMLElement;
}

export function createHeroScene(ctx: SectionContext, { sun, veil }: HeroElements): SectionScene {
  const { el, extras, scene, project } = ctx;
  const opening = scene.hour;
  const marks = createMarks();
  const sunPoint = new Object3D();
  const direction = new Vector3();
  extras.add(sunPoint, marks.root);

  // The sunrise plays once, and only for those who start at the top
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const startsAtDawn = !isCalm && scrollY < 10 && !location.hash;
  let risen = startsAtDawn ? 0 : 1;
  let hasStarted = false;
  let shownRed = -1;
  let shownFade = -1;
  if (startsAtDawn) scene.hour = BEFORE_DAWN;

  return {
    frame({ weight, state, choices, dt, reducedMotion }) {
      if (reducedMotion || (!hasStarted && weight < 1)) risen = 1;
      hasStarted = true;
      risen = Math.min(1, risen + dt / RISE_SECONDS);
      const ease = 1 - (1 - risen) ** 3;
      const scrolled = clamp01(scrollY / (innerHeight * 0.45));
      scene.hour = lerp(BEFORE_DAWN, opening, ease) + EARLY_SCROLL * scrolled;

      // The key light never drops below 10 degrees; before dawn it is off, and the disc is still under the edge of the island
      sunDirection(state.hour, direction);
      const below = 1 - ramp(ease, 0, 0.92);
      const away = ramp(state.hour, opening, 10);
      // The sun orbits the point the camera looks at, so its place on screen matches the direction of the shadows
      sunPoint.position
        .copy(direction)
        .multiplyScalar(lerp(2.75, 4.4, away))
        .add(TARGET);
      sunPoint.position.y -= below * 2.2;
      // Large at the horizon, smaller the higher it climbs
      const { x, y } = project(sunPoint);
      const size = lerp(1, 0.4, away).toFixed(3);
      sun.style.transform = `translate(${x.toFixed(1)}px, ${(y + scrollY).toFixed(1)}px) scale(${size})`;
      sun.style.opacity = String(ramp(weight, 0.02, 0.2));

      marks.choose(choices.panelCount);
      marks.draw(ramp(risen, 0.55, 1));

      // In one column the house flies down across the text: plain text steps aside (see hero.css), the button stays
      const fade = inSteps(1 - ramp(weight, 0.88, 0.99));
      if (fade !== shownFade) {
        shownFade = fade;
        el.style.setProperty('--passing', String(fade));
      }

      const red = inSteps(1 - ease);
      if (red !== shownRed) {
        shownRed = red;
        veil.style.opacity = String(red);
        sun.style.setProperty('--red', `${red * 65}%`);
      }
    },
  };
}
