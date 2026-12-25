import Lenis from 'lenis';
import { useEffect, useEffectEvent } from 'react';
import { useMenu } from '@/contexts/MenuContext';
import type { Stage } from '@/scene/stage';

/**
 * The only loop of the page: it scrolls first, then the house is drawn in its new place.
 * The page follows the fingers closely: a trackpad already slows down smoothly by itself.
 * Jumps by links stay slower, so the day can be seen passing.
 */
export function usePageLoop(stage: Stage | null) {
  const { isMenuOpen } = useMenu();
  const isScrollLocked = useEffectEvent(() => isMenuOpen);

  useEffect(() => {
    if (!stage) return;
    let request = 0;
    let lenis: Lenis | undefined;
    let isStopped = false;

    const tick = (now: number) => {
      request = requestAnimationFrame(tick);
      lenis?.raf(now);
      stage.frame(now);
    };
    const start = () => {
      if (isStopped) return;
      lenis = new Lenis({ lerp: 0.25, anchors: { lerp: 0.1 }, prevent: () => isScrollLocked() });
      request = requestAnimationFrame(tick);
    };
    // Preparing only saves time later, the house is drawn without it too
    stage.prepare().catch(console.warn).then(start);

    return () => {
      isStopped = true;
      cancelAnimationFrame(request);
      lenis?.destroy();
    };
  }, [stage]);
}
