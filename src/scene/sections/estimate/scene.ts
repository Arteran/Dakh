import { FIT } from '@/scene/stage';
import type { PanelCount } from '@/types/choices';
import type { Pose, SectionContext, SectionScene } from '@/types/scene';
import { createStars } from './stars';

/** The ridge above the point the camera looks at, and how far above the ridge the figure starts, in scene units. */
const RIDGE = 1.25;
const ABOVE_RIDGE = 0.7;

export interface EstimateScene extends SectionScene {
  /** Gathers a house out of as many stars as there are panels; null lets the stars go. */
  showFigure(count: PanelCount | null): void;
}

/** `side`: the column of the form. The sky behind it stays calm. */
export function createEstimateScene(
  { el, slot, extras, house, project }: SectionContext,
  { side, zoom }: { side: HTMLElement } & Pick<Pose, 'zoom'>,
): EstimateScene {
  const stars = createStars(extras);
  let scale = 100;

  function measure() {
    const section = el.getBoundingClientRect();
    const place = slot.getBoundingClientRect();
    const form = side.getBoundingClientRect();
    scale = Math.min(place.width / FIT.width, place.height / FIT.height) * zoom;
    const middle = place.top + place.height / 2 - section.top;
    const room = middle - (RIDGE + ABOVE_RIDGE) * scale - 24;
    stars.layout({
      width: section.width,
      height: section.height,
      quiet: {
        x: form.left - section.left,
        y: form.top - section.top,
        w: form.width,
        h: form.height,
      },
      size: Math.max(40, Math.min(scale * 1.05, room / 1.38)),
    });
  }
  const sizes = new ResizeObserver(measure);
  [el, slot, side].forEach((element) => sizes.observe(element));

  return {
    showFigure(count) {
      if (count) stars.setFigure(count);
      stars.gather(count !== null);
      measure();
    },
    frame({ weight, dt, time, reducedMotion, rect }) {
      const ridge = project(house.anchors.ridge);
      const base = ridge.y - ABOVE_RIDGE * scale;
      stars.frame(ridge.x, base, rect.top, weight, dt, time, reducedMotion);
    },
    dispose: () => sizes.disconnect(),
  };
}
