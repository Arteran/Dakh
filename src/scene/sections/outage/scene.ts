import { Object3D } from 'three';
import { approach } from '@/lib/math';
import type { AnchorName, SectionContext, SectionScene } from '@/types/scene';
import { createWiring } from './wiring';

type TagName = Exclude<AnchorName, 'ridge'>;

/** From the anchor to the top edge of the object: the label touches it there and does not cover it. */
const RISE: Record<TagName, number> = { battery: 0.27, fridge: 0.215, router: 0.05, lamp: 0.08 };
/** Seconds after the press: the district is dark (model/neighbors.ts), then the battery lights its wires. */
const TAKEOVER = 1.15;
const SPEED = 1.9;
/** Labels stand in a staircase above the ridge: distance to the first step and between steps, px. */
const FIRST = 12;
const STEP = 37;
/** On a phone held sideways there is no room above the ridge: the labels stand on the roof. */
const LOW_SCREEN = 500;
const ON_ROOF = 58;
/** The house belongs to another section: power is back by then. */
const AWAY = 0.06;

interface Tag {
  name: TagName;
  el: HTMLElement;
  pin: Object3D;
  width: number;
  x: number;
  y: number;
}

interface OutageEvents {
  /** The visitor left: power comes back by itself, so the other hours of the day are not affected. */
  onLeave(): void;
}

/** `layer`: holds the labels, each marked with data-tag. */
export function createOutageScene(
  { el, house, extras, project }: SectionContext,
  layer: HTMLElement,
  { onLeave }: OutageEvents,
): SectionScene {
  const wiring = createWiring(extras);
  const wire = wiring.uniforms;

  const createTag = (name: TagName): Tag => {
    const pin = new Object3D();
    house.anchors[name].getWorldPosition(pin.position);
    pin.position.y += RISE[name];
    extras.add(pin);
    const tag = layer.querySelector<HTMLElement>(`[data-tag='${name}']`)!;
    return { name, el: tag, pin, width: tag.offsetWidth, x: 0, y: 0 };
  };
  const battery = createTag('battery');
  const fridge = createTag('fridge');
  const tags = [battery, fridge, createTag('router'), createTag('lamp')];

  // The text of a label changes, and so does its font when it loads
  const sizes = new ResizeObserver(() => {
    for (const tag of tags) tag.width = tag.el.offsetWidth;
  });
  tags.forEach((tag) => sizes.observe(tag.el));
  const visibility = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) onLeave();
  });
  visibility.observe(el);

  let wasDark = false;
  let wasAway = false;
  /** Seconds since the last press. */
  let since = 0;

  function placeTags(isNear: boolean, isDark: boolean, reach: number) {
    const box = layer.getBoundingClientRect();
    const ridge = project(house.anchors.ridge).y;
    const top = ridge + (innerHeight < LOW_SCREEN ? ON_ROOF : -FIRST);
    const right = document.documentElement.clientWidth;
    for (const tag of tags) Object.assign(tag, project(tag.pin));
    // Turned by hand so far that the walls hide the room: the labels wait until the house turns back
    const isFacing = fridge.x - battery.x > (battery.y - ridge) * 0.43;

    for (const tag of tags) {
      // The rightmost label takes the lowest step, so no leader line runs through another label
      const row = tags.filter((other) => other.x > tag.x).length;
      const lead = Math.max(20, Math.round(tag.y - top + row * STEP));
      const over = Math.max(0, Math.round(tag.x + tag.width - (right - 8)));
      const isFlipped = over > 0 && tag.x - tag.width > 8;
      const isReached = tag === battery || (isDark && reach >= wiring.arrival[tag.name]);

      const x = Math.round(tag.x - box.left);
      const y = Math.round(tag.y - box.top);
      tag.el.style.transform = `translate(${x}px, ${y}px)`;
      tag.el.style.setProperty('--lead', `${lead}px`);
      tag.el.style.setProperty('--shift', `${isFlipped ? 0 : over}px`);
      tag.el.toggleAttribute('data-flipped', isFlipped);
      tag.el.hidden = !isNear || !isFacing || !isReached;
    }
  }

  return {
    frame({ weight, choices, dt, reducedMotion }) {
      const isDark = choices.gridPower === 0;
      const isAway = weight < AWAY;
      if (isAway && (isDark || !wasAway)) onLeave();
      wasAway = isAway;
      since = isDark === wasDark ? since + dt : 0;
      wasDark = isDark;

      const lit = reducedMotion ? 9 : Math.max(0, since - TAKEOVER) * SPEED;
      const reach = isDark ? lit : 0;
      if (isDark) wire.uReach.value = reach;
      wire.uAlpha.value = isDark ? 1 : approach(wire.uAlpha.value, 0, 7, dt);
      if (!reducedMotion) wire.uPulse.value = (wire.uPulse.value + dt * 0.42) % 0.55;

      const isNear = weight > 0.9;
      if (!isNear && battery.el.hidden) return;
      placeTags(isNear, isDark, reach);
    },
    dispose() {
      sizes.disconnect();
      visibility.disconnect();
    },
  };
}
