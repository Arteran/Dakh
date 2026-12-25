import { useEffect, useRef, useState } from 'react';
import { sectionView } from '@/constants/sections';
import { formatHour } from '@/lib/time';
import { createPanelsScene, type PanelsLight } from '@/scene/sections/panels/scene';
import { useSectionScene } from './useSectionScene';

const USUAL_HOUR = sectionView('panels').scene.hour;

/** The sun the visitor moves over the roof, and what it lights. */
export function usePanelsScene() {
  const [hour, setHour] = useState(USUAL_HOUR);
  /** The hour of the scene: it follows the scroll as well. */
  const [time, setTime] = useState(formatHour(USUAL_HOUR));
  /** Null until the house is built and measured. */
  const [light, setLight] = useState<PanelsLight | null>(null);
  const southTagRef = useRef<HTMLSpanElement>(null);
  const northTagRef = useRef<HTMLSpanElement>(null);

  const { stage, sectionRef, slotRef, sceneRef } = useSectionScene('panels', (ctx) =>
    createPanelsScene(
      ctx,
      { southTag: southTagRef.current!, northTag: northTagRef.current! },
      { onMeasure: setLight, onTimeChange: setTime, onLeave: () => setHour(USUAL_HOUR) },
    ),
  );

  useEffect(() => {
    sceneRef.current?.chooseHour(hour);
  }, [stage, sceneRef, hour]);

  return { sectionRef, slotRef, southTagRef, northTagRef, hour, setHour, time, light };
}
