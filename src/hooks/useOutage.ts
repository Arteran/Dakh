import { useRef, useState } from 'react';
import { useChoices } from '@/contexts/ChoicesContext';
import { createOutageScene } from '@/scene/sections/outage/scene';
import { useSectionScene } from './useSectionScene';

/** The blackout the visitor makes, and the labels of what the battery feeds. */
export function useOutage() {
  const { gridPower, setGridPower } = useChoices();
  const [hasPressed, setHasPressed] = useState(false);
  const tagsRef = useRef<HTMLDivElement>(null);
  const isDark = gridPower === 0;

  const { sectionRef, slotRef } = useSectionScene('outage', (ctx) =>
    createOutageScene(ctx, tagsRef.current!, {
      onLeave: () => {
        setGridPower(1);
        setHasPressed(false);
      },
    }),
  );

  const togglePower = () => {
    setGridPower(isDark ? 1 : 0);
    setHasPressed(true);
  };

  return { sectionRef, slotRef, tagsRef, isDark, hasPressed, togglePower };
}
