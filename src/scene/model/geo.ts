import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  IcosahedronGeometry,
  type Material,
  Matrix4,
  Mesh,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  Euler,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type V3 = [number, number, number];

/** Seeded random numbers: the garden grows the same way on every load. */
export function random(seed: number) {
  let s = seed >>> 0;
  return (a = 0, b = 1) => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return a + (b - a) * (((t ^ (t >>> 14)) >>> 0) / 4294967296);
  };
}

const q = new Quaternion(),
  e = new Euler();
export const place = (pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 | number = 1) =>
  new Matrix4().compose(
    new Vector3(...pos),
    q.setFromEuler(e.set(...rot)),
    typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale),
  );

/** Box with softened edges, so corners catch the light. */
export const block = (w: number, h: number, d: number, r = 0.012) =>
  new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w * 0.45, h * 0.45, d * 0.45));
export const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
export const tube = (r: number, h: number, sides = 10, top = r) =>
  new CylinderGeometry(top, r, h, sides);
export const ball = (r: number, w = 12, h = 8) => new SphereGeometry(r, w, h);
export const pebble = (r: number, detail = 1) => new IcosahedronGeometry(r, detail);

/** A stick between two points. */
export function rod(a: V3, b: V3, r: number, sides = 6, end = r) {
  const from = new Vector3(...a),
    dir = new Vector3(...b).sub(from),
    len = dir.length();
  const g = new CylinderGeometry(end, r, len, sides);
  g.translate(0, len / 2, 0);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()));
  return g.translate(...a);
}

export interface Hole {
  x: number;
  y: number;
  w: number;
  h: number;
  round?: boolean;
}
/** Flat wall with real openings. Outline is x,y pairs; the outer face is z = 0, the wall grows to -z. */
export function wall(outline: [number, number][], holes: Hole[], depth: number) {
  const s = new Shape();
  outline.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  s.closePath();
  holes.forEach((o) => {
    const p = new Path();
    if (o.round) p.absarc(o.x, o.y, o.w / 2, 0, Math.PI * 2, true);
    else {
      const l = o.x - o.w / 2,
        r = o.x + o.w / 2,
        b = o.y - o.h / 2,
        t = o.y + o.h / 2;
      p.moveTo(l, b);
      p.lineTo(l, t);
      p.lineTo(r, t);
      p.lineTo(r, b);
      p.closePath();
    }
    s.holes.push(p);
  });
  return new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 20 }).translate(
    0,
    0,
    -depth,
  );
}

const c = new Color(),
  n = new Color();
/** Collects coloured parts and merges them into one mesh, i.e. one draw call. */
export class Batch {
  private parts: BufferGeometry[] = [];
  /** paint receives the final position of each vertex and may change its colour. */
  add(
    geo: BufferGeometry,
    color: string | Color,
    m?: Matrix4,
    paint?: (p: Vector3, out: Color) => void,
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo,
      count = g.attributes.position.count;
    if (m) g.applyMatrix4(m);
    c.set(color);
    const old = g.attributes.color,
      colors = new Float32Array(count * 3),
      v = new Vector3();
    for (let i = 0; i < count; i++) {
      n.copy(c);
      if (old) n.multiply(new Color().fromBufferAttribute(old as BufferAttribute, i));
      if (paint) paint(v.fromBufferAttribute(g.attributes.position as BufferAttribute, i), n);
      n.toArray(colors, i * 3);
    }
    g.setAttribute('color', new BufferAttribute(colors, 3));
    Object.keys(g.attributes).forEach((k) => {
      if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    });
    if (!g.attributes.uv) g.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
    this.parts.push(g);
    g.clearGroups();
    return this;
  }
  build(material: Material, cast = true, receive = true) {
    const mesh = new Mesh(mergeGeometries(this.parts), material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    this.parts = [];
    return mesh;
  }
}

/** Slightly different shade of a colour, for hand-made variety. */
export function vary(color: string, rnd: (a?: number, b?: number) => number, amount = 0.05) {
  return new Color(color).offsetHSL(
    rnd(-amount, amount) * 0.12,
    rnd(-amount, amount) * 0.6,
    rnd(-amount, amount),
  );
}
