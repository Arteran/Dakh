import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';
import { clamp01 } from '../core/math';
import { Batch, ball, block, box, pebble, place, random, rod, tube, vary, wall } from './geo';
import { material } from './materials';
import { HOUSE as H, HX, KITCHEN_WINDOW, LAMP } from './plan';

/** Battery charge over the day, 0..1: the sun fills it, the evening uses it. */
export function batteryCharge(hour: number) {
  const day = clamp01((hour - 7) / 9),
    night = clamp01((hour - 19) / 11);
  return 0.18 + 0.8 * day * (2 - day) - 0.62 * night;
}

export function createInterior() {
  const root = new Group(),
    b = new Batch(),
    rnd = random(21),
    F = H.floor,
    back = H.z0 + H.wall;
  const put = (
    g: Parameters<Batch['add']>[0],
    color: Parameters<Batch['add']>[1],
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => b.add(g, color, place([x, y, z], [rx, ry, rz]));

  // Oak boards with staggered joints
  const x0 = H.x0 + H.wall,
    x1 = H.x1 - H.wall,
    z1 = H.z1 - 0.005,
    rows = 13,
    d = (z1 - back) / rows;
  b.add(box(x1 - x0 + 0.02, 0.04, z1 - back), '#6d4a2f', place([HX, F - 0.026, (z1 + back) / 2]));
  for (let r = 0; r < rows; r++) {
    let x = x0;
    while (x < x1 - 0.001) {
      const len = Math.min(x1 - x, x === x0 ? rnd(0.25, 0.7) : rnd(0.5, 0.75));
      b.add(
        box(len - 0.005, 0.02, d - 0.005),
        vary('#c08f5c', rnd, 0.045),
        place([x + len / 2, F - 0.01, back + (r + 0.5) * d]),
      );
      x += len;
    }
  }

  // Wall panelling behind the equipment, skirting
  b.add(
    wall(
      [
        [x0, F],
        [x1, F],
        [x1, 1.1],
        [x0, 1.1],
      ],
      [KITCHEN_WINDOW],
      0.008,
    ),
    '#dfe3d3',
    place([0, 0, back + 0.008]),
  );
  b.add(box(x1 - x0, 0.045, 0.02), '#f6f1e6', place([HX, F + 0.022, back + 0.014]));
  b.add(
    box(0.02, 0.045, z1 - back - 0.09),
    '#f6f1e6',
    place([x0 + 0.01, F + 0.022, (z1 + back) / 2 - 0.04]),
  );
  b.add(
    box(0.02, 0.045, z1 - back - 0.09),
    '#f6f1e6',
    place([x1 - 0.01, F + 0.022, (z1 + back) / 2 - 0.04]),
  );

  // Battery: a tall wall unit with a wide charge bar
  const bx = -1.13,
    by = 0.375,
    bz = back + 0.075;
  put(block(0.25, 0.54, 0.12, 0.028), '#f7f8f8', bx, by, bz);
  put(block(0.262, 0.02, 0.126, 0.006), '#c9ced0', bx, by - 0.2, bz);
  put(block(0.155, 0.42, 0.012, 0.006), '#1d2a33', bx, by + 0.015, bz + 0.061);
  // Inverter with display, vents and cables
  const ix = -0.83,
    iy = 0.53;
  put(block(0.22, 0.26, 0.09, 0.022), '#eceff0', ix, iy, back + 0.055);
  put(block(0.13, 0.065, 0.01, 0.004), '#1d2a33', ix, iy + 0.05, back + 0.101);
  for (let i = 0; i < 5; i++)
    put(box(0.13, 0.007, 0.006), '#b4babd', ix, iy - 0.03 - i * 0.017, back + 0.101);
  const cable = '#3b4044';
  b.add(rod([ix, iy + 0.12, back + 0.03], [ix, 1.02, back + 0.03], 0.011), cable);
  b.add(rod([ix, iy - 0.13, back + 0.03], [ix, 0.31, back + 0.03], 0.009), cable);
  b.add(rod([ix, 0.31, back + 0.03], [bx + 0.12, 0.31, back + 0.03], 0.009), cable);
  // Toolbox-sized cabinet under it, with a plant
  put(block(0.2, 0.16, 0.15, 0.01), '#b98352', ix, F + 0.08, back + 0.09);
  put(tube(0.032, 0.05, 10, 0.04), '#e9e2d4', ix + 0.04, F + 0.185, back + 0.09);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    put(
      ball(0.022, 6, 5).scale(0.6, 2, 0.35),
      vary('#5d8f4d', rnd, 0.06),
      ix + 0.04 + Math.cos(a) * 0.022,
      F + 0.235,
      back + 0.09 + Math.sin(a) * 0.022,
      Math.sin(a) * 0.5,
      a,
      Math.cos(a) * -0.5,
    );
  }

  // Fridge
  const fx = -0.55,
    fz = back + 0.125;
  put(block(0.23, 0.63, 0.23, 0.024), '#9fc7bd', fx, F + 0.325, fz);
  put(box(0.232, 0.006, 0.234), '#5f8a80', fx, F + 0.42, fz);
  put(block(0.232, 0.4, 0.02, 0.01), '#aad2c8', fx, F + 0.215, fz + 0.118);
  put(block(0.232, 0.2, 0.02, 0.01), '#aad2c8', fx, F + 0.53, fz + 0.118);
  put(block(0.012, 0.13, 0.018, 0.005), '#f4f1e8', fx - 0.085, F + 0.31, fz + 0.136);
  put(block(0.012, 0.08, 0.018, 0.005), '#f4f1e8', fx - 0.085, F + 0.49, fz + 0.136);
  put(box(0.04, 0.05, 0.003), '#ffd45c', fx + 0.05, F + 0.54, fz + 0.13);
  put(box(0.035, 0.035, 0.003), '#f07f5a', fx + 0.02, F + 0.33, fz + 0.13);

  // Kitchen: cupboards, worktop, sink, hob, kettle, shelf with the router
  const kx = -0.105,
    kw = 0.62,
    kz = back + 0.12;
  put(block(kw, 0.29, 0.22, 0.008), '#f3ead9', kx, F + 0.155, kz);
  for (let i = 0; i < 4; i++) {
    put(
      block(kw / 4 - 0.012, 0.25, 0.012, 0.005),
      '#faf4e6',
      kx + (i - 1.5) * (kw / 4),
      F + 0.16,
      kz + 0.114,
    );
    put(box(0.045, 0.008, 0.012), '#8a6a45', kx + (i - 1.5) * (kw / 4), F + 0.262, kz + 0.123);
  }
  put(block(kw + 0.02, 0.022, 0.245, 0.006), '#9a6b43', kx, F + 0.312, kz + 0.004);
  put(block(0.17, 0.008, 0.13, 0.003), '#c3cacc', 0.09, F + 0.324, kz);
  put(box(0.14, 0.004, 0.1), '#7e888b', 0.09, F + 0.329, kz);
  b.add(rod([0.09, F + 0.32, kz - 0.085], [0.09, F + 0.42, kz - 0.085], 0.007), '#c3cacc');
  b.add(rod([0.09, F + 0.42, kz - 0.085], [0.09, F + 0.41, kz - 0.02], 0.007), '#c3cacc');
  put(block(0.16, 0.006, 0.15, 0.003), '#23282c', -0.13, F + 0.326, kz);
  put(tube(0.04, 0.045, 14), '#e0653f', -0.16, F + 0.352, kz + 0.02);
  put(tube(0.042, 0.006, 14), '#c94f2c', -0.16, F + 0.378, kz + 0.02);
  put(ball(0.008, 6, 5), '#2a2220', -0.16, F + 0.386, kz + 0.02);
  put(tube(0.014, 0.05, 8), '#d9b98a', -0.34, F + 0.35, kz - 0.04);
  [
    [-0.3, '#e8ddc8', 0.07],
    [-0.27, '#c9774a', 0.05],
  ].forEach(([x, col, h]) =>
    put(
      tube(0.018, h as number, 10),
      col as string,
      x as number,
      F + 0.324 + (h as number) / 2,
      kz - 0.05,
    ),
  );
  const sy = 0.585;
  put(block(0.32, 0.016, 0.11, 0.004), '#9a6b43', -0.24, sy, back + 0.062);
  put(block(0.12, 0.03, 0.075, 0.008), '#2b3036', -0.2, sy + 0.024, back + 0.065);
  [-0.05, 0.05].forEach((x) =>
    b.add(
      rod([-0.2 + x, sy + 0.03, back + 0.04], [-0.2 + x * 1.35, sy + 0.125, back + 0.035], 0.0045),
      '#2b3036',
    ),
  );
  ['#e0653f', '#f2c14b', '#3f6f6a', '#e8ddc8', '#7a5a8c'].forEach((col, i) =>
    put(
      box(0.015, 0.075 + (i % 3) * 0.012, 0.06),
      col,
      -0.375 + i * 0.0185,
      sy + 0.048 + (i % 3) * 0.006,
      back + 0.055,
      0,
      0,
      i === 4 ? -0.14 : 0,
    ),
  );

  // Bookcase on the right
  const cx = 0.42;
  put(box(0.26, 0.012, 0.13), '#a97a4d', cx, 0.72, back + 0.075);
  [0.12, 0.3, 0.5].forEach((y) => put(box(0.26, 0.012, 0.13), '#a97a4d', cx, y, back + 0.075));
  [-0.13, 0.13].forEach((s) =>
    put(box(0.012, 0.66, 0.13), '#a97a4d', cx + s, F + 0.33, back + 0.075),
  );
  [0.126, 0.306, 0.506].forEach((y) => {
    let x = cx - 0.115;
    while (x < cx + rnd(0.02, 0.1)) {
      const w = rnd(0.012, 0.022),
        h = rnd(0.08, 0.125);
      put(
        box(w, h, 0.08),
        vary(['#c65f43', '#e8c877', '#4f7f8c', '#f0e6d2', '#6d8f5a'][Math.floor(rnd(0, 5))], rnd),
        x + w / 2,
        y + h / 2,
        back + 0.07,
      );
      x += w + 0.002;
    }
  });

  // Rug, sofa, table
  put(new CylinderGeometry(0.44, 0.44, 0.008, 40), '#e9dcc0', LAMP.x, F + 0.004, 0.62);
  put(new CylinderGeometry(0.39, 0.39, 0.008, 40), '#d98a55', LAMP.x, F + 0.0065, 0.62);
  put(new CylinderGeometry(0.355, 0.355, 0.008, 40), '#efe3ca', LAMP.x, F + 0.009, 0.62);
  const sx = LAMP.x,
    sz = 0.27,
    teal = '#2f7d86',
    light = '#3b929b';
  put(block(0.78, 0.09, 0.3, 0.025), teal, sx, F + 0.085, sz);
  put(block(0.78, 0.23, 0.09, 0.035), teal, sx, F + 0.2, sz - 0.12);
  [-1, 1].forEach((s) => {
    put(block(0.09, 0.17, 0.32, 0.034), teal, sx + s * 0.375, F + 0.13, sz);
    put(block(0.315, 0.07, 0.235, 0.028), light, sx + s * 0.162, F + 0.155, sz + 0.035);
    put(block(0.31, 0.15, 0.07, 0.03), light, sx + s * 0.162, F + 0.255, sz - 0.06, -0.16);
    [0.1, -0.1].forEach((z) =>
      put(tube(0.01, 0.04, 6), '#7a5434', sx + s * 0.35, F + 0.02, sz + z),
    );
  });
  put(block(0.14, 0.14, 0.05, 0.024), '#ffc42e', sx - 0.24, F + 0.265, sz + 0.0, -0.3, 0.3, 0.2);
  put(block(0.13, 0.13, 0.05, 0.024), '#f3ead9', sx + 0.25, F + 0.26, sz + 0.0, -0.3, -0.35, -0.15);
  put(block(0.2, 0.012, 0.27, 0.005), '#e7a06a', sx + 0.33, F + 0.222, sz + 0.02);
  put(block(0.2, 0.1, 0.012, 0.005), '#e7a06a', sx + 0.33, F + 0.17, sz + 0.163);
  const tz = 0.76;
  put(new CylinderGeometry(0.15, 0.15, 0.018, 28), '#a97a4d', LAMP.x, F + 0.125, tz);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.4;
    b.add(
      rod(
        [LAMP.x + Math.cos(a) * 0.07, F + 0.12, tz + Math.sin(a) * 0.07],
        [LAMP.x + Math.cos(a) * 0.12, F + 0.012, tz + Math.sin(a) * 0.12],
        0.009,
      ),
      '#7a5434',
    );
  }
  put(tube(0.018, 0.03, 10), '#f7f4ec', LAMP.x + 0.06, F + 0.149, tz + 0.03);
  put(box(0.09, 0.012, 0.065), '#c65f43', LAMP.x - 0.05, F + 0.14, tz, 0, 0.4);
  put(box(0.08, 0.01, 0.06), '#f0e6d2', LAMP.x - 0.05, F + 0.151, tz, 0, 0.7);

  // Reading corner on the right: armchair and floor lamp by the window
  put(block(0.26, 0.1, 0.26, 0.03), '#d98a3c', 0.4, F + 0.11, 0.62, 0, -0.9);
  b.add(
    block(0.26, 0.26, 0.07, 0.03),
    '#d98a3c',
    place([0.4, 0, 0.62], [0, -0.9, 0]).multiply(place([0, F + 0.2, -0.11], [-0.15, 0, 0])),
  );
  // Tall plant by the west window and pictures
  put(tube(0.055, 0.1, 14, 0.07), '#d7683f', -1.15, F + 0.05, 0.93);
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4,
      r = 0.03 + (i % 4) * 0.02;
    b.add(
      rod(
        [-1.15, F + 0.1, 0.93],
        [-1.15 + Math.cos(a) * r, F + 0.25 + (i % 5) * 0.03, 0.93 + Math.sin(a) * r],
        0.004,
        4,
      ),
      '#4c7a3f',
    );
    put(
      pebble(0.045, 0).scale(1, 0.35, 0.6),
      vary('#4f9150', rnd, 0.07),
      -1.15 + Math.cos(a) * r * 1.7,
      F + 0.26 + (i % 5) * 0.035,
      0.93 + Math.sin(a) * r * 1.7,
      Math.sin(a) * 0.6,
      -a,
      -0.5,
    );
  }
  [
    [0.26, 0.6, 0.2, '#f2c14b'],
    [0.08, 0.66, 0.12, '#e0653f'],
  ].forEach(([z, y, s, col]) => {
    b.add(
      block(0.014, (s as number) + 0.03, (s as number) + 0.03, 0.004),
      '#fbf8f1',
      place([x0 + 0.008, y as number, z as number]),
    );
    b.add(
      box(0.004, (s as number) - 0.02, (s as number) - 0.02),
      col as string,
      place([x0 + 0.017, y as number, z as number]),
    );
    b.add(
      box(0.004, (s as number) * 0.4, (s as number) - 0.02),
      '#35506a',
      place([x0 + 0.019, (y as number) - (s as number) * 0.24, z as number]),
    );
  });

  // Tie beam and pendant lamp
  put(block(x1 - x0 + 0.02, 0.045, 0.045, 0.006), '#9a6b43', HX, 1.06, LAMP.z);
  b.add(rod([LAMP.x, 1.05, LAMP.z], [LAMP.x, LAMP.y + 0.07, LAMP.z], 0.004, 5), '#2a2220');
  const shade = material({ emissive: '#ff9a3c', emissiveIntensity: 0 }, { indoor: true }),
    s = new Batch();
  s.add(
    new CylinderGeometry(0.035, 0.105, 0.085, 24),
    '#ffd27a',
    place([LAMP.x, LAMP.y + 0.035, LAMP.z]),
  );
  s.add(ball(0.034, 12, 10), '#fff2d2', place([LAMP.x, LAMP.y - 0.012, LAMP.z]));
  root.add(b.build(material({}, { indoor: true })), s.build(shade));

  // Screens: charge bar, inverter display, router lights. Unlit, so they read at any hour.
  const uniforms = { uCharge: { value: 0.5 }, uTime: { value: 0 } };
  const bar = new Mesh(
    new PlaneGeometry(0.135, 0.4),
    new ShaderMaterial({
      uniforms,
      vertexShader:
        'varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `varying vec2 u; uniform float uCharge, uTime;
      void main() {
        float n = 8.0, y = u.y * n, id = floor(y), fy = fract(y), w = fwidth(y);
        float seg = smoothstep(0.08, 0.08 + w, fy) * (1.0 - smoothstep(0.92 - w, 0.92, fy)) * step(0.09, u.x) * step(u.x, 0.91);
        float fill = clamp(uCharge * n - id, 0.0, 1.0); fill = step(fy, 0.08 + fill * 0.84) * step(0.001, fill);
        vec3 on = mix(vec3(0.05, 0.62, 0.28), vec3(0.20, 0.95, 0.42), u.y);
        float top = id == floor(uCharge * n - 0.001) ? 0.86 + 0.14 * sin(uTime * 2.2) : 1.0;
        gl_FragColor = vec4(mix(vec3(0.010, 0.020, 0.028), mix(vec3(0.035, 0.065, 0.075), on * top, fill), seg), 1.0);
        #include <colorspace_fragment>
      }`,
    }),
  );
  bar.position.set(bx, by + 0.015, bz + 0.0685);
  root.add(bar);
  const led = new Batch();
  led.add(box(0.1, 0.035, 0.002), '#7fe0a0', place([ix, iy + 0.05, back + 0.1072]));
  [-0.02, 0, 0.02].forEach((x, i) =>
    led.add(
      box(0.008, 0.006, 0.004),
      i === 1 ? '#ffc42e' : '#5dff9a',
      place([-0.2 + x, sy + 0.026, back + 0.104]),
    ),
  );
  root.add(led.build(new MeshBasicMaterial({ vertexColors: true }), false, false));
  const at = {
    battery: [bx, by, bz + 0.07],
    fridge: [fx, F + 0.42, fz + 0.13],
    router: [-0.2, sy + 0.04, back + 0.1],
    lamp: [LAMP.x, LAMP.y, LAMP.z],
  } as const;
  return { root, uniforms, shade, at };
}
