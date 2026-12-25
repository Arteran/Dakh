import {
  ACESFilmicToneMapping,
  Group,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { createDaylight } from './daylight';
import { approach, clamp01, lerp, smooth } from './math';
import type {
  AppStore,
  HouseModel,
  Pose,
  SceneState,
  Section,
  SectionContext,
  SectionFrame,
} from './types';

/** Island size in scene units: the slot is fitted to it. */
export const FIT = { width: 6.4, height: 4.7 };
/** The point the camera looks at. It lands in the centre of the slot. */
export const TARGET = new Vector3(0, 0.85, 0);
const FOV = 24;
/** Half the height the island may take on screen from any side, with a margin, in scene units. */
const REACH = 4;

type Values = SceneState & Pose;
const SCENE_KEYS = ['hour', 'panels', 'open', 'home', 'neighbors'] as const,
  POSE_KEYS = ['yaw', 'pitch', 'zoom'] as const;

interface Mounted {
  section: Section;
  el: HTMLElement;
  slot: HTMLElement;
  ctx: SectionContext;
  frame: SectionFrame | void;
  /** Measured at the start of every frame. x, y: centre of the slot; scale: px per scene unit. */
  rect: DOMRect;
  slotRect: DOMRect;
  x: number;
  y: number;
  scale: number;
}

/** The part of the way over which the house comes off its slot, and later settles into the next one. */
const EASE = 0.12;
/**
 * Height of the house on its way, in screens. It leaves the slot at the speed of the page, slows down, drifts evenly
 * and picks up the speed of the page again. Blending the two slots instead would throw it up, down and up again.
 * u: 0..1, the way passed; shift: how much lower the next slot is.
 */
function drift(u: number, shift: number) {
  const speed = (shift + EASE) / (1 - EASE),
    bend = (speed + 1) / (2 * EASE),
    left = 1 - u;
  if (u < EASE) return bend * u * u - u;
  if (left < EASE) return shift + left - bend * left * left;
  return bend * EASE * EASE - EASE + speed * (u - EASE);
}

/** Null when the browser cannot draw in 3D. The page still has to work: the text and the form do not need the house. */
function createRenderer(canvas: HTMLCanvasElement) {
  try {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    return renderer;
  } catch (error) {
    console.warn('The house is not shown: WebGL is not available.', error);
    return null;
  }
}

/** One canvas behind the whole page. The house flies between section slots on scroll. The page calls `frame` on every animation frame. */
export function createStage(canvas: HTMLCanvasElement, house: HouseModel, store: AppStore) {
  const renderer = createRenderer(canvas);
  const scene = new Scene(),
    camera = new PerspectiveCamera(FOV, 1, 0.5, 200),
    light = createDaylight();
  scene.add(light.root, house.root);

  const mounted: Mounted[] = [];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const drag = { on: false, x: 0, y: 0, yaw: 0, pitch: 0, speed: 0 };
  const v: Values = {
    hour: 12,
    panels: 0,
    open: 0,
    home: 0,
    neighbors: 0,
    yaw: 0,
    pitch: 0,
    zoom: 1,
  };
  let W = 0,
    H = 0,
    last = performance.now();
  let staleShadows = true,
    oddFrame = false;
  const refreshShadows = () => {
    staleShadows = true;
  };
  canvas.addEventListener('webglcontextrestored', refreshShadows);
  motion.addEventListener('change', refreshShadows);

  const p = new Vector3();
  function project(object: Object3D) {
    object.getWorldPosition(p).project(camera);
    return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H, visible: p.z < 1 };
  }

  function add(section: Section, el: HTMLElement): SectionContext {
    const slot = el.querySelector<HTMLElement>('[data-slot]');
    if (!slot) throw new Error(`Section "${section.id}" has no [data-slot]`);
    const extras = new Group();
    extras.name = `extras:${section.id}`;
    scene.add(extras);
    const ctx: SectionContext = { el, store, house, extras, project, scene: { ...section.scene } };
    mounted.push({
      section,
      el,
      slot,
      ctx,
      frame: section.mount?.(ctx),
      rect: el.getBoundingClientRect(),
      slotRect: slot.getBoundingClientRect(),
      x: 0,
      y: 0,
      scale: 1,
    });
    slot.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      drag.on = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.speed = 0;
      if (e.pointerType === 'mouse') e.preventDefault();
    });
    return ctx;
  }

  const release = (e: PointerEvent) => {
    if (e.isPrimary) drag.on = false;
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  addEventListener('pointermove', (e) => {
    if (!drag.on || !e.isPrimary) return;
    // The button was let go where the page could not see it, for example over a context menu
    if (e.pointerType === 'mouse' && !e.buttons) {
      drag.on = false;
      return;
    }
    drag.speed = (drag.x - e.clientX) * 0.008;
    drag.yaw += drag.speed;
    drag.pitch = Math.max(-0.3, Math.min(0.45, drag.pitch + (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX;
    drag.y = e.clientY;
  });

  /** After the hand lets go the house keeps turning for a moment, then comes back. */
  function settle(dt: number) {
    if (drag.on) {
      drag.speed *= Math.exp(-12 * dt);
      return;
    }
    drag.yaw = approach(drag.yaw + drag.speed, 0, 0.35, dt);
    drag.pitch = approach(drag.pitch, 0, 0.6, dt);
    drag.speed *= Math.exp(-3.5 * dt);
  }

  function resize(renderer: WebGLRenderer) {
    const w = document.documentElement.clientWidth,
      h = innerHeight,
      ratio = Math.min(devicePixelRatio, 1.75);
    if (w === W && h === H && renderer.getPixelRatio() === ratio) return;
    W = w;
    H = h;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
  }

  /** All layout is read here, before anything is written, so the browser lays the page out once per frame. */
  function measure() {
    for (const m of mounted) {
      const r = m.slot.getBoundingClientRect();
      m.rect = m.el.getBoundingClientRect();
      m.slotRect = r;
      m.x = r.left + r.width / 2;
      m.y = r.top + r.height / 2;
      m.scale = Math.min(r.width / FIT.width, r.height / FIT.height);
    }
  }

  function aim(x: number, y: number, scale: number) {
    const yaw = v.yaw + drag.yaw,
      pitch = v.pitch + drag.pitch,
      dist = H / (2 * Math.tan((FOV * Math.PI) / 360) * scale);
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(dist)
      .add(TARGET);
    camera.lookAt(TARGET);
    camera.aspect = W / H;
    camera.near = Math.max(0.5, dist - 12);
    camera.far = dist + 14;
    camera.setViewOffset(W, H, W / 2 - x, H / 2 - y, W, H);
    camera.updateMatrixWorld();
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000),
      time = now / 1000;
    last = now;
    if (!renderer || !mounted.length || !document.documentElement.clientWidth || !innerHeight)
      return;
    resize(renderer);
    measure();

    // The house flies while the border of two sections crosses the screen, and stays in its slot the rest of the time
    let i = 0;
    while (i < mounted.length - 2 && mounted[i + 1].rect.top <= 0) i++;
    const j = Math.min(i + 1, mounted.length - 1),
      a = mounted[i],
      b = mounted[j];
    const way = i === j ? 0 : 1 - clamp01(b.rect.top / H),
      t = smooth((way - 0.04) / 0.84);
    for (const k of SCENE_KEYS) v[k] = lerp(a.ctx.scene[k], b.ctx.scene[k], t);
    for (const k of POSE_KEYS) v[k] = lerp(a.section.pose[k], b.section.pose[k], t);

    settle(dt);
    // Where the slots stand when the house leaves one and reaches the other
    const from = a.y + way * H,
      to = b.y - (1 - way) * H;
    const scale = lerp(a.scale, b.scale, t) * v.zoom,
      half = (FIT.height / 2) * scale,
      gone = from + half,
      comes = to - half;
    // On a phone one slot may leave the screen before the next one enters: then the house goes with the first and comes with the second,
    // instead of flying over the text between them
    const y =
      way === 0
        ? a.y
        : way === 1
          ? b.y
          : gone < comes
            ? way * H < (gone + comes) / 2
              ? a.y
              : b.y
            : from + H * drift(way, (to - from) / H);
    aim(lerp(a.x, b.x, t), y, scale);

    light.set(v.hour);
    if (house.apply(v, store.state, dt, time)) staleShadows = true;
    mounted.forEach((m, k) => {
      const weight = i === j ? 1 : k === i ? 1 - t : k === j ? t : 0;
      const progress = clamp01((H - m.rect.top) / (H + m.rect.height));
      m.ctx.extras.visible = weight > 0.001;
      if (weight > 0 || (progress > 0 && progress < 1))
        m.frame?.({
          weight,
          progress,
          state: v,
          dt,
          time,
          reducedMotion: motion.matches,
          rect: m.rect,
          slotRect: m.slotRect,
        });
    });

    // Off the screen the house is not drawn at all. While only the tree crowns sway, every second frame is enough for their shadows
    house.root.visible = y + REACH * scale > 0 && y - REACH * scale < H;
    if (house.root.visible) {
      oddFrame = !oddFrame;
      renderer.shadowMap.needsUpdate = staleShadows || (oddFrame && !motion.matches);
      staleShadows = false;
    } else staleShadows = true;
    renderer.render(scene, camera);
  }

  return {
    add,
    frame,
    /**
     * Prepares the materials of all sections, so that nothing stops the scroll later. Compiling is not enough:
     * the graphics card finishes a material when it is first drawn, so everything is drawn once and wiped off before it is seen.
     */
    async prepare() {
      if (!renderer || !mounted.length) return;
      await renderer.compileAsync(scene, camera);
      const before: [Object3D, boolean, boolean][] = [];
      resize(renderer);
      measure();
      Object.assign(v, mounted[0].section.pose, {
        hour: 12,
        panels: 1,
        open: 0.5,
        home: 1,
        neighbors: 1,
      });
      aim(W / 2, H / 2, mounted[0].scale);
      light.set(v.hour);
      house.apply(v, store.state, 0, 0);
      scene.traverse((o) => {
        before.push([o, o.visible, o.frustumCulled]);
        o.visible = true;
        o.frustumCulled = false;
      });
      renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      renderer.clear();
      before.forEach(([o, visible, culled]) => {
        o.visible = visible;
        o.frustumCulled = culled;
      });
      staleShadows = true;
    },
  };
}
