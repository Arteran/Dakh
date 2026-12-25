import '../styles/index.css';
import './viewer.css';
import { Color, type Mesh, type WebGLRenderer } from 'three';
import { clamp01, lerp, smooth } from '../core/math';
import { PACKAGES } from '../core/packages';
import { createStage } from '../core/stage';
import { createStore } from '../core/store';
import { formatHour } from '../core/time';
import type { AppState, PanelCount, Pose, SceneState } from '../core/types';
import { sections } from '../sections';
import { createHouse } from './house';

type State = SceneState & Pose & AppState;
type SceneKey = 'hour' | 'panels' | 'open' | 'home' | 'neighbors';

const first = sections[0];
const pose: Pose = { ...first.pose };
const store = createStore({ panelCount: 12, gridPower: 1 }),
  house = createHouse();
const stage = createStage(document.querySelector<HTMLCanvasElement>('#scene')!, house, store);

const percent = (v: number) => `${Math.round(v * 100)}%`;
const SLIDERS: {
  key: SceneKey;
  label: string;
  min: number;
  max: number;
  show: (v: number) => string;
}[] = [
  { key: 'hour', label: 'Година', min: 6, max: 24, show: formatHour },
  { key: 'panels', label: 'Укладання панелей', min: 0, max: 1, show: percent },
  { key: 'open', label: 'Відкрита стіна', min: 0, max: 1, show: percent },
  { key: 'home', label: 'Світло вдома', min: 0, max: 1, show: percent },
  { key: 'neighbors', label: 'Світло в сусідів', min: 0, max: 1, show: percent },
];
const NAMES: Record<string, string> = {
  hero: 'Світанок',
  panels: 'Панелі',
  packages: 'Пакети',
  outage: 'Без світла',
  estimate: 'Ніч',
};

const root = document.querySelector<HTMLElement>('#viewer')!;
root.innerHTML = `
  <div class="slot" data-slot></div><div class="drag"></div>
  <p class="readout" aria-hidden="true"></p>
  <aside class="controls" aria-label="Керування моделлю">
    <h1>Модель будинку</h1>
    <h2>Сцени сайту</h2><div class="row">${sections.map((s) => `<button type="button" data-scene="${s.id}">${NAMES[s.id] ?? s.id}</button>`).join('')}</div>
    <h2>Кількість панелей</h2><div class="row">${PACKAGES.map(({ count: n }) => `<button type="button" data-count="${n}">${n}</button>`).join('')}</div>
    <h2>Мережа</h2><div class="row"><button type="button" data-grid></button></div>
    <h2>Налаштування</h2>
    ${SLIDERS.map((s) => `<label>${s.label}<output data-for="${s.key}"></output><input type="range" data-key="${s.key}" min="${s.min}" max="${s.max}" step="0.01"></label>`).join('')}
  </aside>`;
const { scene } = stage.add({ id: 'hero', scene: first.scene, pose, html: '' }, root);

// Page background: the colours of the site's sections at the same hour
const token = (name: string) =>
  new Color(getComputedStyle(document.documentElement).getPropertyValue(name).trim());
const SKY = (
  [
    [6, '--sky-dawn-top', '--sky-dawn'],
    [8, '--sky-dawn-top', '--sky-dawn'],
    [10, '--sky-morning', '--sky-morning'],
    [13, '--sky-morning', '--sky-noon'],
    [16.5, '--sky-noon', '--sky-dawn'],
    [18.2, '--sky-dusk', '--sky-sunset'],
    [19.4, '--sky-evening', '--sky-dusk'],
    [20.5, '--sky-evening', '--sky-evening'],
    [23, '--sky-night', '--sky-evening'],
    [24, '--sky-night', '--sky-evening'],
  ] as const
).map(([h, a, b]) => ({ h, top: token(a), low: token(b) }));
const mixed = new Color();
function paintSky(hour: number) {
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1].h <= hour) i++;
  const a = SKY[i],
    b = SKY[i + 1],
    t = clamp01((hour - a.h) / (b.h - a.h)),
    css = document.body.style;
  css.setProperty('--top', `#${mixed.lerpColors(a.top, b.top, t).getHexString()}`);
  css.setProperty('--low', `#${mixed.lerpColors(a.low, b.low, t).getHexString()}`);
  css.setProperty('--text', hour > 17.4 ? 'var(--ink-night)' : 'var(--ink)');
}

const $ = <T extends Element>(q: string) => [...root.querySelectorAll<T & HTMLElement>(q)];
function sync() {
  SLIDERS.forEach((s) => {
    root.querySelector<HTMLInputElement>(`[data-key="${s.key}"]`)!.value = String(scene[s.key]);
    root.querySelector(`[data-for="${s.key}"]`)!.textContent = s.show(scene[s.key]);
  });
  $('[data-count]').forEach((b) =>
    b.setAttribute('aria-pressed', String(Number(b.dataset.count) === store.state.panelCount)),
  );
  const grid = root.querySelector<HTMLElement>('[data-grid]')!;
  grid.setAttribute('aria-pressed', String(store.state.gridPower === 0));
  grid.textContent = store.state.gridPower
    ? 'Вимкнути світло в районі'
    : 'Повернути світло в районі';
  paintSky(scene.hour);
}

/** Jump straight to a state. Any subset of the scene, camera and visitor choices. */
function set(patch: Partial<State>) {
  tween = null;
  for (const [k, v] of Object.entries(patch) as [keyof State, number][]) {
    if (k in scene) scene[k as SceneKey] = v;
    else if (k in pose) pose[k as keyof Pose] = v;
    else store.set({ [k]: v });
  }
  sync();
}

let tween: { from: SceneState & Pose; to: SceneState & Pose; t: number } | null = null,
  last = performance.now(),
  renderer: WebGLRenderer | undefined,
  frames = 0,
  since = last;
house.root.traverse((o) => {
  const m = o as Mesh;
  if (m.isMesh && !renderer)
    m.onBeforeRender = (r) => {
      renderer = r;
    };
});
const stats = root.querySelector('.readout')!;
function tick(now: number) {
  requestAnimationFrame(tick);
  stage.frame(now);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frames++;
  if (tween) {
    tween.t = Math.min(1, tween.t + dt / 1.8);
    const e = smooth(tween.t),
      { from, to } = tween;
    (Object.keys(scene) as SceneKey[]).forEach((k) => {
      scene[k] = lerp(from[k], to[k], e);
    });
    (Object.keys(pose) as (keyof Pose)[]).forEach((k) => {
      pose[k] = lerp(from[k], to[k], e);
    });
    if (tween.t >= 1) tween = null;
    sync();
  }
  if (now - since > 500 && renderer) {
    stats.textContent = `${Math.round((frames * 1000) / (now - since))} кадр/с, ${renderer.info.render.calls} викликів, ${Math.round(renderer.info.render.triangles / 1000)} тис. трикутників`;
    frames = 0;
    since = now;
  }
}
requestAnimationFrame(tick);

root.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset.key) set({ [el.dataset.key]: Number(el.value) });
});
root.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest('button');
  if (!b) return;
  if (b.dataset.count) set({ panelCount: Number(b.dataset.count) as PanelCount });
  if ('grid' in b.dataset) set({ gridPower: store.state.gridPower ? 0 : 1 });
  const s = sections.find((x) => x.id === b.dataset.scene);
  if (s) {
    store.set({ gridPower: 1 });
    tween = { from: { ...scene, ...pose }, to: { ...s.scene, ...s.pose }, t: 0 };
  }
});

const pad = root.querySelector<HTMLElement>('.drag')!;
let from: PointerEvent | null = null;
pad.addEventListener('pointerdown', (e) => {
  from = e;
  pad.setPointerCapture(e.pointerId);
});
pad.addEventListener('pointermove', (e) => {
  if (!from) return;
  tween = null;
  pose.yaw -= (e.clientX - from.clientX) * 0.007;
  pose.pitch = Math.max(0.05, Math.min(1.3, pose.pitch + (e.clientY - from.clientY) * 0.005));
  from = e;
});
['pointerup', 'pointercancel'].forEach((n) =>
  pad.addEventListener(n, () => {
    from = null;
  }),
);
pad.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    pose.zoom = Math.max(0.6, Math.min(5, pose.zoom * Math.exp(-e.deltaY * 0.0012)));
  },
  { passive: false },
);

sync();
declare global {
  interface Window {
    viewer: { set: typeof set; state: () => State };
  }
}
window.viewer = { set, state: () => ({ ...scene, ...pose, ...store.state }) };
