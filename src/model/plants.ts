import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  IcosahedronGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { clamp01 } from '../core/math';
import { Batch, pebble, place, random, rod, vary, type V3 } from './geo';
import { material } from './materials';
import { TREES } from './plan';

interface Puff {
  at: V3;
  r: number;
  squash?: number;
}
const UP = new Vector3(0, 1, 0);

/**
 * A crown: dark core shapes dressed in hundreds of small folded leaves.
 * Leaf normals point out of the crown, so the light rolls over it as over one soft volume.
 */
export function foliage(
  puffs: Puff[],
  leaves: number,
  size: number,
  dark: string,
  light: string,
  seed: number,
) {
  const rnd = random(seed),
    pos: number[] = [],
    nor: number[] = [],
    col: number[] = [];
  const A = new Color(dark),
    B = new Color(light),
    c = new Color(),
    lo = Math.min(...puffs.map((p) => p.at[1] - p.r)),
    hi = Math.max(...puffs.map((p) => p.at[1] + p.r));
  const mid = puffs
    .reduce((v, p) => v.add(new Vector3(...p.at)), new Vector3())
    .divideScalar(puffs.length);
  const n = new Vector3(),
    side = new Vector3(),
    along = new Vector3(),
    p = new Vector3(),
    q = new Quaternion(),
    soft = new Vector3();
  const push = (v: Vector3, bright: number) => {
    pos.push(v.x, v.y, v.z);
    nor.push(soft.x, soft.y, soft.z);
    c.lerpColors(A, B, clamp01(bright));
    col.push(c.r, c.g, c.b);
  };
  puffs.forEach((f) => {
    const core = new IcosahedronGeometry(f.r * 0.86, 2),
      a = core.attributes.position;
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i);
      soft.copy(p).normalize();
      p.y *= f.squash ?? 1;
      p.add(n.set(...f.at));
      push(p, ((p.y - lo) / (hi - lo)) * 0.3);
    }
  });
  const area = puffs.reduce((s, f) => s + f.r * f.r, 0);
  puffs.forEach((f) => {
    for (let i = 0; i < (leaves * f.r * f.r) / area; i++) {
      const y = rnd(-0.75, 1),
        a = rnd(0, Math.PI * 2),
        r = Math.sqrt(1 - y * y);
      n.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const shell = f.r * rnd(0.84, 1.07);
      p.set(n.x * shell, n.y * shell * (f.squash ?? 1), n.z * shell).add(along.set(...f.at));
      soft
        .copy(n)
        .multiplyScalar(0.65)
        .add(along.copy(p).sub(mid).normalize().multiplyScalar(0.35))
        .normalize();
      side
        .crossVectors(n, Math.abs(n.y) > 0.95 ? new Vector3(1, 0, 0) : UP)
        .normalize()
        .applyQuaternion(q.setFromAxisAngle(n, rnd(0, Math.PI * 2)));
      along.crossVectors(n, side).addScaledVector(n, rnd(0.1, 0.8)).normalize();
      const L = size * rnd(0.7, 1.25),
        w = L * 0.36,
        bright = ((p.y - lo) / (hi - lo)) * 0.62 + rnd(-0.06, 0.4);
      const tip = p.clone().addScaledVector(along, L),
        l = p
          .clone()
          .addScaledVector(along, L * 0.45)
          .addScaledVector(side, w),
        rr = p
          .clone()
          .addScaledVector(along, L * 0.45)
          .addScaledVector(side, -w);
      [p, l, tip, p, tip, rr].forEach((v) => push(v, bright));
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  return g;
}

/** Trees sway as whole crowns around the trunk; bushes and the hedge are one still mesh. */
export function createPlants(wood: Batch) {
  const root = new Group(),
    leaf = material({ roughness: 0.8 }, { leaf: true }),
    rnd = random(5);
  const crowns: { g: Group; phase: number; amount: number }[] = [];
  const shapes: { puffs: Puff[]; colors: [string, string]; leaves: number; trunk: number }[] = [
    {
      trunk: 0.62,
      leaves: 5000,
      colors: ['#2f5a34', '#93bb52'],
      puffs: [
        { at: [0, 1.0, 0], r: 0.36 },
        { at: [0.24, 0.84, 0.12], r: 0.27 },
        { at: [-0.25, 0.86, 0.06], r: 0.26 },
        { at: [0.05, 0.8, -0.24], r: 0.27 },
        { at: [-0.04, 0.78, 0.25], r: 0.24 },
        { at: [0.08, 1.24, 0.02], r: 0.24 },
      ],
    },
    {
      trunk: 0.55,
      leaves: 3600,
      colors: ['#4c6b2c', '#c4c857'],
      puffs: [
        { at: [0, 0.86, 0], r: 0.32 },
        { at: [0.2, 0.74, 0.1], r: 0.24 },
        { at: [-0.19, 0.76, -0.08], r: 0.25 },
        { at: [-0.02, 1.1, 0.03], r: 0.24 },
        { at: [0, 0.7, 0.22], r: 0.2 },
      ],
    },
    {
      trunk: 0.5,
      leaves: 3000,
      colors: ['#22483a', '#5f9a5a'],
      puffs: [
        { at: [0, 0.55, 0], r: 0.24, squash: 1.2 },
        { at: [0, 0.86, 0], r: 0.24, squash: 1.35 },
        { at: [0, 1.2, 0], r: 0.19, squash: 1.5 },
        { at: [0, 1.5, 0], r: 0.12, squash: 1.7 },
      ],
    },
    {
      trunk: 0.5,
      leaves: 2800,
      colors: ['#35603a', '#86ad4e'],
      puffs: [
        { at: [0, 0.85, 0], r: 0.32 },
        { at: [0.2, 0.7, 0], r: 0.24 },
        { at: [-0.2, 0.72, 0.05], r: 0.24 },
        { at: [0, 1.08, 0], r: 0.22 },
      ],
    },
  ];
  TREES.forEach((t, i) => {
    const s = shapes[i],
      at = (x: number, y: number, z: number): V3 => [t.x + x * t.s, y * t.s, t.z + z * t.s],
      bark = '#6f4c35';
    wood.add(rod(at(0, -0.02, 0), at(0.012, s.trunk, 0), 0.05 * t.s, 8), bark);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.256 + i;
      wood.add(
        rod(
          at(0.01, s.trunk * (0.62 + k * 0.05), 0),
          at(Math.cos(a) * 0.22, s.trunk + 0.22, Math.sin(a) * 0.22),
          0.02 * t.s,
          5,
        ),
        bark,
      );
      wood.add(
        rod(at(Math.cos(a) * 0.1, -0.012, Math.sin(a) * 0.1), at(0, 0.12, 0), 0.022 * t.s, 5),
        bark,
      );
    }
    const b = new Batch();
    b.add(foliage(s.puffs, s.leaves, 0.058, s.colors[0], s.colors[1], 40 + i), '#fff');
    // Apples on the big tree
    if (i === 0)
      for (let k = 0; k < 11; k++) {
        const a = rnd(0, 6.28),
          f = s.puffs[1 + (k % 4)];
        b.add(
          pebble(0.026, 1),
          k % 3 ? '#d8432f' : '#e8803a',
          place([
            f.at[0] + Math.cos(a) * f.r * 0.8,
            f.at[1] - f.r * 0.55,
            f.at[2] + Math.sin(a) * f.r * 0.8,
          ]),
        );
      }
    const g = new Group();
    g.position.set(t.x, 0, t.z);
    g.scale.setScalar(t.s);
    g.add(b.build(leaf));
    root.add(g);
    crowns.push({ g, phase: i * 1.9, amount: i === 2 ? 0.012 : 0.017 });
  });

  const bushes = new Batch();
  const bush = (
    x: number,
    z: number,
    r: number,
    dark: string,
    light: string,
    seed: number,
    flowers?: string,
  ) => {
    const puffs: Puff[] = [
      { at: [0, r * 0.72, 0], r },
      { at: [r * 0.75, r * 0.5, r * 0.2], r: r * 0.72 },
      { at: [-r * 0.7, r * 0.52, -r * 0.1], r: r * 0.74 },
    ];
    bushes.add(foliage(puffs, 520, 0.042, dark, light, seed), '#fff', place([x, 0, z]));
    if (flowers)
      for (let k = 0; k < 16; k++) {
        const a = rnd(0, 6.28),
          f = puffs[k % 3],
          y = rnd(0.25, 0.95),
          c = Math.sqrt(1 - y * y);
        bushes.add(
          pebble(0.02, 0),
          flowers,
          place([
            x + f.at[0] + Math.cos(a) * c * f.r * 1.04,
            f.at[1] + y * f.r * 1.04,
            z + f.at[2] + Math.sin(a) * c * f.r * 1.04,
          ]),
        );
      }
  };
  bush(0.93, 0.98, 0.13, '#33613a', '#79ab58', 60, '#f4a6b8');
  bush(-1.66, 0.62, 0.13, '#33613a', '#8ab558', 61, '#fbf3e4');
  bush(2.28, 1.86, 0.13, '#2f5a3c', '#6fa35a', 62);
  bush(-2.36, 0.12, 0.12, '#3b6636', '#93b556', 63);
  bush(1.22, -1.86, 0.13, '#33613a', '#79ab58', 64);
  bush(2.36, -0.42, 0.1, '#33613a', '#79ab58', 65);
  bush(-1.2, -1.96, 0.13, '#2f5a3c', '#6fa35a', 66);
  root.add(bushes.build(leaf));

  return {
    root,
    sway(time: number) {
      crowns.forEach(({ g, phase, amount }) => {
        g.rotation.z =
          amount * (Math.sin(time * 0.9 + phase) + 0.35 * Math.sin(time * 2.3 + phase));
        g.rotation.x = amount * 0.6 * Math.sin(time * 0.7 + phase * 2);
      });
    },
  };
}

/** Flower beds under the front windows. */
export function flowers(b: Batch, soil: string) {
  const rnd = random(77),
    petals = ['#ffc42e', '#fbf6ea', '#f0714f', '#b98ad6', '#ff9fb0'];
  [
    [-1.33, -0.74],
    [0.04, 0.63],
  ].forEach(([a, c]) => {
    const w = c - a,
      z = 1.29;
    for (let i = 0; i < 9; i++)
      b.add(
        pebble(rnd(0.028, 0.038), 1),
        vary('#b9ada0', rnd, 0.05),
        place([a + (i / 8) * w, 0.012, z + 0.085], [0, rnd(0, 3), 0], [1.2, 0.75, 0.9]),
      );
    b.add(pebble(1, 2), soil, place([(a + c) / 2, 0, z - 0.02], [0, 0, 0], [w / 2, 0.03, 0.095]));
    for (let i = 0; i < 20; i++) {
      const x = a + 0.03 + rnd() * (w - 0.06),
        zz = z - 0.08 + rnd() * 0.12,
        h = rnd(0.07, 0.135),
        color = petals[Math.floor(rnd(0, 5))];
      b.add(rod([x, 0.01, zz], [x + rnd(-0.012, 0.012), h, zz], 0.0035, 4), '#4e8542');
      for (let k = 0; k < 2; k++)
        b.add(
          pebble(0.02, 0),
          '#5d9a4c',
          place([x + rnd(-0.015, 0.015), h * 0.4, zz], [0, rnd(0, 3), 0.5], [1.2, 0.3, 0.5]),
        );
      for (let k = 0; k < 5; k++) {
        const t = (k / 5) * 6.283;
        b.add(
          pebble(0.011, 0),
          vary(color, rnd, 0.04),
          place(
            [x + Math.cos(t) * 0.011, h, zz + Math.sin(t) * 0.011],
            [0, -t, 0],
            [1.1, 0.6, 0.8],
          ),
        );
      }
      b.add(
        pebble(0.007, 0),
        color === '#ffc42e' ? '#8a5a2a' : '#ffd45c',
        place([x, h + 0.005, zz]),
      );
    }
  });
}
