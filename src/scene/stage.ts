import { Group, type Object3D, PerspectiveCamera, Scene, Vector3, type WebGLRenderer } from 'three';
import { clamp01, lerp, smooth } from '@/lib/math';
import type { Choices } from '@/types/choices';
import type { HouseModel, Pose, SceneState, SectionContext, SectionScene } from '@/types/scene';
import { createDaylight } from './daylight';
import { disposeTree } from './dispose';
import { flightHeight } from './flight';
import { createRenderer } from './renderer';
import { createTurntable } from './turntable';

/** Island size in scene units: the slot is fitted to it. */
export const FIT = { width: 6.4, height: 4.7 };
/** The point the camera looks at. It lands in the centre of the slot. */
export const TARGET = new Vector3(0, 0.85, 0);
const FOV = 24;
/** Half the height the island may take on screen from any side, with a margin, in scene units. */
const REACH = 4;
const MAX_PIXEL_RATIO = 1.75;

const SCENE_KEYS = ['hour', 'panels', 'open', 'home', 'neighbors'] as const;
const POSE_KEYS = ['yaw', 'pitch', 'zoom'] as const;

interface SectionPlace {
  el: HTMLElement;
  slot: HTMLElement;
  /** The scene to start with. */
  scene: SceneState;
  pose: Pose;
}

interface Mounted {
  place: SectionPlace;
  ctx: SectionContext;
  content?: SectionScene;
  /** Measured at the start of every frame. x, y: centre of the slot; scale: px per scene unit. */
  rect: DOMRect;
  slotRect: DOMRect;
  x: number;
  y: number;
  scale: number;
}

export type Stage = ReturnType<typeof createStage>;

const byPageOrder = (a: Mounted, b: Mounted) =>
  a.ctx.el.compareDocumentPosition(b.ctx.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/** One canvas behind the whole page. The house flies between section slots on scroll. The page calls `frame` on every animation frame. */
export function createStage(canvas: HTMLCanvasElement, house: HouseModel, initial: Choices) {
  const renderer = createRenderer(canvas);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 200);
  const light = createDaylight();
  const turntable = createTurntable();
  scene.add(light.root, house.root);

  const mounted: Mounted[] = [];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const blended: SceneState & Pose = {
    hour: 12,
    panels: 0,
    open: 0,
    home: 0,
    neighbors: 0,
    yaw: 0,
    pitch: 0,
    zoom: 1,
  };
  let choices = initial;
  let width = 0;
  let height = 0;
  let last = performance.now();
  let hasStaleShadows = true;
  let isOddFrame = false;

  const refreshShadows = () => {
    hasStaleShadows = true;
  };
  canvas.addEventListener('webglcontextrestored', refreshShadows);
  motion.addEventListener('change', refreshShadows);

  const point = new Vector3();
  function project(object: Object3D) {
    object.getWorldPosition(point).project(camera);
    return {
      x: ((point.x + 1) / 2) * width,
      y: ((1 - point.y) / 2) * height,
      visible: point.z < 1,
    };
  }

  /** Puts a section on the stage. Returns the function that takes it off. */
  function add(place: SectionPlace, createContent?: (ctx: SectionContext) => SectionScene) {
    const { el, slot } = place;
    const extras = new Group();
    scene.add(extras);
    const ctx: SectionContext = { el, slot, house, extras, project, scene: { ...place.scene } };
    const section: Mounted = {
      place,
      ctx,
      content: createContent?.(ctx),
      rect: el.getBoundingClientRect(),
      slotRect: slot.getBoundingClientRect(),
      x: 0,
      y: 0,
      scale: 1,
    };
    mounted.push(section);
    mounted.sort(byPageOrder);
    slot.addEventListener('pointerdown', turntable.grab);

    return () => {
      slot.removeEventListener('pointerdown', turntable.grab);
      mounted.splice(mounted.indexOf(section), 1);
      section.content?.dispose?.();
      scene.remove(extras);
      disposeTree(extras);
    };
  }

  function resize(target: WebGLRenderer) {
    const w = document.documentElement.clientWidth;
    const h = innerHeight;
    const ratio = Math.min(devicePixelRatio, MAX_PIXEL_RATIO);
    if (w === width && h === height && target.getPixelRatio() === ratio) return;
    width = w;
    height = h;
    target.setPixelRatio(ratio);
    target.setSize(width, height, false);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  /** All layout is read here, before anything is written, so the browser lays the page out once per frame. */
  function measure() {
    for (const section of mounted) {
      const slot = section.ctx.slot.getBoundingClientRect();
      section.rect = section.ctx.el.getBoundingClientRect();
      section.slotRect = slot;
      section.x = slot.left + slot.width / 2;
      section.y = slot.top + slot.height / 2;
      section.scale = Math.min(slot.width / FIT.width, slot.height / FIT.height);
    }
  }

  function aim(x: number, y: number, scale: number) {
    const yaw = blended.yaw + turntable.turn.yaw;
    const pitch = blended.pitch + turntable.turn.pitch;
    const distance = height / (2 * Math.tan((FOV * Math.PI) / 360) * scale);
    camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(distance)
      .add(TARGET);
    camera.lookAt(TARGET);
    camera.aspect = width / height;
    camera.near = Math.max(0.5, distance - 12);
    camera.far = distance + 14;
    camera.setViewOffset(width, height, width / 2 - x, height / 2 - y, width, height);
    camera.updateMatrixWorld();
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    const time = now / 1000;
    last = now;
    if (!renderer || !mounted.length) return;
    if (!document.documentElement.clientWidth || !innerHeight) return;
    resize(renderer);
    measure();

    // The house flies while the border of two sections crosses the screen, and stays in its slot the rest of the time
    let i = 0;
    while (i < mounted.length - 2 && mounted[i + 1].rect.top <= 0) i++;
    const j = Math.min(i + 1, mounted.length - 1);
    const from = mounted[i];
    const to = mounted[j];
    const way = i === j ? 0 : 1 - clamp01(to.rect.top / height);
    const t = smooth((way - 0.04) / 0.84);
    for (const key of SCENE_KEYS) blended[key] = lerp(from.ctx.scene[key], to.ctx.scene[key], t);
    for (const key of POSE_KEYS) blended[key] = lerp(from.place.pose[key], to.place.pose[key], t);

    turntable.settle(dt);
    const scale = lerp(from.scale, to.scale, t) * blended.zoom;
    const half = (FIT.height / 2) * scale;
    const y = flightHeight({ way, fromY: from.y, toY: to.y, half, screen: height });
    aim(lerp(from.x, to.x, t), y, scale);

    light.set(blended.hour);
    if (house.apply(blended, choices, dt, time)) hasStaleShadows = true;
    mounted.forEach(({ ctx, content, rect, slotRect }, k) => {
      const weight = i === j ? 1 : k === i ? 1 - t : k === j ? t : 0;
      const isOnScreen = rect.top < height && rect.bottom > 0;
      ctx.extras.visible = weight > 0.001;
      if (weight > 0 || isOnScreen) {
        const reducedMotion = motion.matches;
        content?.frame({
          weight,
          state: blended,
          choices,
          dt,
          time,
          reducedMotion,
          rect,
          slotRect,
        });
      }
    });

    // Off the screen the house is not drawn at all. While only the tree crowns sway, every second frame is enough for their shadows
    house.root.visible = y + REACH * scale > 0 && y - REACH * scale < height;
    if (house.root.visible) {
      isOddFrame = !isOddFrame;
      renderer.shadowMap.needsUpdate = hasStaleShadows || (isOddFrame && !motion.matches);
      hasStaleShadows = false;
    } else {
      hasStaleShadows = true;
    }
    renderer.render(scene, camera);
  }

  /**
   * Prepares the materials of all sections, so that nothing stops the scroll later. Compiling is not enough:
   * the graphics card finishes a material when it is first drawn, so everything is drawn once and wiped off before it is seen.
   */
  async function prepare() {
    if (!renderer || !mounted.length) return;
    await renderer.compileAsync(scene, camera);
    // The page may have been closed or changed while the materials were compiling
    if (!mounted.length) return;
    resize(renderer);
    measure();
    Object.assign(blended, mounted[0].place.pose, {
      hour: 12,
      panels: 1,
      open: 0.5,
      home: 1,
      neighbors: 1,
    });
    aim(width / 2, height / 2, mounted[0].scale);
    light.set(blended.hour);
    house.apply(blended, choices, 0, 0);

    const before: [Object3D, boolean, boolean][] = [];
    scene.traverse((object) => {
      before.push([object, object.visible, object.frustumCulled]);
      object.visible = true;
      object.frustumCulled = false;
    });
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    renderer.clear();
    before.forEach(([object, visible, culled]) => {
      object.visible = visible;
      object.frustumCulled = culled;
    });
    hasStaleShadows = true;
  }

  return {
    add,
    frame,
    prepare,
    setChoices(next: Choices) {
      choices = next;
    },
    /** Counters of the last drawn frame, for the model page. */
    info: () => renderer?.info.render,
    dispose() {
      turntable.dispose();
      canvas.removeEventListener('webglcontextrestored', refreshShadows);
      motion.removeEventListener('change', refreshShadows);
      disposeTree(scene);
      renderer?.dispose();
    },
  };
}
