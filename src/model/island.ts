import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  TorusGeometry,
  Vector3,
} from 'three';
import { smooth } from '../core/math';
import { Batch, ball, block, box, pebble, place, random, rod, tube, vary, type V3 } from './geo';
import { material } from './materials';
import { HOUSE as H, HX, STREET_LAMP, TREES } from './plan';

const X = 2.6,
  Z = 2.2,
  R = 0.3;
export const SITE = {
  a: { x: 1.8, z: -1.12, w: 0.86, d: 0.92 },
  b: { x: -2.05, z: -0.93, w: 0.92, d: 0.86 },
};

const noise = (x: number, z: number) =>
  Math.sin(x * 3.1 + z * 1.7) * 0.5 +
  Math.sin(x * 7.3 - z * 5.9 + 1.3) * 0.3 +
  Math.sin(x * 15.1 + z * 13.7) * 0.2;
/** Distance to a rectangle, 0 inside. */
const near = (x: number, z: number, cx: number, cz: number, w: number, d: number) =>
  Math.hypot(Math.max(0, Math.abs(x - cx) - w / 2), Math.max(0, Math.abs(z - cz) - d / 2));
const step = (d: number, r: number) => smooth(d / r);
/** Soft contact shade on the lawn where something stands on it. */
function contact(x: number, z: number) {
  let k = 1;
  k *= 0.55 + 0.45 * step(near(x, z, HX, H.ridgeZ, 2, 1.6), 0.34);
  [SITE.a, SITE.b].forEach((s) => {
    k *= 0.6 + 0.4 * step(near(x, z, s.x, s.z, s.w, s.d), 0.26);
  });
  TREES.forEach((t) => {
    k *= 0.72 + 0.28 * step(Math.hypot(x - t.x, z - t.z), 0.32);
  });
  return k;
}
const halfWidth = (z: number, inset: number) => {
  const r = R - inset,
    d = Math.max(0, Math.abs(z) - (Z - inset - r));
  return X - inset - r + Math.sqrt(Math.max(0, r * r - d * d));
};

function grid(points: Vector3[], cols: number, colors: Color[], close = false) {
  const g = new BufferGeometry(),
    idx: number[] = [],
    rows = points.length / cols;
  g.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(points.flatMap((p) => [p.x, p.y, p.z])), 3),
  );
  g.setAttribute(
    'color',
    new BufferAttribute(new Float32Array(colors.flatMap((c) => [c.r, c.g, c.b])), 3),
  );
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < cols - (close ? 0 : 1); c++) {
      const a = r * cols + c,
        b = r * cols + ((c + 1) % cols),
        d = a + cols,
        e = b + cols;
      if (close) idx.push(a, b, d, b, e, d);
      else idx.push(a, d, b, b, d, e);
    }
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const GRASS = new Color('#7fae4f'),
  GRASS_DEEP = new Color('#5d9447'),
  GRASS_WARM = new Color('#a3bd58');
function grassAt(x: number, z: number, out: Color) {
  const n = noise(x, z),
    stripe = Math.sin((x * 0.8 + z * 0.6) * 13) > 0 ? 0.1 : -0.04;
  return out
    .copy(GRASS)
    .lerp(n > 0 ? GRASS_WARM : GRASS_DEEP, Math.abs(n) * 0.55)
    .multiplyScalar((1 + stripe * 0.55) * contact(x, z));
}

/** The piece of land: lawn, a soft grass lip, layers of soil with stones. */
export function land(b: Batch) {
  const pts: Vector3[] = [],
    cols: Color[] = [],
    nx = 150,
    nz = 126;
  for (let j = 0; j <= nz; j++) {
    const z = (j / nz - 0.5) * 2 * (Z - 0.045),
      w = halfWidth(z, 0.045);
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx - 0.5) * 2 * w;
      pts.push(new Vector3(x, 0, z));
      cols.push(grassAt(x, z, new Color()));
    }
  }
  b.add(grid(pts, nx + 1, cols), '#fff');

  // Side: rings from the lawn down to the pointed soil bottom
  const N = 220,
    ring = (
      inset: number,
      y: number,
      rough: number,
      color: (x: number, z: number) => Color,
      wave = 0,
    ) => {
      const p: Vector3[] = [],
        c: Color[] = [],
        r = Math.max(0.05, R - inset * 0.5),
        a = X - inset - r,
        d = Z - inset - r;
      const arc = (Math.PI / 2) * r,
        total = 4 * (a + d) + 4 * arc;
      for (let i = 0; i < N; i++) {
        let s = (i / N) * total,
          x = 0,
          z = 0;
        const sides: [number, number, number, number, number, number][] = [
          [a, d + r, -1, 0, 2 * a, 1],
          [-a - r, d, 0, -1, 2 * d, 2],
          [-a, -d - r, 1, 0, 2 * a, 3],
          [a + r, -d, 0, 1, 2 * d, 4],
        ];
        const centre: [number, number][] = [
          [-a, d],
          [-a, -d],
          [a, -d],
          [a, d],
        ];
        for (let k = 0; k < 4; k++) {
          const [sx, sz, dx, dz, len] = sides[k];
          if (s <= len) {
            x = sx + dx * s;
            z = sz + dz * s;
            break;
          }
          s -= len;
          if (s <= arc) {
            const t = Math.PI / 2 - ((k * Math.PI) / 2) * -1 + s / r;
            x = centre[k][0] + Math.cos(t) * r;
            z = centre[k][1] + Math.sin(t) * r;
            break;
          }
          s -= arc;
        }
        const u = (i / N) * Math.PI * 2,
          wob =
            Math.sin(u * 23) * 0.5 +
            Math.sin(u * 47 + 2) * 0.3 +
            Math.sin(u * 91 + inset * 20) * 0.3,
          out = 1 + (wob * rough) / 2.5;
        p.push(new Vector3(x * out, y + wave * (Math.sin(u * 61) + Math.sin(u * 37 + 1)), z * out));
        c.push(color(x, z));
      }
      return { p, c };
    };
  const lawn = (k: number) => (x: number, z: number) =>
      grassAt(x, z, new Color()).multiplyScalar(k),
    soil = (hex: string) => () => new Color(hex);
  const strip = (...rings: ReturnType<typeof ring>[]) =>
    b.add(
      grid(
        rings.flatMap((r) => r.p),
        N,
        rings.flatMap((r) => r.c),
        true,
      ),
      '#fff',
    );
  strip(
    ring(0.075, -0.002, 0, lawn(1)),
    ring(0.045, -0.0005, 0, lawn(1)),
    ring(0.014, -0.012, 0, lawn(1)),
    ring(0, -0.035, 0, lawn(0.95)),
    ring(0.004, -0.085, 0, lawn(0.78), 0.012),
    ring(0.05, -0.095, 0, lawn(0.5), 0.012),
  );
  strip(
    ring(0.035, -0.06, 0, soil('#5f4230')),
    ring(0.03, -0.13, 0.012, soil('#7d583d')),
    ring(0.045, -0.19, 0.012, soil('#8a6244')),
  );
  strip(
    ring(0.045, -0.19, 0.012, soil('#a57a54')),
    ring(0.09, -0.27, 0.018, soil('#a0744f')),
    ring(0.16, -0.33, 0.02, soil('#8d6446')),
  );
  strip(
    ring(0.16, -0.33, 0.02, soil('#7a5a48')),
    ring(0.36, -0.42, 0.03, soil('#6b4d40')),
    ring(0.9, -0.5, 0.03, soil('#5c4238')),
    ring(1.8, -0.52, 0, soil('#5c4238')),
  );
  const rnd = random(9);
  for (let i = 0; i < 46; i++) {
    const side = rnd() > 0.5,
      s = rnd() > 0.5 ? 1 : -1,
      y = rnd(-0.3, -0.13),
      inset = 0.05 + (y < -0.22 ? 0.05 : 0);
    const at: V3 = side
      ? [s * (X - inset), y, rnd(-1.8, 1.8)]
      : [rnd(-2.2, 2.2), y, s * (Z - inset)];
    b.add(
      pebble(rnd(0.02, 0.055), 1),
      vary('#b7aa9a', rnd, 0.07),
      place(at, [rnd(0, 3), rnd(0, 3), 0], [1, 0.7, 0.8]),
    );
  }
}

/** Path, fence, mailbox, bench, bicycle, street lamp and other things that say someone lives here. */
export function garden(b: Batch) {
  const rnd = random(14);
  // Path: stepping stones, then a paved strip to the gate
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 2; c++) {
      const w = [0.24, 0.17, 0.2, 0.26][r],
        left = c === 0,
        ww = left ? w : 0.42 - w;
      b.add(
        block(ww - 0.012, 0.03, 0.142, 0.012),
        vary('#cbbfae', rnd, 0.06),
        place(
          [HX - 0.21 + (left ? ww / 2 : w + ww / 2), 0.004, 1.655 + r * 0.152],
          [0, rnd(-0.03, 0.03), 0],
        ),
      );
    }
  // Branch of the path to the bench and to the neighbour
  [
    [-0.72, 1.74],
    [-0.94, 1.72],
    [-1.15, 1.76],
  ].forEach(([x, z]) =>
    b.add(
      tube(0.085, 0.02, 9),
      vary('#cbbfae', rnd, 0.06),
      place([x, 0.002, z], [0, rnd(0, 3), 0], [1, 1, 0.85]),
    ),
  );

  // Picket fence with a gate opening at the path
  const white = '#f7f2e8',
    picket = (x: number, z: number, turn: number) => {
      b.add(block(0.04, 0.2, 0.014, 0.005), white, place([x, 0.125, z], [0, turn, 0]));
      b.add(
        box(0.028, 0.028, 0.0138),
        white,
        place([x, 0.225, z], [0, turn, 0]).multiply(place([0, 0, 0], [0, 0, Math.PI / 4])),
      );
    };
  const run = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1),
      n = Math.round(len / 0.078),
      turn = Math.atan2(-(z2 - z1), x2 - x1);
    for (let i = 0; i <= n; i++) picket(x1 + ((x2 - x1) * i) / n, z1 + ((z2 - z1) * i) / n, turn);
    [0.085, 0.175].forEach((y) =>
      b.add(
        box(len, 0.02, 0.012),
        '#e9e2d4',
        place([(x1 + x2) / 2, y, (z1 + z2) / 2], [0, turn, 0]).multiply(place([0, 0, -0.013])),
      ),
    );
  };
  const zf = 2.09,
    xf = 2.49;
  run(-2.3, zf, -0.66, zf);
  run(-0.04, zf, 2.3, zf);
  run(xf, 1.92, xf, 0.42);
  run(-xf, 1.92, -xf, 0.1);
  [
    [-0.64, zf],
    [-0.06, zf],
    [-2.36, zf - 0.03],
    [2.36, zf - 0.03],
    [xf, 0.38],
    [-xf, 0.06],
  ].forEach(([x, z]) => {
    b.add(block(0.05, 0.27, 0.05, 0.008), white, place([x, 0.13, z]));
    b.add(ball(0.028, 10, 8), white, place([x, 0.285, z]));
  });

  // Mailbox
  b.add(rod([0.1, 0, 1.9], [0.1, 0.24, 1.9], 0.012), '#7a5a40');
  b.add(block(0.1, 0.075, 0.15, 0.02), '#d9952f', place([0.1, 0.27, 1.89]));
  b.add(box(0.005, 0.05, 0.016), '#e0452f', place([0.154, 0.31, 1.87]));

  // Bench under the west tree
  const bench = place([-1.5, 0, 1.72], [0, 0.35, 0]),
    wood = '#a8744a',
    part = (g: Parameters<Batch['add']>[0], c: string, p: V3, r?: V3) =>
      b.add(g, c, bench.clone().multiply(place(p, r)));
  for (let i = 0; i < 3; i++) {
    part(block(0.48, 0.014, 0.042, 0.004), wood, [0, 0.14, -0.05 + i * 0.05]);
    part(
      block(0.48, 0.042, 0.012, 0.004),
      wood,
      [0, 0.185 + i * 0.052, -0.088 - i * 0.012],
      [-0.2, 0, 0],
    );
  }
  [-0.19, 0.19].forEach((x) => {
    part(box(0.018, 0.14, 0.02), '#3c4247', [x, 0.07, 0.045]);
    part(box(0.018, 0.33, 0.018), '#3c4247', [x, 0.16, -0.085], [-0.14, 0, 0]);
    part(box(0.018, 0.014, 0.17), '#3c4247', [x, 0.127, -0.02]);
  });

  // Bicycle leaning on the east wall
  const bike = place([0.79, 0, 0.42], [0, Math.PI / 2, 0]).multiply(
      place([0, 0, 0], [-0.16, 0, 0]),
    ),
    red = '#e0563a',
    ink = '#2b2f33';
  const bk = (g: Parameters<Batch['add']>[0], c: string, p: V3 = [0, 0, 0], r?: V3) =>
      b.add(g, c, bike.clone().multiply(place(p, r))),
    wheel = 0.105,
    wx = 0.17;
  [-wx, wx].forEach((x) => {
    bk(new TorusGeometry(wheel, 0.0085, 6, 28), ink, [x, wheel + 0.008, 0]);
    bk(new TorusGeometry(wheel - 0.011, 0.004, 5, 28), '#c8cdd0', [x, wheel + 0.008, 0]);
    for (let i = 0; i < 6; i++)
      bk(box(0.0025, 0.19, 0.0025), '#c8cdd0', [x, wheel + 0.008, 0], [0, 0, (i * Math.PI) / 6]);
    bk(
      new TorusGeometry(wheel + 0.016, 0.006, 4, 12, 1.7),
      red,
      [x, wheel + 0.008, 0],
      [0, 0, 0.75],
    );
  });
  const y0 = wheel + 0.008,
    J: Record<string, V3> = {
      rear: [-wx, y0, 0],
      front: [wx, y0, 0],
      crank: [-0.03, y0 - 0.008, 0],
      seat: [-0.075, y0 + 0.14, 0],
      head: [0.115, y0 + 0.15, 0],
      bar: [0.1, y0 + 0.2, 0],
    };
  (
    [
      ['rear', 'crank'],
      ['rear', 'seat'],
      ['crank', 'seat'],
      ['crank', 'head'],
      ['seat', 'head'],
      ['head', 'front'],
      ['head', 'bar'],
    ] as const
  ).forEach(([a, c]) => bk(rod(J[a], J[c], 0.0075, 7), red));
  bk(block(0.075, 0.018, 0.035, 0.008), '#7a4a2e', [-0.083, y0 + 0.165, 0]);
  bk(rod([0.1, y0 + 0.2, -0.065], [0.1, y0 + 0.2, 0.065], 0.006), ink);
  bk(block(0.075, 0.06, 0.09, 0.008), '#b98a55', [0.165, y0 + 0.175, 0]);
  bk(tube(0.022, 0.012, 12), ink, J.crank, [Math.PI / 2, 0, 0]);

  // Street lamp between the houses
  const L = STREET_LAMP;
  b.add(tube(0.035, 0.05, 10), '#3c4247', place([L.x, 0.025, L.z]));
  b.add(rod([L.x, 0, L.z], [L.x, L.y + 0.06, L.z], 0.013, 8), '#3c4247');
  b.add(rod([L.x, L.y + 0.055, L.z], [L.x - 0.13, L.y + 0.035, L.z], 0.009), '#3c4247');
  b.add(tube(0.05, 0.03, 14, 0.018), '#3c4247', place([L.x - 0.13, L.y + 0.025, L.z]));

  // Behind the house: firewood, rain barrel
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 9; i++)
      b.add(
        tube(0.034, 0.2, 8),
        vary('#b98a5c', rnd, 0.08),
        place(
          [-1.05 + i * 0.066 + (r % 2) * 0.033, 0.04 + r * 0.058, H.z0 - 0.16],
          [Math.PI / 2, 0, 0],
        ),
      );
  [[-1.1], [-0.42]].forEach(([x]) =>
    b.add(box(0.02, 0.3, 0.2), '#7a5a40', place([x, 0.15, H.z0 - 0.16])),
  );
  b.add(tube(0.085, 0.24, 14, 0.09), '#4c7a86', place([H.x0 - 0.12, 0.12, 0.98]));
  [0.06, 0.18].forEach((y) =>
    b.add(tube(0.092, 0.014, 14), '#3c5f69', place([H.x0 - 0.12, y, 0.98])),
  );
  b.add(tube(0.075, 0.004, 14), '#9fc3cc', place([H.x0 - 0.12, 0.243, 0.98]));
}

/** Grass tufts and small daisies, thicker by the fence, trunks and walls. One draw call. */
export function createGrass() {
  const rnd = random(33),
    blades = new BufferGeometry(),
    pos: number[] = [],
    nor: number[] = [];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05,
      r = 0.012,
      lean = 0.02 + (i % 3) * 0.008,
      h = 0.05 + (i % 3) * 0.016,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      w = 0.007;
    pos.push(
      x - Math.sin(a) * w,
      0,
      z + Math.cos(a) * w,
      x + Math.sin(a) * w,
      0,
      z - Math.cos(a) * w,
      x + Math.cos(a) * lean,
      h,
      z + Math.sin(a) * lean,
    );
    for (let k = 0; k < 3; k++) nor.push(Math.cos(a) * 0.25, 0.97, Math.sin(a) * 0.25);
  }
  blades.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  blades.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  const spots: [number, number, number][] = [];
  const free = (x: number, z: number) =>
    near(x, z, HX, H.ridgeZ, 2.06, 1.66) > 0.015 &&
    [SITE.a, SITE.b].every((s) => near(x, z, s.x, s.z, s.w, s.d) > 0.02) &&
    near(x, z, HX, 1.8, 0.62, 1.1) > 0 &&
    !(z > 1.1 && z < 1.4 && x > -1.38 && x < 0.68) &&
    Math.abs(x) < halfWidth(z, 0.04) &&
    Math.abs(z) < Z - 0.04;
  let guard = 0;
  while (spots.length < 2600 && guard++ < 60000) {
    const x = rnd(-X, X),
      z = rnd(-Z, Z);
    if (!free(x, z)) continue;
    const edge = Math.min(X - Math.abs(x), Z - Math.abs(z)),
      tree = Math.min(...TREES.map((t) => Math.hypot(x - t.x, z - t.z))),
      house = near(x, z, HX, H.ridgeZ, 2, 1.6);
    const want =
      0.1 +
      0.9 * Math.exp(-edge * 9) +
      0.8 * Math.exp(-tree * 7) +
      0.45 * Math.exp(-house * 14) +
      (noise(x * 1.4, z * 1.4) > 0.35 ? 0.35 : 0);
    if (rnd() < want) spots.push([x, z, rnd(0.55, 1.0) + 0.35 * Math.min(1, want - 0.1)]);
  }
  const g = new Batch();
  g.add(blades, '#fff');
  const mat = material({}, { leaf: true, sway: true }),
    mesh = new InstancedMesh(g.build(mat).geometry, mat, spots.length),
    m = new Matrix4(),
    q = new Quaternion(),
    c = new Color();
  spots.forEach(([x, z, s], i) => {
    q.setFromEuler(new Euler(0, rnd(0, 6.28), 0));
    mesh.setMatrixAt(
      i,
      m.compose(new Vector3(x, -0.002, z), q, new Vector3(s, s * rnd(0.75, 1.1), s)),
    );
    mesh.setColorAt(i, grassAt(x, z, c).multiplyScalar(rnd(0.92, 1.28)));
  });
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  return mesh;
}
