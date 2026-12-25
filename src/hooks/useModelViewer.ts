import { useEffect, useRef, useState } from 'react';
import { SECTIONS } from '@/constants/sections';
import { useChoices } from '@/contexts/ChoicesContext';
import { lerp, smooth } from '@/lib/math';
import { paintPageSky } from '@/lib/page-sky';
import type { Pose, SceneState, SectionView } from '@/types/scene';
import { useCreateStage } from './useCreateStage';

export type View = SceneState & Pose;

const FLIGHT_SECONDS = 1.8;
const STATS_EVERY = 500;
const VIEW_KEYS = ['hour', 'panels', 'open', 'home', 'neighbors', 'yaw', 'pitch', 'zoom'] as const;
const viewOf = ({ scene, pose }: Pick<SectionView, 'scene' | 'pose'>): View => ({
  ...scene,
  ...pose,
});

const blend = (from: View, to: View, t: number) =>
  Object.fromEntries(VIEW_KEYS.map((key) => [key, lerp(from[key], to[key], t)])) as unknown as View;

/** The house on its own page: every value of the scene can be set by hand. */
export function useModelViewer() {
  const { panelCount, gridPower, setGridPower } = useChoices();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewerRef = useRef<HTMLElement>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(() => viewOf(SECTIONS[0]));
  const [flight, setFlight] = useState<{ from: View; to: View } | null>(null);
  const [stats, setStats] = useState('');
  const stage = useCreateStage(canvasRef, { panelCount, gridPower });
  /** What the stage reads on every frame. */
  const liveRef = useRef<{ scene: SceneState; pose: Pose } | null>(null);

  useEffect(() => {
    const el = viewerRef.current;
    const slot = slotRef.current;
    if (!stage || !el || !slot) return;
    const { scene, pose } = SECTIONS[0];
    const ownPose = { ...pose };
    const remove = stage.add({ el, slot, scene, pose: ownPose }, (ctx) => {
      liveRef.current = { scene: ctx.scene, pose: ownPose };
      return { frame: () => {} };
    });

    let frames = 0;
    let since = performance.now();
    let request = requestAnimationFrame(function tick(now) {
      request = requestAnimationFrame(tick);
      stage.frame(now);
      frames++;
      const info = stage.info();
      if (now - since < STATS_EVERY || !info) return;
      const rate = Math.round((frames * 1000) / (now - since));
      const triangles = Math.round(info.triangles / 1000);
      setStats(`${rate} кадр/с, ${info.calls} викликів, ${triangles} тис. трикутників`);
      frames = 0;
      since = now;
    });

    return () => {
      cancelAnimationFrame(request);
      remove();
    };
  }, [stage]);

  useEffect(() => {
    stage?.setChoices({ panelCount, gridPower });
  }, [stage, panelCount, gridPower]);

  useEffect(() => {
    const { yaw, pitch, zoom, ...scene } = view;
    if (liveRef.current) {
      Object.assign(liveRef.current.scene, scene);
      Object.assign(liveRef.current.pose, { yaw, pitch, zoom });
    }
    paintPageSky(view.hour);
  }, [stage, view]);

  useEffect(() => {
    if (!flight) return;
    const start = performance.now();
    let request = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 1000 / FLIGHT_SECONDS));
      setView(blend(flight.from, flight.to, smooth(t)));
      if (t < 1) request = requestAnimationFrame(tick);
      else setFlight(null);
    });
    return () => cancelAnimationFrame(request);
  }, [flight]);

  /** Jumps straight to the values, whatever was moving. */
  const changeView = (change: (view: View) => Partial<View>) => {
    setFlight(null);
    setView((current) => ({ ...current, ...change(current) }));
  };

  const flyTo = (section: SectionView) => {
    setGridPower(1);
    setFlight({ from: view, to: viewOf(section) });
  };

  return { canvasRef, viewerRef, slotRef, view, stats, changeView, flyTo };
}
