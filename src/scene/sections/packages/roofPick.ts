import { DoubleSide, Group, Mesh, Object3D, PlaneGeometry, ShaderMaterial } from 'three';
import { approach } from '@/lib/math';
import type { SectionContext } from '@/types/scene';
import { HOUSE, HX, PANEL_GRID as GRID, SLOPE } from '@/scene/model/plan';

/** All the panels together, in the frame of the south slope: y is just above the glass. */
const FIELD = { w: GRID.cols * GRID.dx, top: GRID.top - GRID.dz / 2, y: 0.1 };
/** A press that moves further than this, px, is a drag. */
const TAP = 6;
const glsl = (x: number) => x.toFixed(4);
type Point = { x: number; y: number };

/** Free places drawn on the tiles, and rows that can be pressed. A drag still turns the house. */
export function createRoofPick(ctx: SectionContext, onPick: (row: number) => void) {
  const { slot } = ctx;
  const roof = new Group();
  roof.position.set(HX, HOUSE.ridgeY, HOUSE.ridgeZ);
  roof.rotation.x = SLOPE;
  ctx.extras.add(roof);
  const depth = GRID.dz * GRID.rows;
  const uniforms = { uRows: { value: 0 }, uHover: { value: 0 }, uAlpha: { value: 0 } };
  const field = new Mesh(
    new PlaneGeometry(FIELD.w, depth),
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      vertexShader:
        'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `varying vec2 vUv; uniform float uRows, uHover, uAlpha;
      void main() {
        vec2 g = vec2(vUv.x * ${glsl(GRID.cols)}, (1.0 - vUv.y) * ${glsl(GRID.rows)}), c = abs(fract(g) - 0.5), size = vec2(${glsl(GRID.dx)}, ${glsl(GRID.dz)});
        vec2 edge = (0.46 - c) * size; float d = min(edge.x, edge.y), aa = fwidth(d) + 0.0005;
        float frame = smoothstep(-aa, aa, d) * (1.0 - smoothstep(0.012, 0.012 + aa, d));
        float s = (edge.x < edge.y ? fract(g.y) : fract(g.x)) * 7.0; float dash = step(0.42, fract(s + 0.29));
        float row = floor(g.y), empty = smoothstep(0.0, 0.6, row + 1.0 - uRows), hot = step(row + 0.5, uHover), inside = smoothstep(-aa, aa, d);
        float a = max(frame * max(empty * dash * 0.9, hot), hot * inside * empty * 0.5);
        gl_FragColor = vec4(mix(vec3(1.0), vec3(1.0, 0.769, 0.18), hot), a * uAlpha);
      }`,
    }),
  );
  field.rotation.x = -Math.PI / 2;
  field.position.set(0, FIELD.y, FIELD.top + depth / 2);
  roof.add(field);

  const corners = Array.from({ length: (GRID.rows + 1) * 2 }, (_, i) => {
    const o = new Object3D();
    o.position.set((i % 2 ? 0.5 : -0.5) * FIELD.w, FIELD.y, FIELD.top + (i >> 1) * GRID.dz);
    roof.add(o);
    return o;
  });
  /** Which row is under the pointer; -1 when none, or when the slope is turned away. */
  const rowAt = (x: number, y: number) => {
    if (uniforms.uAlpha.value < 0.5) return -1;
    const p = corners.map((o) => ctx.project(o));
    const right = (a: Point, b: Point) => (b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x) >= 0;
    for (let r = 0; r < GRID.rows; r++) {
      const [a, b, d, c] = p.slice(r * 2, r * 2 + 4);
      if (right(a, b) && right(b, c) && right(c, d) && right(d, a)) return r;
    }
    return -1;
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  let down: { x: number; y: number; id: number } | null = null;

  function hover(row: number) {
    uniforms.uHover.value = row + 1;
    slot.toggleAttribute('data-row', row >= 0);
  }

  function press(e: PointerEvent) {
    const isMain = e.isPrimary && e.button === 0;
    down = isMain ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
  }

  function move(e: PointerEvent) {
    if (down?.id !== e.pointerId) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < TAP) return;
    down = null;
    hover(-1);
  }

  function release(e: PointerEvent) {
    if (down?.id !== e.pointerId) return;
    down = null;
    const row = rowAt(e.clientX, e.clientY);
    if (row < 0) return;
    onPick(row);
    hover(-1);
  }

  function cancel() {
    down = null;
  }

  slot.addEventListener('pointerdown', press, { signal });
  slot.addEventListener('pointerleave', () => hover(-1), { signal });
  slot.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse' && !e.buttons) hover(rowAt(e.clientX, e.clientY));
    },
    { signal },
  );
  addEventListener('pointermove', move, { signal });
  addEventListener('pointerup', release, { signal });
  addEventListener('pointercancel', cancel, { signal });

  return {
    update(rows: number, alpha: number, dt: number, isCalm: boolean) {
      uniforms.uRows.value = isCalm ? rows : approach(uniforms.uRows.value, rows, 5, dt);
      uniforms.uAlpha.value = alpha;
      field.visible = alpha > 0.001;
    },
    dispose: () => listeners.abort(),
  };
}
