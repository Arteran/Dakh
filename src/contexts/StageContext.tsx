import { createContext, type ReactNode, useContext, useEffect, useRef } from 'react';
import { useCreateStage } from '@/hooks/useCreateStage';
import { usePageLoop } from '@/hooks/usePageLoop';
import type { Stage } from '@/scene/stage';
import { useChoices } from './ChoicesContext';

/** Null until the house is built: the text is painted first. */
const StageContext = createContext<Stage | null>(null);

/** The 3D house behind the whole page. Sections put themselves on the stage with useSectionScene. */
export function StageProvider({ children }: { children: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { panelCount, gridPower } = useChoices();
  const stage = useCreateStage(canvasRef, { panelCount, gridPower });

  useEffect(() => {
    stage?.setChoices({ panelCount, gridPower });
  }, [stage, panelCount, gridPower]);

  usePageLoop(stage);

  return (
    <StageContext.Provider value={stage}>
      <canvas ref={canvasRef} id="scene" aria-hidden="true" />
      {children}
    </StageContext.Provider>
  );
}

export const useStage = () => useContext(StageContext);
