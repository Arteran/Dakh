import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Group,
  Matrix4,
  TorusGeometry,
} from 'three';
import { Batch, ball, block, box, type Hole, place, random, rod, tube, vary, wall } from './geo';
import { material, windowGlass, world } from './materials';
import {
  DOOR,
  EAST_WINDOWS,
  FRONT_WINDOWS,
  HOUSE as H,
  HX,
  KITCHEN_WINDOW,
  SLOPE,
  WEST_WINDOWS,
  WINDOW,
} from './plan';

const PLASTER = '#f1e8d8',
  TRIM = '#fbf8f1',
  STONE = '#a59a8c',
  CLAY = '#a45f4a',
  WOOD = '#8a5f3e';

/** One curved clay tile. Its lower edge is raised over the next course, which gives the roof its rhythm. */
function tile(w: number, len: number) {
  const seg = 6,
    pos: number[] = [],
    idx: number[] = [];
  const y = (u: number) => 0.026 * Math.pow(Math.sin(Math.PI * u), 0.8);
  for (const [z, up] of [
    [0, 0],
    [len * 1.06, 0.015],
  ])
    for (let i = 0; i <= seg; i++) pos.push((i / seg - 0.5) * w, y(i / seg) + up, z);
  for (let i = 0; i < seg; i++) {
    const a = i,
      b = i + 1,
      c = a + seg + 1,
      d = b + seg + 1;
    idx.push(a, c, b, b, c, d);
  }
  const lip = pos.length / 3;
  for (const down of [0, 0.02])
    for (let i = 0; i <= seg; i++)
      pos.push((i / seg - 0.5) * w, y(i / seg) + 0.015 - down, len * 1.06);
  for (let i = 0; i < seg; i++) {
    const a = lip + i,
      b = a + 1,
      c = a + seg + 1,
      d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Reverses a surface so that it is seen from the other side. */
function turnInside(g: BufferGeometry) {
  const ix = g.index!;
  for (let i = 0; i < ix.count; i += 3) {
    const a = ix.getX(i);
    ix.setX(i, ix.getX(i + 2));
    ix.setX(i + 2, a);
  }
  g.computeVertexNormals();
  return g;
}

/** Fills a slope with tiles. Local x runs along the ridge, z down the slope, y out of the roof. */
export function tiles(
  b: Batch,
  m: Matrix4,
  width: number,
  length: number,
  color: string,
  cols: number,
  rows: number,
  seed: number,
  inside: (x: number, z: number) => boolean = () => true,
) {
  const rnd = random(seed),
    w = width / cols,
    len = length / rows,
    one = tile(w, len);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const x = (c + 0.5) * w - width / 2;
      if (!inside(x, (r + 0.5) * len)) continue;
      b.add(
        one.clone(),
        vary(color, rnd, rnd() > 0.88 ? 0.09 : 0.035),
        m.clone().multiply(place([x, 0, r * len])),
      );
    }
}

/** Frame, bars, sill and glass around a hole. m puts the hole centre on the outer wall face, looking along +z. */
export function fitWindow(
  frame: Batch,
  glass: Batch,
  m: Matrix4,
  w: number,
  h: number,
  bars: [number, number] = [1, 1],
  color = TRIM,
  sill = true,
) {
  const at = (g: BufferGeometry, x: number, y: number, z: number) =>
    frame.add(g, color, m.clone().multiply(place([x, y, z])));
  const t = 0.034,
    d = 0.094;
  at(block(w + t, t, d, 0.006), 0, h / 2, -0.03);
  at(block(w + t, t, d, 0.006), 0, -h / 2, -0.03);
  at(block(t, h + t, d, 0.006), -w / 2, 0, -0.03);
  at(block(t, h + t, d, 0.006), w / 2, 0, -0.03);
  for (let i = 1; i <= bars[0]; i++)
    at(box(0.017, h, 0.034), (i / (bars[0] + 1) - 0.5) * w, 0, -0.03);
  for (let i = 1; i <= bars[1]; i++)
    at(box(w, 0.017, 0.034), 0, (0.5 - i / (bars[1] + 2)) * h, -0.03);
  if (sill) at(block(w + 0.1, 0.026, 0.085, 0.008), 0, -h / 2 - 0.025, 0.022);
  glass.add(box(w, h, 0.012), '#fff', m.clone().multiply(place([0, 0, -0.032])));
}

/** The visitor's house: shell, roof with a lifting south slope, and a front wall that slides into the ground. */
export function createHome() {
  const root = new Group(),
    rnd = random(7);
  const matte = material({}),
    shell = new Batch(),
    glass = new Batch();
  const T = H.wall,
    W = H.x1 - H.x0,
    front = H.z1,
    back = H.z0;

  // Gable walls. Outline is z,y; the outer face looks east or west.
  const tan = Math.tan(SLOPE),
    under = (z: number) => H.ridgeY - 0.045 - Math.abs(z - H.ridgeZ) * tan;
  const gable: [number, number][] = [
    [back, 0],
    [front, 0],
    [front, under(front)],
    [H.ridgeZ, H.ridgeY - 0.045],
    [back, under(back)],
  ];
  const attic: Hole = { x: H.ridgeZ, y: 1.4, w: 0.24, h: 0.24, round: true };
  const flip = (o: [number, number][]) => o.map(([z, y]) => [-z, y] as [number, number]).reverse();
  shell.add(
    wall(
      flip(gable),
      [
        ...EAST_WINDOWS.map((w) => ({ x: -w.z, y: WINDOW.y, w: w.w, h: WINDOW.h })),
        { ...attic, x: -attic.x },
      ],
      T,
    ),
    PLASTER,
    place([H.x1, 0, 0], [0, Math.PI / 2, 0]),
  );
  shell.add(
    wall(
      gable,
      [...WEST_WINDOWS.map((w) => ({ x: w.z, y: WINDOW.y, w: w.w, h: WINDOW.h })), attic],
      T,
    ),
    PLASTER,
    place([H.x0, 0, 0], [0, -Math.PI / 2, 0]),
  );
  EAST_WINDOWS.forEach((w) =>
    fitWindow(shell, glass, place([H.x1, WINDOW.y, w.z], [0, Math.PI / 2, 0]), w.w, WINDOW.h),
  );
  WEST_WINDOWS.forEach((w) =>
    fitWindow(shell, glass, place([H.x0, WINDOW.y, w.z], [0, -Math.PI / 2, 0]), w.w, WINDOW.h),
  );
  [
    [H.x1, 1],
    [H.x0, -1],
  ].forEach(([x, s]) => {
    const m = place([x, attic.y, attic.x], [0, (s * Math.PI) / 2, 0]);
    shell.add(
      new TorusGeometry(0.126, 0.019, 8, 36),
      TRIM,
      m.clone().multiply(place([0, 0, -0.002], [0, 0, 0], [1, 1, 1.3])),
    );
    shell.add(box(0.014, 0.24, 0.02), TRIM, m.clone().multiply(place([0, 0, -0.02])));
    shell.add(box(0.24, 0.014, 0.02), TRIM, m.clone().multiply(place([0, 0, -0.02])));
    glass.add(
      new CylinderGeometry(0.122, 0.122, 0.01, 24),
      '#fff',
      m.clone().multiply(place([0, 0, -0.03], [Math.PI / 2, 0, 0])),
    );
  });

  // North wall with the kitchen window
  const north: Hole[] = [{ ...KITCHEN_WINDOW, x: -KITCHEN_WINDOW.x }];
  shell.add(
    wall(
      [
        [-H.x1 + T, 0],
        [-H.x0 - T, 0],
        [-H.x0 - T, H.eave - 0.02],
        [-H.x1 + T, H.eave - 0.02],
      ],
      north,
      T,
    ),
    PLASTER,
    place([0, 0, back], [0, Math.PI, 0]),
  );
  fitWindow(
    shell,
    glass,
    place([KITCHEN_WINDOW.x, KITCHEN_WINDOW.y, back], [0, Math.PI, 0]),
    KITCHEN_WINDOW.w,
    KITCHEN_WINDOW.h,
    [1, 0],
  );

  // Plinth, corner boards. They stay when the front wall goes down.
  const plinth = (w: number, d: number, x: number, z: number) =>
    shell.add(block(w, 0.075, d, 0.01), STONE, place([x, 0.032, z]));
  plinth(W + 0.05, 0.04, HX, front + 0.006);
  plinth(W + 0.05, 0.04, HX, back - 0.006);
  plinth(0.04, 1.6, H.x1 + 0.006, H.ridgeZ);
  plinth(0.04, 1.6, H.x0 - 0.006, H.ridgeZ);
  [H.x0, H.x1].forEach((x) => {
    const s = x === H.x0 ? 1 : -1;
    shell.add(block(0.085, 1.0, 0.085, 0.01), TRIM, place([x + s * 0.03, 0.55, front - 0.03]));
    shell.add(block(0.085, 1.0, 0.085, 0.01), TRIM, place([x + s * 0.03, 0.55, back + 0.03]));
  });

  // Porch
  shell.add(block(0.62, 0.06, 0.3, 0.012), '#b9ada0', place([HX, 0.03, front + 0.17]));
  shell.add(block(0.5, 0.03, 0.12, 0.01), '#a99c8e', place([HX, 0.015, front + 0.37]));
  shell.add(block(0.26, 0.012, 0.13, 0.004), '#7c6a50', place([HX, 0.064, front + 0.14]));

  // Downpipes
  [
    [H.x1 + 0.035, front - 0.1],
    [H.x0 - 0.035, front - 0.1],
  ].forEach(([x, z]) => {
    shell.add(rod([x, 0.05, z], [x, 0.92, z], 0.018, 8), '#8d8f8e');
    shell.add(rod([x, 0.92, z], [x, 0.985, z + 0.12], 0.018, 8), '#8d8f8e');
    [0.3, 0.75].forEach((y) => shell.add(tube(0.024, 0.02, 8), '#767877', place([x, y, z])));
  });

  // North slope, ridge, chimney
  const slopeSize = { w: W + 0.34, len: 1.32 };
  const slope = (b: Batch, m: Matrix4, seed: number) => {
    const add = (
      g: BufferGeometry,
      color: string,
      pos: [number, number, number],
      rot?: [number, number, number],
    ) => b.add(g, color, m.clone().multiply(place(pos, rot)));
    add(box(slopeSize.w - 0.03, 0.045, slopeSize.len), '#b98f63', [0, -0.024, slopeSize.len / 2]);
    [-1, 1].forEach((s) =>
      add(block(0.032, 0.095, slopeSize.len + 0.02, 0.008), TRIM, [
        s * (slopeSize.w / 2 - 0.004),
        -0.012,
        slopeSize.len / 2 + 0.005,
      ]),
    );
    for (let i = 0; i < 9; i++)
      add(box(0.035, 0.03, 0.16), WOOD, [
        (i / 8 - 0.5) * (slopeSize.w - 0.2),
        -0.06,
        slopeSize.len - 0.09,
      ]);
    tiles(
      b,
      m.clone().multiply(place([0, 0.002, 0.01])),
      slopeSize.w - 0.03,
      slopeSize.len - 0.01,
      CLAY,
      20,
      12,
      seed,
    );
    // Gutter: an open half pipe under the last course
    const trough = (r: number) =>
        new CylinderGeometry(r, r, slopeSize.w + 0.02, 10, 1, true, 0, Math.PI),
      turn: [number, number, number] = [-SLOPE, 0, -Math.PI / 2];
    add(trough(0.034), '#9a9c9a', [0, -0.03, slopeSize.len + 0.04], turn);
    add(turnInside(trough(0.029)), '#7d807e', [0, -0.03, slopeSize.len + 0.04], turn);
  };
  slope(
    shell,
    place([HX, H.ridgeY, H.ridgeZ], [0, Math.PI, 0]).multiply(place([0, 0, 0], [SLOPE, 0, 0])),
    31,
  );
  for (let i = 0; i < 11; i++) {
    const len = slopeSize.w / 11;
    shell.add(
      tube(0.058, len * 1.12, 12, 0.05),
      vary('#955543', rnd, 0.03),
      place([HX + (i - 5) * len, H.ridgeY - 0.004, H.ridgeZ], [0, 0, Math.PI / 2]),
    );
  }

  const cx = 0.27,
    cz = -0.07;
  for (let r = 0; r < 12; r++)
    for (let side = 0; side < 4; side++)
      for (let k = 0; k < 2; k++) {
        // Long and short brick swap places on every course
        const long = (k + r) % 2 === 0,
          w = long ? 0.135 : 0.08,
          x = (k ? 1 : -1) * (long ? 0.05 : 0.078);
        shell.add(
          block(w, 0.05, 0.04, 0.006),
          vary('#a8583f', rnd, 0.06),
          place([cx, 1.4 + r * 0.056, cz], [0, (side * Math.PI) / 2, 0]).multiply(
            place([x, 0, 0.097]),
          ),
        );
      }
  shell.add(box(0.215, 0.76, 0.215), '#c9b7a4', place([cx, 1.68, cz]));
  shell.add(block(0.3, 0.05, 0.3, 0.012), '#cfc4b4', place([cx, 2.075, cz]));
  shell.add(block(0.25, 0.03, 0.25, 0.008), '#bdb1a1', place([cx, 2.11, cz]));
  shell.add(tube(0.055, 0.12, 12, 0.045), '#a4533a', place([cx, 2.17, cz]));
  shell.add(tube(0.036, 0.01, 12), '#2a2220', place([cx, 2.232, cz]));
  shell.add(block(0.29, 0.03, 0.33, 0.006), '#8d8f8e', place([cx, 1.485, cz], [-SLOPE, 0, 0]));

  // South slope: its own group, hinged on the ridge
  const lid = new Group();
  lid.position.set(HX, H.ridgeY, H.ridgeZ);
  lid.rotation.x = SLOPE;
  const lidBatch = new Batch();
  slope(lidBatch, new Matrix4(), 12);
  lid.add(lidBatch.build(matte));
  root.add(lid);

  // Front wall
  const wallGroup = new Group(),
    fw = new Batch(),
    fg = new Batch(),
    sinkMatte = material({}, { sink: true });
  const holes: Hole[] = FRONT_WINDOWS.map((w) => ({ x: w.x, y: WINDOW.y, w: w.w, h: WINDOW.h }));
  const doorH = DOOR.top - H.floor;
  holes.push({ x: DOOR.x, y: H.floor + doorH / 2, w: DOOR.w, h: doorH });
  fw.add(
    wall(
      [
        [H.x0 + T, 0],
        [H.x1 - T, 0],
        [H.x1 - T, H.eave - 0.02],
        [H.x0 + T, H.eave - 0.02],
      ],
      holes,
      T,
    ),
    PLASTER,
  );
  FRONT_WINDOWS.forEach((w) => {
    fitWindow(fw, fg, place([w.x, WINDOW.y, 0]), w.w, WINDOW.h);
    // Shutters
    [-1, 1].forEach((s) => {
      const x = w.x + s * (w.w / 2 + 0.082);
      fw.add(block(0.105, WINDOW.h + 0.02, 0.022, 0.006), '#3f6f6a', place([x, WINDOW.y, 0.012]));
      for (let i = 0; i < 7; i++)
        fw.add(
          box(0.08, 0.03, 0.01),
          '#4d807a',
          place([x, WINDOW.y + (i - 3) * 0.056, 0.024], [-0.35, 0, 0]),
        );
    });
  });
  const dy = H.floor + doorH / 2;
  [-1, 1].forEach((s) =>
    fw.add(
      block(0.05, doorH + 0.03, 0.1, 0.008),
      TRIM,
      place([DOOR.x + s * (DOOR.w / 2 + 0.008), dy, -0.025]),
    ),
  );
  fw.add(block(DOOR.w + 0.12, 0.05, 0.11, 0.008), TRIM, place([DOOR.x, DOOR.top + 0.008, -0.022]));
  fw.add(box(DOOR.w, doorH, 0.03), '#d9952f', place([DOOR.x, dy, -0.03]));
  [
    [-0.078, -0.2],
    [0.078, -0.2],
  ].forEach(([x, y]) =>
    fw.add(block(0.125, 0.2, 0.014, 0.006), '#e7a840', place([DOOR.x + x, dy + y, -0.013])),
  );
  [
    [-0.078, 0.02],
    [0.078, 0.02],
  ].forEach(([x, y]) =>
    fw.add(block(0.125, 0.16, 0.014, 0.006), '#e7a840', place([DOOR.x + x, dy + y, -0.013])),
  );
  fg.add(box(0.26, 0.15, 0.012), '#fff', place([DOOR.x, dy + 0.22, -0.012]));
  fw.add(box(0.012, 0.15, 0.02), '#e7a840', place([DOOR.x, dy + 0.22, -0.01]));
  fw.add(ball(0.014, 10, 8), '#3a3532', place([DOOR.x + 0.145, dy - 0.075, 0.008]));
  fw.add(block(0.02, 0.07, 0.008, 0.003), '#3a3532', place([DOOR.x + 0.145, dy - 0.08, -0.012]));
  // Porch lantern and house number
  fw.add(box(0.03, 0.075, 0.03), '#2e2f33', place([DOOR.x + 0.255, 0.8, 0.02]));
  fw.add(box(0.075, 0.075, 0.006), '#35506a', place([DOOR.x - 0.262, 0.8, 0.004]));
  const lantern = new Batch();
  lantern.add(box(0.034, 0.05, 0.034), '#ffe2ae', place([DOOR.x + 0.255, 0.8, 0.022]));
  const bulb = material({ emissive: '#ffb45a', emissiveIntensity: 0 }, { sink: true });
  wallGroup.position.z = front;
  wallGroup.add(
    fw.build(sinkMatte),
    fg.build(windowGlass(world.uHome, true, true), false),
    lantern.build(bulb, false),
  );
  root.add(wallGroup);

  root.add(shell.build(matte), glass.build(windowGlass(world.uHome, true), false));
  return { root, lid, wallGroup, bulb, matte };
}
