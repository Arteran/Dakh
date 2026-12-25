import { approach, lerp, smooth } from '@/lib/math';
import { formatHour } from '@/lib/time';
import type { SectionContext, SectionScene } from '@/types/scene';
import { createRoofMap, dayGradient } from './roofMap';
import { CELLS, DAY, type SlopeLight } from './sunMap';

export interface PanelsLight {
  /** The light of each slope through the day, as CSS gradients. */
  south: string;
  north: string;
  /** Is the whole north slope in the shade at this hour? */
  isNorthDark(hour: number): boolean;
}

interface PanelsElements {
  southTag: HTMLElement;
  northTag: HTMLElement;
}

interface PanelsEvents {
  onMeasure(light: PanelsLight): void;
  /** The hour of the scene has changed, by the scroll or by the slider. */
  onTimeChange(time: string): void;
  /** The visitor left: the sun waits at the usual hour for the next visit. */
  onLeave(): void;
}

export interface PanelsScene extends SectionScene {
  chooseHour(hour: number): void;
}

const isDark = (light: SlopeLight, hour: number) =>
  light.shaded[Math.round((hour - DAY.from) / DAY.step)] === CELLS;

export function createPanelsScene(
  { house, extras, scene, project }: SectionContext,
  { southTag, northTag }: PanelsElements,
  { onMeasure, onTimeChange, onLeave }: PanelsEvents,
): PanelsScene {
  const usualHour = scene.hour;
  const map = createRoofMap(house, extras);
  onMeasure({
    south: dayGradient(map.south),
    north: dayGradient(map.north),
    isNorthDark: (hour) => isDark(map.north, hour),
  });

  /** Where the visitor put the sun, and where it is on its way there. */
  let chosen = usualHour;
  let sun = usualHour;
  let shownTime = '';

  return {
    chooseHour(hour) {
      chosen = hour;
    },
    frame({ weight, state, choices, dt, reducedMotion, slotRect }) {
      if (weight === 0 && chosen !== usualHour) {
        chosen = sun = usualHour;
        onLeave();
      }
      if (sun !== chosen) {
        sun = reducedMotion ? chosen : approach(sun, chosen, 9, dt);
        if (Math.abs(sun - chosen) < 0.004) sun = chosen;
      }
      // Moving away brings the hour back to 10 along with the scroll, so the neighbouring sections get their usual light
      scene.hour = lerp(usualHour, sun, smooth(weight * 1.1));

      if (weight === 0) return;
      map.draw(sun, weight, choices.panelCount, reducedMotion);
      const time = formatHour(state.hour);
      if (time !== shownTime) {
        shownTime = time;
        onTimeChange(time);
      }

      const isHidden = weight <= 0.85;
      if (southTag.hidden !== isHidden) southTag.hidden = northTag.hidden = isHidden;
      if (weight < 0.5) return;
      const south = project(map.southAt);
      const north = project(map.northAt);
      southTag.style.transform = `translate(${south.x - slotRect.left}px, ${south.y - slotRect.top}px)`;
      northTag.style.transform = `translate(${north.x - slotRect.left}px, ${north.y - slotRect.top}px)`;
    },
  };
}
