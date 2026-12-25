import { BufferAttribute, BufferGeometry, Group, Matrix4, TorusGeometry } from 'three';
import { Batch, ball, block, box, place, random, rod, tube, vary, wall, type Hole } from './geo';
import { fitWindow, tiles } from './home';
import { material, windowGlass, world } from './materials';
import { SITE } from './island';
import { STREET_LAMP } from './plan';

type P = [number, number, number];
const T = 0.05;

/** Triangle or quad seen from outside, for hip roofs. */
function face(...p: P[]) {
  const g = new BufferGeometry(),
    v: number[] = [];
  for (let i = 2; i < p.length; i++) v.push(...p[0], ...p[i - 1], ...p[i]);
  g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3));
  g.computeVertexNormals();
  return g;
}

/** Left on: a low hip-roofed cottage. Right: a tall narrow gabled house with a lean-to. */
export function createNeighbors() {
  const root = new Group(),
    b = new Batch(),
    rnd = random(3);
  const lit = [{ value: 0 }, { value: 0 }];

  {
    // A: two storeys, gable to the south
    const { x, z, w, d } = SITE.a,
      eave = 1.02,
      ridge = 1.5,
      glass = new Batch(),
      base = place([x, 0, z]),
      W = '#c9d5d3';
    const at = (p: P, r?: P) => base.clone().multiply(place(p, r)),
      slope = Math.atan2(ridge - eave, w / 2);
    const gable = (up: [number, number][], holes: Hole[], m: Matrix4) =>
      b.add(wall(up, holes, T), W, m);
    const out: [number, number][] = [
      [-w / 2, 0],
      [w / 2, 0],
      [w / 2, eave],
      [0, ridge],
      [-w / 2, eave],
    ];
    const south: Hole[] = [
      { x: -0.2, y: 0.76, w: 0.2, h: 0.26 },
      { x: 0.2, y: 0.76, w: 0.2, h: 0.26 },
      { x: 0.2, y: 0.32, w: 0.24, h: 0.28 },
      { x: 0, y: 1.2, w: 0.13, h: 0.13, round: true },
    ];
    gable(out, south, at([0, 0, d / 2]));
    gable(out, [{ x: 0, y: 0.76, w: 0.2, h: 0.26 }], at([0, 0, -d / 2], [0, Math.PI, 0]));
    const side: Hole[] = [
        { x: -0.2, y: 0.76, w: 0.18, h: 0.26 },
        { x: 0.2, y: 0.76, w: 0.18, h: 0.26 },
      ],
      box4: [number, number][] = [
        [-d / 2 + T, 0],
        [d / 2 - T, 0],
        [d / 2 - T, eave],
        [-d / 2 + T, eave],
      ];
    [1, -1].forEach((s) => {
      const m = at([(s * w) / 2, 0, 0], [0, (s * Math.PI) / 2, 0]);
      gable(box4, side, m);
      side.forEach((h) =>
        fitWindow(b, glass, m.clone().multiply(place([h.x, h.y, 0])), h.w, h.h, [1, 0]),
      );
    });
    south.slice(0, 3).forEach((h) => fitWindow(b, glass, at([h.x, h.y, d / 2]), h.w, h.h, [1, 0]));
    fitWindow(b, glass, at([0, 0.76, -d / 2], [0, Math.PI, 0]), 0.2, 0.26, [1, 0]);
    glass.add(tube(0.066, 0.01, 18), '#fff', at([0, 1.2, d / 2 - 0.02], [Math.PI / 2, 0, 0]));
    b.add(new TorusGeometry(0.072, 0.013, 6, 24), '#fbf8f1', at([0, 1.2, d / 2]));
    b.add(box(0.012, 0.13, 0.012), '#fbf8f1', at([0, 1.2, d / 2 - 0.008]));
    b.add(block(0.2, 0.44, 0.03, 0.006), '#e8b04a', at([-0.2, 0.25, d / 2 + 0.002]));
    b.add(block(0.25, 0.03, 0.05, 0.006), '#fbf8f1', at([-0.2, 0.485, d / 2 + 0.01]));
    b.add(ball(0.011, 8, 6), '#3a3532', at([-0.13, 0.25, d / 2 + 0.025]));
    b.add(block(0.3, 0.04, 0.14, 0.01), '#a59a8c', at([-0.2, 0.02, d / 2 + 0.08]));
    b.add(block(w + 0.04, 0.05, d + 0.04, 0.01), '#a59a8c', at([0, 0.025, 0]));
    b.add(block(w + 0.012, 0.022, 0.012, 0.004), '#fbf8f1', at([0, 0.545, d / 2 + 0.002]));
    const len = Math.hypot(w / 2, ridge - eave) + 0.12;
    [1, -1].forEach((s) => {
      const m = at([0, ridge + 0.035, 0], [0, (s * Math.PI) / 2, 0]).multiply(
        place([0, 0, 0], [slope, 0, 0]),
      );
      b.add(box(d + 0.16, 0.035, len), '#dcd6ca', m.clone().multiply(place([0, -0.018, len / 2])));
      tiles(b, m.clone().multiply(place([0, 0.001, 0])), d + 0.16, len, '#5f666a', 12, 9, 50 + s);
    });
    b.add(tube(0.034, d + 0.18, 10), '#50575b', at([0, ridge + 0.04, 0], [Math.PI / 2, 0, 0]));
    b.add(block(0.13, 0.34, 0.13, 0.01), '#b9654c', at([0.2, ridge, -0.2]));
    b.add(block(0.16, 0.035, 0.16, 0.008), '#cfc4b4', at([0.2, ridge + 0.17, -0.2]));
    root.add(glass.build(windowGlass(lit[0]), false));
  }
  {
    // B: one storey, hip roof, wide window and a dormer
    const { x, z, w, d } = SITE.b,
      eave = 0.62,
      top = 1.08,
      glass = new Batch(),
      base = place([x, 0, z]),
      W = '#eec98a';
    const at = (p: P, r?: P) => base.clone().multiply(place(p, r));
    const holes: Hole[] = [
        { x: -0.25, y: 0.35, w: 0.26, h: 0.28 },
        { x: 0.29, y: 0.35, w: 0.2, h: 0.28 },
      ],
      side: Hole[] = [{ x: 0, y: 0.35, w: 0.26, h: 0.28 }];
    const long: [number, number][] = [
        [-w / 2, 0],
        [w / 2, 0],
        [w / 2, eave],
        [-w / 2, eave],
      ],
      short: [number, number][] = [
        [-d / 2 + T, 0],
        [d / 2 - T, 0],
        [d / 2 - T, eave],
        [-d / 2 + T, eave],
      ];
    [0, Math.PI].forEach((r) => {
      const m = at([0, 0, (r ? -d : d) / 2], [0, r, 0]);
      b.add(wall(long, holes, T), W, m);
      holes.forEach((h) =>
        fitWindow(b, glass, m.clone().multiply(place([h.x, h.y, 0])), h.w, h.h, [1, 0], '#fbf8f1'),
      );
    });
    [1, -1].forEach((s) => {
      const m = at([(s * w) / 2, 0, 0], [0, (s * Math.PI) / 2, 0]);
      b.add(wall(short, side, T), W, m);
      fitWindow(b, glass, m.clone().multiply(place([0, 0.35, 0])), 0.26, 0.28, [1, 0]);
    });
    b.add(block(0.18, 0.42, 0.03, 0.006), '#7a4b3a', at([0.03, 0.23, d / 2 + 0.002]));
    b.add(ball(0.01, 8, 6), '#e8dcc0', at([0.095, 0.22, d / 2 + 0.022]));
    b.add(block(0.26, 0.04, 0.13, 0.01), '#a59a8c', at([0.03, 0.02, d / 2 + 0.08]));
    b.add(block(w + 0.04, 0.05, d + 0.04, 0.01), '#a59a8c', at([0, 0.025, 0]));
    // Hip roof: solid body, then tiles on the two long slopes and the two hips
    const o = 0.09,
      ax = w / 2 + o,
      az = d / 2 + o,
      rx = ax - az * 0.9,
      y0 = eave - 0.03,
      rise = top - y0;
    const A: P = [-ax, y0, az],
      B: P = [ax, y0, az],
      C: P = [ax, y0, -az],
      D: P = [-ax, y0, -az],
      E: P = [-rx, top, 0],
      F: P = [rx, top, 0],
      brown = '#8a6a55';
    [face(A, B, F, E), face(C, D, E, F), face(B, C, F), face(D, A, E), face(D, C, B, A)].forEach(
      (g) => b.add(g, brown, base.clone()),
    );
    const sl = Math.hypot(az, rise),
      sa = Math.atan2(rise, az),
      hl = Math.hypot(ax - rx, rise),
      ha = Math.atan2(rise, ax - rx);
    [0, Math.PI].forEach((r) =>
      tiles(
        b,
        at([0, top, 0], [0, r, 0]).multiply(place([0, 0, 0], [sa, 0, 0])),
        2 * ax,
        sl,
        '#8f6a52',
        14,
        7,
        60 + r,
        (u, v) => Math.abs(u) < rx + (ax - rx) * (v / sl) - 0.02,
      ),
    );
    [1, -1].forEach((s) =>
      tiles(
        b,
        at([s * rx, top, 0], [0, (s * Math.PI) / 2, 0]).multiply(place([0, 0, 0], [ha, 0, 0])),
        2 * az,
        hl,
        '#8f6a52',
        12,
        7,
        70 + s,
        (u, v) => Math.abs(u) < az * (v / hl) - 0.02,
      ),
    );
    const cap = (p: P, q: P) => {
      const n = 6,
        mix = (t: number): P => [
          p[0] + (q[0] - p[0]) * t,
          p[1] + (q[1] - p[1]) * t + 0.01,
          p[2] + (q[2] - p[2]) * t,
        ];
      for (let i = 0; i < n; i++)
        b.add(
          rod(mix(i / n), mix((i + 1.12) / n), 0.026, 8, 0.032),
          vary('#7d5a45', rnd, 0.03),
          base.clone(),
        );
    };
    cap(E, F);
    cap(E, A);
    cap(E, D);
    cap(F, B);
    cap(F, C);
    b.add(block(2 * ax, 0.03, 0.03, 0.006), '#fbf8f1', at([0, y0 - 0.004, az - 0.012]));
    b.add(block(0.03, 0.03, 2 * az, 0.006), '#fbf8f1', at([ax - 0.012, y0 - 0.004, 0]));
    b.add(block(0.03, 0.03, 2 * az, 0.006), '#fbf8f1', at([-ax + 0.012, y0 - 0.004, 0]));
    // Dormer
    const dz = 0.22;
    b.add(box(0.26, 0.2, 0.3), W, at([-0.02, 0.86, dz]));
    fitWindow(b, glass, at([-0.02, 0.86, dz + 0.17]), 0.17, 0.13, [1, 0], '#fbf8f1', false);
    [1, -1].forEach((s) =>
      b.add(
        block(0.2, 0.022, 0.4, 0.005),
        '#7d5a45',
        at([-0.02 + s * 0.082, 1.0, dz + 0.01], [0, 0, -s * 0.5]),
      ),
    );
    b.add(face([-0.13, 0, 0], [0.13, 0, 0], [0, 0.07, 0]), W, at([-0.02, 0.955, dz + 0.1501]));
    b.add(tube(0.035, 0.3, 10), '#8d8f8e', at([0.3, 1.05, -0.12]));
    b.add(tube(0.05, 0.02, 12), '#6f7170', at([0.3, 1.21, -0.12]));
    root.add(glass.build(windowGlass(lit[1]), false));
  }
  root.add(b.build(material({})));
  const lampMat = material({ emissive: '#ffc37a', emissiveIntensity: 0 }),
    lamp = new Batch();
  lamp.add(
    ball(0.028, 12, 8),
    '#fff3dc',
    place([STREET_LAMP.x - 0.13, STREET_LAMP.y + 0.008, STREET_LAMP.z]),
  );
  root.add(lamp.build(lampMat, false));

  /** Seconds since the power went: the light trembles, comes back, dies. Reversed when power returns. */
  const power = (t: number) =>
    t <= 0
      ? 1
      : t < 0.07
        ? 0.25
        : t < 0.15
          ? 0.95
          : t < 0.2
            ? 0.1
            : t < 0.3
              ? 0.6
              : t < 0.36
                ? 0.05
                : t < 0.42
                  ? 0.3
                  : 0;
  const delay = [0.05, 0.55, 0.85],
    span = 1.35,
    calm = matchMedia('(prefers-reduced-motion: reduce)');
  let clock = -1;
  const level = (i: number) => (calm.matches ? 1 - clock / span : power(clock - delay[i]));
  return {
    root,
    light(neighbors: number, grid: number, dt: number) {
      const goal = (1 - grid) * span;
      if (clock < 0) clock = goal;
      clock = clock < goal ? Math.min(goal, clock + dt) : Math.max(goal, clock - dt);
      const street = neighbors * level(2);
      lit[0].value = neighbors * level(1);
      lit[1].value = neighbors * level(0);
      lampMat.emissiveIntensity = street * 5;
      world.uGrid.value.set(lit[0].value, lit[1].value, street, 0);
    },
  };
}
