import {
  DynamicDrawUsage,
  Euler,
  type Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { approach, clamp01, smooth } from '../core/math';
import { Batch, block, box, place } from './geo';
import { material, solarGlass } from './materials';
import { PANEL_GRID } from './plan';

const { cols: COLS, rows: ROWS, dx: DX, dz: DZ, w: W, d: D, top: TOP } = PANEL_GRID,
  COUNT = COLS * ROWS;
/** Height of a laid panel above the slope. */
const REST = 0.074;
/** Joining and leaving: panels per second along the rows, and the seconds one panel takes. */
const JOIN = { rate: 13, time: 0.6 },
  LEAVE = { rate: 20, time: 0.45 };

/** Panels on rails, in the frame of the south slope. The returned function moves them and tells whether anything has changed. */
export function createPanels(lid: Group) {
  const metal = material({ roughness: 0.42 }),
    frame = new Batch(),
    t = 0.014;
  [-1, 1].forEach((s) => {
    frame.add(block(W, 0.026, t, 0.004), '#c6ccd1', place([0, 0, s * (D / 2 - t / 2)]));
    frame.add(block(t, 0.026, D, 0.004), '#c6ccd1', place([s * (W / 2 - t / 2), 0, 0]));
  });
  frame.add(box(W - 0.02, 0.006, D - 0.02), '#30363c', place([0, -0.008, 0]));
  const glass = new Batch();
  glass.add(box(W - 0.026, 0.004, D - 0.026), '#fff', place([0, 0.009, 0]));
  const inst = (b: Batch, m: ReturnType<typeof material>, n: number, cast: boolean) => {
    const src = b.build(m),
      mesh = new InstancedMesh(src.geometry, m, n);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    lid.add(mesh);
    return mesh;
  };
  const frames = inst(frame, metal, COUNT, true),
    cells = inst(glass, solarGlass(), COUNT, false);
  const railGeo = new Batch();
  railGeo.add(box(1, 0.018, 0.02), '#aab1b6', place([0.5, 0, 0]));
  const rails = inst(railGeo, metal, ROWS * 2, true);

  const m = new Matrix4(),
    p = new Vector3(),
    q = new Quaternion(),
    e = new Euler(),
    s = new Vector3();
  const present = new Float32Array(COUNT);
  let wave = -1,
    shown = 0,
    stamp = -1;

  return (progress: number, count: number, dt: number): boolean => {
    if (wave < 0) {
      wave = shown = count;
      for (let i = 0; i < COUNT; i++) present[i] = i < count ? 1 : 0;
    }
    // A changed count travels along the rows: panels join or leave one after another
    wave =
      wave < count
        ? Math.min(count, wave + dt * JOIN.rate)
        : Math.max(count, wave - dt * LEAVE.rate);
    // Until the last leaving panel is gone, the scroll still counts it: otherwise it would pull some panels off faster than others
    let staying = count;
    for (let i = count; i < COUNT; i++) if (present[i] > 0) staying = i + 1;
    if (shown < staying || staying === count) shown = approach(shown, staying, 6, dt);
    if (Math.abs(shown - staying) < 0.01) shown = staying;
    let sum = progress * 1000 + shown;
    for (let i = 0; i < COUNT; i++) {
      present[i] = clamp01(present[i] + (i < wave - 0.001 ? dt / JOIN.time : -dt / LEAVE.time));
      sum += present[i] * (i + 1) * 7;
    }
    if (sum === stamp) return false;
    stamp = sum;

    // Three panels are in the air at any time; at progress 1 the last chosen panel has settled
    const span = 3,
      head = clamp01(progress) * (shown - 1 + span);
    for (let i = 0; i < COUNT; i++) {
      const col = i % COLS,
        row = (i / COLS) | 0,
        k = Math.min(clamp01((head - i) / span), present[i]);
      const fall = clamp01(k / 0.7),
        after = clamp01((k - 0.7) / 0.3);
      const height = 0.95 * (1 - fall * fall) + 0.045 * Math.sin(Math.PI * after) * (1 - after),
        grow = smooth(k / 0.22),
        tilt = (1 - fall) * 0.55;
      p.set((col - (COLS - 1) / 2) * DX, REST + height, TOP + row * DZ - (1 - fall) * 0.1);
      q.setFromEuler(e.set(-tilt, tilt * (i % 2 ? 0.35 : -0.35), tilt * 0.3));
      s.setScalar(Math.max(grow, 1e-4));
      m.compose(p, q, s);
      frames.setMatrixAt(i, m);
      cells.setMatrixAt(i, m);
    }
    q.identity();
    for (let r = 0; r < ROWS; r++) {
      // Rails run out just ahead of the panels
      const first = r * COLS,
        reach =
          Math.min(clamp01((head - first + 1.5) / 5), present[first]) * smooth(progress / 0.04);
      for (let j = 0; j < 2; j++) {
        p.set((-COLS / 2) * DX - 0.01, 0.05, TOP + r * DZ + (j ? 0.11 : -0.11));
        s.set(Math.max(1e-4, smooth(reach) * (COLS * DX + 0.02)), reach > 0 ? 1 : 1e-4, 1);
        m.compose(p, q, s);
        rails.setMatrixAt(r * 2 + j, m);
      }
    }
    frames.instanceMatrix.needsUpdate =
      cells.instanceMatrix.needsUpdate =
      rails.instanceMatrix.needsUpdate =
        true;
    return true;
  };
}
