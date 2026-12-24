import { ACESFilmicToneMapping, Group, type Object3D, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { createDaylight } from './daylight';
import { approach, clamp01, lerp, smooth } from './math';
import type { AppStore, HouseModel, Pose, SceneState, Section, SectionContext } from './types';

/** Island size in scene units: the slot is fitted to it. */
const FIT = { width: 6.4, height: 4.7 };
const TARGET = new Vector3(0, 0.85, 0);
const FOV = 24;

interface Mounted { section: Section; el: HTMLElement; slot: HTMLElement; ctx: SectionContext }
type Values = SceneState & Pose;

/** One canvas behind the whole page. The house flies between section slots on scroll. */
export function createStage(canvas: HTMLCanvasElement, house: HouseModel, store: AppStore) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new Scene(), camera = new PerspectiveCamera(FOV, 1, 0.5, 200), light = createDaylight();
  scene.add(light.root, house.root);

  const mounted: Mounted[] = [], onHour = new Set<(hour: number) => void>();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const drag = { on: false, x: 0, y: 0, yaw: 0, pitch: 0, speed: 0 };
  let W = 0, H = 0, last = performance.now();
  const p = new Vector3();

  function project(object: Object3D) {
    object.getWorldPosition(p).project(camera);
    return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, visible: p.z < 1 };
  }

  function add(section: Section, el: HTMLElement) {
    const slot = el.querySelector<HTMLElement>('[data-slot]');
    if (!slot) throw new Error(`Section "${section.id}" has no [data-slot]`);
    const extras = new Group(); extras.name = `extras:${section.id}`; scene.add(extras);
    const ctx: SectionContext = { el, store, house, extras, project };
    section.mount?.(ctx);
    mounted.push({ section, el, slot, ctx });
    slot.addEventListener('pointerdown', (e) => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.speed = 0; if (e.pointerType === 'mouse') e.preventDefault(); });
  }
  addEventListener('pointermove', (e) => {
    if (!drag.on) return;
    drag.speed = (e.clientX - drag.x) * 0.008; drag.yaw += drag.speed;
    drag.pitch = Math.max(-0.3, Math.min(0.45, drag.pitch + (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX; drag.y = e.clientY;
  });
  const release = () => { drag.on = false; };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);

  function frame(now: number) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000), time = now / 1000; last = now;
    const w = document.documentElement.clientWidth, h = innerHeight;
    if (!mounted.length || !w || !h) return;
    const ratio = Math.min(devicePixelRatio, 1.75);
    if (w !== W || h !== H || renderer.getPixelRatio() !== ratio) { W = w; H = h; renderer.setPixelRatio(ratio); renderer.setSize(W, H, false); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`; }

    const boxes = mounted.map((m) => { const r = m.slot.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, scale: Math.min(r.width / FIT.width, r.height / FIT.height) }; });
    let i = 0; while (i < boxes.length - 2 && boxes[i + 1].y < H / 2) i++;
    const j = Math.min(i + 1, boxes.length - 1), a = boxes[i], b = boxes[j];
    const raw = i === j ? 0 : clamp01((H / 2 - a.y) / (b.y - a.y)), t = smooth((raw - 0.15) / 0.7);
    const A: Values = { ...mounted[i].section.scene, ...mounted[i].section.pose }, B: Values = { ...mounted[j].section.scene, ...mounted[j].section.pose };
    const v = Object.fromEntries((Object.keys(A) as (keyof Values)[]).map((k) => [k, lerp(A[k], B[k], t)])) as unknown as Values;

    if (!drag.on) { drag.yaw = approach(drag.yaw + drag.speed, 0, 0.35, dt); drag.pitch = approach(drag.pitch, 0, 0.6, dt); drag.speed *= Math.exp(-3.5 * dt); }
    const x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t), scale = lerp(a.scale, b.scale, t) * v.zoom;
    const yaw = v.yaw + drag.yaw, pitch = v.pitch + drag.pitch, dist = H / (2 * Math.tan((FOV * Math.PI) / 360) * scale);
    camera.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(TARGET);
    camera.lookAt(TARGET); camera.aspect = W / H; camera.near = Math.max(0.5, dist - 12); camera.far = dist + 14;
    camera.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H); camera.updateMatrixWorld();

    light.set(v.hour); house.apply(v, store.state, dt, time); onHour.forEach((fn) => fn(v.hour));
    mounted.forEach((m, k) => {
      const weight = i === j ? 1 : k === i ? 1 - t : k === j ? t : 0, r = m.el.getBoundingClientRect();
      m.ctx.extras.visible = weight > 0.001;
      const progress = clamp01((H - r.top) / (H + r.height));
      if (weight > 0 || (progress > 0 && progress < 1)) m.section.frame?.({ weight, progress, state: v, dt, time, reducedMotion: motion.matches }, m.ctx);
    });
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return { add, onHour: (fn: (hour: number) => void) => { onHour.add(fn); } };
}
