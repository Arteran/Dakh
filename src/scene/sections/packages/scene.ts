import { packageOf } from '@/constants/packages';
import { ramp } from '@/lib/math';
import { PANEL_GRID } from '@/scene/model/plan';
import type { PanelCount } from '@/types/choices';
import type { SectionContext, SectionScene } from '@/types/scene';
import { createRoofPick } from './roofPick';
import { createSunline } from './sunline';

/** Signs closer to each other than this, px, would overlap. */
const MIN_GAP = 48;

interface PackagesEvents {
  /** A row of panels was pressed on the roof itself. */
  onPick(count: PanelCount): void;
}

/** `tags`: the signs of the loads, in the order the line reaches them. */
export function createPackagesScene(
  ctx: SectionContext,
  tags: HTMLElement[],
  { onPick }: PackagesEvents,
): SectionScene {
  const line = createSunline(tags.length);
  ctx.extras.add(line.root);
  const roof = createRoofPick(ctx, (row) => onPick(((row + 1) * PANEL_GRID.cols) as PanelCount));

  /** Moves the signs along with the house. Returns false when they would lie on each other. */
  function placeTags(slotRect: DOMRect) {
    let last = -Infinity;
    let hasRoom = true;
    tags.forEach((tag, i) => {
      const { x, y } = ctx.project(line.stops[i]);
      tag.style.transform = `translate(${(x - slotRect.left).toFixed(1)}px, ${(y - slotRect.top).toFixed(1)}px)`;
      tag.toggleAttribute('data-on', line.isLit(i));
      if (x - last < MIN_GAP) hasRoom = false;
      last = x;
    });
    return hasRoom;
  }

  function showTags(isShown: boolean) {
    for (const tag of tags) if (tag.hidden === isShown) tag.hidden = !isShown;
  }

  return {
    frame({ weight, choices, dt, time, reducedMotion, slotRect }) {
      const { count, loads } = packageOf(choices.panelCount);
      const alpha = ramp(weight, 0.6, 0.95);
      ctx.el.toggleAttribute('data-away', weight <= 0.9);
      line.update(loads, alpha, dt, time, reducedMotion);
      roof.update(count / PANEL_GRID.cols, alpha, dt, reducedMotion);
      if (alpha <= 0.001) {
        showTags(false);
        return;
      }
      // The signs show only while the house stands in its place and is seen from the front: otherwise they would lie on the text or on the house
      const hasRoom = placeTags(slotRect);
      showTags(hasRoom && weight > 0.985);
    },
    dispose: roof.dispose,
  };
}
