import { type PointerEvent, useEffect, useEffectEvent, useRef } from 'react';
import type { Pose } from '@/types/scene';

interface DragPadProps {
  onTurn: (change: (pose: Pose) => Partial<Pose>) => void;
}

const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

/** Turns the house by dragging and brings it closer with the wheel. */
export function DragPad({ onTurn }: DragPadProps) {
  const padRef = useRef<HTMLDivElement>(null);

  const zoom = useEffectEvent((e: WheelEvent) => {
    e.preventDefault();
    onTurn((pose) => ({ zoom: clamp(pose.zoom * Math.exp(-e.deltaY * 0.0012), 0.6, 5) }));
  });

  // React listens to the wheel passively, and then the page itself would zoom
  useEffect(() => {
    const listeners = new AbortController();
    padRef.current?.addEventListener('wheel', (e) => zoom(e), {
      passive: false,
      signal: listeners.signal,
    });
    return () => listeners.abort();
  }, []);

  const handleMove = (e: PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const { movementX, movementY } = e;
    onTurn(({ yaw, pitch }) => ({
      yaw: yaw - movementX * 0.007,
      pitch: clamp(pitch + movementY * 0.005, 0.05, 1.3),
    }));
  };

  return (
    <div
      ref={padRef}
      className="drag"
      onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={handleMove}
    />
  );
}
