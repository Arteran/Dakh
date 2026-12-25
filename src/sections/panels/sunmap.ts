import { Matrix4, Mesh, type Object3D, Vector3 } from 'three';
import { sunDirection } from '../../core/daylight';
import { PANEL_GRID as CELL } from '../../model/plan';

/** The same grid is measured on both slopes. */
const { cols: COLS, rows: ROWS } = CELL;
export const CELLS = COLS * ROWS;
/** The part of the day the visitor can move the sun through. */
export const DAY = { from: 8, to: 16, step: 0.25 };
export const STEPS = (DAY.to - DAY.from) / DAY.step + 1;

/** Sample points per cell side, and the height of the glass above the slope. */
const N = 5,
  LIFT = 0.08;

export interface SlopeLight {
  /** Direct sun on every cell at every step, [step * CELLS + cell]: 0 is shade, 1 is the sun shining straight at it. */
  cells: Float32Array;
  /** Cells at least partly covered by the shadow of something else, per step. */
  shaded: Uint8Array;
}

/**
 * Follows the sun over one slope and finds what it shades.
 *
 * The result is the same as shooting a ray from each point of the roof to the sun, but turned around:
 * every triangle above the plane of the slope is projected onto it along the sunlight. Few triangles
 * rise that high, so a whole day takes milliseconds instead of millions of ray tests.
 */
export function measureLight(house: Object3D, frame: Matrix4, skip: Object3D): SlopeLight {
  const origin = new Vector3(0, LIFT, 0).applyMatrix4(frame),
    ex = new Vector3(),
    ey = new Vector3(),
    ez = new Vector3();
  frame.extractBasis(ex, ey, ez);

  // Triangles in the frame of the slope: x along the ridge, y out of the roof, z down
  const tris: number[] = [],
    v = [new Vector3(), new Vector3(), new Vector3()],
    d = new Vector3();
  house.traverse((o) => {
    if (!(o instanceof Mesh) || !o.castShadow || o.parent === skip) return;
    const pos = o.geometry.attributes.position,
      ix = o.geometry.index,
      n = ix ? ix.count : pos.count;
    for (let i = 0; i < n; i += 3) {
      let above = false;
      for (let k = 0; k < 3; k++) {
        d.fromBufferAttribute(pos, ix ? ix.getX(i + k) : i + k)
          .applyMatrix4(o.matrixWorld)
          .sub(origin);
        v[k].set(d.dot(ex), d.dot(ey), d.dot(ez));
        above ||= v[k].y > 0;
      }
      if (above) v.forEach((p) => tris.push(p.x, p.y, p.z));
    }
  });

  const cells = new Float32Array(STEPS * CELLS),
    shaded = new Uint8Array(STEPS);
  const W = COLS * N,
    H = ROWS * N,
    hit = new Uint8Array(W * H),
    count = new Uint8Array(CELLS),
    sun = new Vector3();
  const x0 = (-COLS / 2) * CELL.dx,
    z0 = CELL.top - CELL.dz / 2,
    sx = CELL.dx / N,
    sz = CELL.dz / N;
  for (let s = 0; s < STEPS; s++) {
    sunDirection(DAY.from + s * DAY.step, sun);
    const face = sun.dot(ey);
    if (face <= 0) {
      shaded[s] = CELLS;
      continue;
    } // The sun is behind the slope
    const kx = sun.dot(ex) / face,
      kz = sun.dot(ez) / face;
    hit.fill(0);
    count.fill(0);
    for (let i = 0; i < tris.length; i += 9) {
      const ay = tris[i + 1],
        by = tris[i + 4],
        cy = tris[i + 7];
      // Where the three corners cast their shadow, in samples
      const ax = (tris[i] - ay * kx - x0) / sx - 0.5,
        az = (tris[i + 2] - ay * kz - z0) / sz - 0.5;
      const bx = (tris[i + 3] - by * kx - x0) / sx - 0.5,
        bz = (tris[i + 5] - by * kz - z0) / sz - 0.5;
      const cx = (tris[i + 6] - cy * kx - x0) / sx - 0.5,
        cz = (tris[i + 8] - cy * kz - z0) / sz - 0.5;
      const l = Math.max(0, Math.ceil(Math.min(ax, bx, cx))),
        r = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx)));
      const t = Math.max(0, Math.ceil(Math.min(az, bz, cz))),
        b = Math.min(H - 1, Math.floor(Math.max(az, bz, cz)));
      for (let y = t; y <= b; y++)
        for (let x = l; x <= r; x++) {
          const c = (bx - ax) * (y - az) - (bz - az) * (x - ax),
            a = (cx - bx) * (y - bz) - (cz - bz) * (x - bx),
            e = (ax - cx) * (y - cz) - (az - cz) * (x - cx);
          const sum = a + e + c;
          // Inside the triangle, and at a point of it that is above the slope
          if (
            sum &&
            a * sum >= 0 &&
            e * sum >= 0 &&
            c * sum >= 0 &&
            (a * ay + e * by + c * cy) / sum > 0
          )
            hit[y * W + x] = 1;
        }
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) count[((y / N) | 0) * COLS + ((x / N) | 0)] += hit[y * W + x];
    for (let c = 0; c < CELLS; c++) {
      cells[s * CELLS + c] = face * (1 - count[c] / (N * N));
      if (count[c]) shaded[s]++;
    }
  }
  return { cells, shaded };
}
