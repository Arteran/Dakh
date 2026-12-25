import { type RefObject, useEffect, useEffectEvent, useState } from 'react';
import { createHouse } from '@/scene/model/house';
import { createStage, type Stage } from '@/scene/stage';
import type { Choices } from '@/types/choices';

/** Building the house takes a while, so it starts after the text is painted. */
export function useCreateStage(canvasRef: RefObject<HTMLCanvasElement | null>, choices: Choices) {
  const [stage, setStage] = useState<Stage | null>(null);

  const create = useEffectEvent((canvas: HTMLCanvasElement) =>
    createStage(canvas, createHouse(), choices),
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let created: Stage | undefined;
    let timer = 0;
    const paint = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        created = create(canvas);
        setStage(created);
      });
    });

    return () => {
      cancelAnimationFrame(paint);
      clearTimeout(timer);
      created?.dispose();
    };
  }, [canvasRef]);

  return stage;
}
