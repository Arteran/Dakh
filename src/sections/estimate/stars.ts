import {
  BufferAttribute,
  BufferGeometry,
  Group,
  LineSegments,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
} from 'three';
import { approach, clamp01 } from '../../core/math';
import type { PanelCount } from '../../core/types';

const MAX_STARS = 420,
  MAX_FIGURE = 18,
  MAX_LINES = 24;
/** Seconds: the stars travel, then the lines join them. */
const TRAVEL = 2.4,
  JOIN = 1.3;

type XY = [number, number];
interface Figure {
  stars: XY[];
  lines: [XY, XY][];
}

/** A house with a chimney. x is -1..1, y goes up from the ground to 1.4. One star per panel. */
function figure(count: PanelCount): Figure {
  const groundL: XY = [-0.74, 0],
    groundR: XY = [0.74, 0],
    eaveL: XY = [-1, 0.56],
    eaveR: XY = [1, 0.56],
    ridge: XY = [0, 1.24];
  const slope = (x: number): XY => [x, 1.24 - Math.abs(x) * 0.68];
  const outline: XY[] = [groundL, eaveL, ridge, eaveR, groundR];
  const lines: [XY, XY][] = outline.map((p, i) => [p, outline[(i + 1) % outline.length]]);
  if (count === 6) {
    const top: XY = [0.6, 1.36];
    return { stars: [...outline, top], lines: [...lines, [slope(0.6), top]] };
  }
  const chimneyL: XY = [0.46, 1.38],
    chimneyR: XY = [0.7, 1.38];
  const pane: XY[] = [
    [-0.2, 0.3],
    [-0.2, 0.68],
    [0.2, 0.68],
    [0.2, 0.3],
  ];
  lines.push(
    [slope(0.46), chimneyL],
    [chimneyL, chimneyR],
    [chimneyR, slope(0.7)],
    ...pane.map((p, i): [XY, XY] => [p, pane[(i + 1) % 4]]),
  );
  const stars = [...outline, chimneyL, chimneyR, ...pane];
  if (count === 12) return { stars: [...stars, slope(-0.5)], lines };
  return {
    stars: [
      ...stars,
      slope(-0.34),
      slope(-0.67),
      slope(0.46),
      slope(0.7),
      [-0.25, 0],
      [0.25, 0],
      [0, 0.68],
    ],
    lines,
  };
}

/** Section pixels to clip space, right at the far plane: the sky is always behind the house. */
const COMMON = /* glsl */ `
uniform vec2 uView; uniform vec3 uFigure; uniform float uShow;
vec4 place(vec2 px) { return vec4(px.x / uView.x * 2. - 1., 1. - px.y / uView.y * 2., .9999, 1.); }
vec2 inFigure(vec2 p) { return uFigure.xy + vec2(p.x, -p.y) * uFigure.z; }`;

const STAR_VERTEX = /* glsl */ `${COMMON}
attribute vec4 seed; attribute vec3 goal;
uniform vec4 uSky, uQuiet; uniform float uTime, uTravel, uTurn, uDpr;
varying float vAlpha, vGoal;
float ease(float x) { x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
void main() {
  vec2 local = vec2(fract(position.x + uTurn), position.y) * uSky.zw, from = local + uSky.xy;
  float go = goal.z * ease(uTravel * 1.7 - seed.w * .7);
  vec2 to = inFigure(goal.xy), way = to - from;
  // Not straight lines: every star comes in on its own shallow arc
  vec2 at = mix(from, to, go) + vec2(-way.y, way.x) * sin(go * 3.1416) * (seed.w - .5) * .3;
  vec2 edge = abs(local - uQuiet.xy) - uQuiet.zw;
  float calm = mix(.1, 1., smoothstep(-20., 30., max(edge.x, edge.y)));
  // The sky steps back around the figure, so the figure is the brightest thing in it
  vec2 near = (from - uFigure.xy + vec2(0., uFigure.z * .7)) / uFigure.z;
  calm *= 1. - uTravel * .75 * (1. - smoothstep(1.1, 1.9, length(near)));
  float twinkle = .8 + .2 * sin(uTime * (.5 + seed.w * 1.2) + seed.y * 6.28);
  float rim = smoothstep(0., .16, position.y) * (1. - smoothstep(.86, 1., position.y));
  vAlpha = mix(seed.z * calm * rim * twinkle, .94 + .06 * twinkle, go) * uShow;
  vGoal = go;
  gl_Position = place(at);
  gl_PointSize = mix(seed.x * 3., clamp(uFigure.z * .27, 17., 28.), go) * uDpr;
}`;
const STAR_FRAGMENT = /* glsl */ `
varying float vAlpha, vGoal;
void main() {
  vec2 p = abs(gl_PointCoord - .5) * 2.; float r = length(p);
  float dot_ = 1. - smoothstep(.25, .62, r);
  // A star of the figure: small core, faint halo, four thin rays
  float fade = max(0., 1. - r), rays = exp(-min(p.x, p.y) * 26.) * fade * fade;
  float bright = min(1., (1. - smoothstep(.16, .27, r)) + rays * .75 + fade * fade * .2);
  gl_FragColor = vec4(mix(vec3(.80, .86, 1.), vec3(1., .98, .93), vGoal), vAlpha * mix(dot_, bright, vGoal));
  #include <colorspace_fragment>
}`;
const LINE_VERTEX = /* glsl */ `${COMMON}
attribute vec3 from; uniform float uJoin;
void main() { gl_Position = place(inFigure(mix(from.xy, position.xy, clamp(uJoin * 2. - from.z, 0., 1.)))); }`;
const LINE_FRAGMENT = /* glsl */ `uniform float uShow, uJoin; void main() { gl_FragColor = vec4(.80, .86, 1., .5 * uShow * min(1., uJoin * 6.)); }`;

export interface SkyLayout {
  /** Section height and the calm rectangle under the form, px from the section's corner. */
  width: number;
  height: number;
  quiet: { x: number; y: number; w: number; h: number };
  /** Half the width of the figure, px. */
  size: number;
}

/** Night sky of the section: two draw calls, all motion is on the GPU. */
export function createStars(parent: Group) {
  const seeds = new Float32Array(MAX_STARS * 4),
    spots = new Float32Array(MAX_STARS * 3),
    goals = new Float32Array(MAX_STARS * 3);
  // A fixed sequence, so the sky is the same on every visit
  let n = 7;
  const random = () => {
    n = (n * 16807) % 2147483647;
    return n / 2147483647;
  };
  for (let i = 0; i < MAX_STARS; i++) {
    const member = i < MAX_FIGURE,
      big = member || random() > 0.9;
    // R2 sequence: even cover without a visible grid
    spots.set([(0.5 + i * 0.7548776662) % 1, (0.5 + i * 0.569840291) % 1, 0], i * 3);
    seeds.set(
      [
        big ? 1.5 + random() * 0.4 : 0.7 + random() * 0.5,
        random(),
        big ? 0.95 : 0.35 + random() * 0.45,
        random(),
      ],
      i * 4,
    );
  }
  const shared = {
    uView: { value: new Vector2(1, 1) },
    uFigure: { value: new Vector3(0, 0, 100) },
    uShow: { value: 0 },
  };
  const sky = { value: new Vector4(0, 0, 1, 1) },
    quiet = { value: new Vector4() },
    now = { value: 0 },
    travel = { value: 0 },
    turn = { value: 0 },
    dpr = { value: 1 },
    join = { value: 0 };
  const flags = { transparent: true, depthWrite: false };

  const starGeometry = new BufferGeometry(),
    goal = new BufferAttribute(goals, 3);
  starGeometry.setAttribute('position', new BufferAttribute(spots, 3));
  starGeometry.setAttribute('seed', new BufferAttribute(seeds, 4));
  starGeometry.setAttribute('goal', goal);
  const stars = new Points(
    starGeometry,
    new ShaderMaterial({
      ...flags,
      uniforms: {
        ...shared,
        uSky: sky,
        uQuiet: quiet,
        uTime: now,
        uTravel: travel,
        uTurn: turn,
        uDpr: dpr,
      },
      vertexShader: STAR_VERTEX,
      fragmentShader: STAR_FRAGMENT,
    }),
  );

  const ends = new BufferAttribute(new Float32Array(MAX_LINES * 6), 3),
    starts = new BufferAttribute(new Float32Array(MAX_LINES * 6), 3),
    lineGeometry = new BufferGeometry();
  lineGeometry.setAttribute('position', ends);
  lineGeometry.setAttribute('from', starts);
  const lines = new LineSegments(
    lineGeometry,
    new ShaderMaterial({
      ...flags,
      uniforms: { ...shared, uJoin: join },
      vertexShader: LINE_VERTEX,
      fragmentShader: LINE_FRAGMENT,
    }),
  );

  stars.frustumCulled = lines.frustumCulled = false;
  lines.visible = false;
  // Turning the house turns the sky with it: a full circle brings every star back
  stars.onBeforeRender = (_renderer, _scene, camera) => {
    const e = camera.matrixWorld.elements;
    turn.value = Math.atan2(e[8], e[10]) / (Math.PI * 2);
  };
  parent.add(lines, stars);

  let gathered = false,
    played = 0;
  return {
    /** Picks the figure: as many stars as there are panels. */
    setFigure(count: PanelCount) {
      const f = figure(count);
      goals.fill(0);
      f.stars.forEach(([x, y], i) => goals.set([x, y, 1], i * 3));
      f.lines.forEach(([a, b], i) => {
        const order = i / f.lines.length;
        starts.array.set([a[0], a[1], order, a[0], a[1], order], i * 6);
        ends.array.set([a[0], a[1], 0, b[0], b[1], 0], i * 6);
      });
      lineGeometry.setDrawRange(0, f.lines.length * 2);
      goal.needsUpdate = starts.needsUpdate = ends.needsUpdate = true;
    },
    gather(on: boolean) {
      gathered = on;
    },
    layout(l: SkyLayout) {
      sky.value.z = l.width;
      sky.value.w = l.height;
      quiet.value.set(
        l.quiet.x + l.quiet.w / 2,
        l.quiet.y + l.quiet.h / 2,
        l.quiet.w / 2,
        l.quiet.h / 2,
      );
      shared.uFigure.value.z = l.size;
      starGeometry.setDrawRange(
        0,
        Math.min(MAX_STARS, Math.max(90, Math.round((l.width * l.height) / 4200))),
      );
    },
    /** x, y: the middle of the figure's base on the screen; top: the section's top edge. */
    frame(
      x: number,
      y: number,
      top: number,
      weight: number,
      dt: number,
      time: number,
      still: boolean,
    ) {
      const total = TRAVEL + JOIN;
      played = still
        ? gathered
          ? total
          : 0
        : Math.min(total, Math.max(0, played + (gathered ? dt : -dt * 2)));
      travel.value = clamp01(played / TRAVEL);
      join.value = clamp01((played - TRAVEL) / JOIN);
      lines.visible = join.value > 0;
      const f = shared.uFigure.value;
      f.x = x;
      f.y = still ? y : approach(f.y, y, 60, dt);
      shared.uView.value.set(document.documentElement.clientWidth, innerHeight);
      shared.uShow.value = weight;
      sky.value.y = top;
      now.value = still ? 0 : time;
      dpr.value = Math.min(devicePixelRatio, 1.75);
    },
  };
}
