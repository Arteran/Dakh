import { useEffect, useEffectEvent, useRef } from 'react';
import { sectionView } from '@/constants/sections';
import { useStage } from '@/contexts/StageContext';
import type { SectionContext, SectionId, SectionScene } from '@/types/scene';

/**
 * Connects a section to the 3D house. React keeps the text and the choices, the scene moves everything
 * that changes on every frame: it may write `style`, `hidden` and `data-*` of the elements it is given.
 *
 * `create` runs once, when the house is ready. The house is drawn in the centre of `slotRef`.
 */
export function useSectionScene<T extends SectionScene>(
  id: SectionId,
  create: (ctx: SectionContext) => T,
) {
  const stage = useStage();
  const sectionRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<T>(null);
  const createScene = useEffectEvent(create);

  useEffect(() => {
    const el = sectionRef.current;
    const slot = slotRef.current;
    if (!stage || !el || !slot) return;
    const { scene, pose } = sectionView(id);
    return stage.add({ el, slot, scene, pose }, (ctx) => {
      const created = createScene(ctx);
      sceneRef.current = created;
      return created;
    });
  }, [stage, id]);

  return { stage, sectionRef, slotRef, sceneRef };
}
