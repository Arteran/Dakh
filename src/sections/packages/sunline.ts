import {
  BackSide,
  BufferAttribute,
  type BufferGeometry,
  CylinderGeometry,
  FrontSide,
  Group,
  Mesh,
  Object3D,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { approach } from '../../core/math';
import { HOUSE, HX, SLOPE } from '../../model/plan';

const RADIUS = 0.02,
  UP = new Vector3(0, 1, 0);
/** Front edge of the island, just outside the fence. */
const RIM = { y: 0.0, z: 2.27, from: -1.95, step: 1.3 };

/** Down the edge of the panels, along the corner of the house and across the lawn to the front edge. */
function route(stations: number) {
  const roof = (z: number) =>
    new Vector3(
      HX - 1.15,
      HOUSE.ridgeY - z * Math.sin(SLOPE) + 0.075 * Math.cos(SLOPE),
      HOUSE.ridgeZ + z * Math.cos(SLOPE) + 0.075 * Math.sin(SLOPE),
    );
  const corner = HOUSE.x0 - 0.05;
  const points = [
    roof(0.09),
    roof(1.37),
    new Vector3(corner, 0.84, HOUSE.z1 + 0.06),
    new Vector3(corner, 0.03, HOUSE.z1 + 0.06),
    new Vector3(RIM.from, 0.03, RIM.z - 0.12),
    new Vector3(RIM.from, RIM.y, RIM.z),
  ];
  for (let i = 1; i < stations; i++)
    points.push(new Vector3(RIM.from + i * RIM.step, RIM.y, RIM.z));
  return points;
}

/** The path of the sun's energy: it leaves the roof and runs along the loads. Its lit length is the size of the package. */
export function createSunline(stations: number) {
  const points = route(stations),
    parts: BufferGeometry[] = [],
    marks: number[] = [];
  const tag = (g: BufferGeometry, along: (y: number) => number) => {
    const p = g.getAttribute('position'),
      a = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) a[i] = along(p.getY(i));
    g.setAttribute('along', new BufferAttribute(a, 1));
    g.deleteAttribute('uv');
    return g;
  };
  let length = 0;
  const q = new Quaternion(),
    d = new Vector3();
  points.forEach((p, i) => {
    if (i) {
      const from = points[i - 1],
        len = d.subVectors(p, from).length(),
        start = length;
      const g = tag(
        new CylinderGeometry(RADIUS, RADIUS, len, 10, Math.max(1, Math.round(len / 0.025)), true),
        (y) => start + y + len / 2,
      );
      parts.push(
        g
          .applyQuaternion(q.setFromUnitVectors(UP, d.normalize()))
          .translate((p.x + from.x) / 2, (p.y + from.y) / 2, (p.z + from.z) / 2),
      );
      length += len;
    }
    const at = length,
      station = i >= points.length - stations;
    if (station) marks.push(at);
    parts.push(
      tag(new SphereGeometry(station ? RADIUS * 2.4 : RADIUS, 14, 10), () => at).translate(
        p.x,
        p.y,
        p.z,
      ),
    );
  });
  const geometry = mergeGeometries(parts);
  const uniforms = { uReach: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 0 } };
  const line = (hull: boolean) =>
    new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms,
        transparent: true,
        side: hull ? BackSide : FrontSide,
        depthWrite: !hull,
        vertexShader: /* glsl */ `attribute float along; uniform float uReach, uTime; varying float vAlong, vBead;
      void main() {
        vAlong = along;
        float lit = 1.0 - smoothstep(uReach - 0.02, uReach + 0.02, along);
        vBead = lit * pow(0.5 + 0.5 * cos((along - uTime * 0.55) * 15.0), 6.0);
        vec3 p = position + normal * (${RADIUS} * (mix(-0.35, 0.0, lit) + vBead * 0.75) ${hull ? '+ 0.011' : ''});
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
        fragmentShader: /* glsl */ `uniform float uReach, uAlpha; varying float vAlong, vBead;
      void main() {
        ${
          hull
            ? 'if (vAlong > uReach) discard; gl_FragColor = vec4(0.078, 0.129, 0.239, uAlpha);'
            : 'vec3 sun = mix(vec3(1.0, 0.769, 0.18), vec3(1.0, 0.96, 0.78), vBead); gl_FragColor = vAlong > uReach ? vec4(1.0, 1.0, 1.0, uAlpha * 0.7) : vec4(sun, uAlpha);'
        }
      }`,
      }),
    );
  const root = new Group();
  root.add(line(true), line(false));
  const stops = marks.map((_, i) => {
    const o = new Object3D();
    o.position.copy(points[points.length - stations + i]);
    o.position.y -= 0.05;
    root.add(o);
    return o;
  });

  return {
    root,
    stops,
    /** Is the light already at this load? */
    lit: (i: number) => uniforms.uReach.value >= marks[i] - 0.06,
    update(loads: number, alpha: number, dt: number, time: number, calm: boolean) {
      const goal = alpha > 0.5 && loads > 0 ? marks[loads - 1] + 0.05 : 0,
        reach = uniforms.uReach;
      reach.value = calm ? goal : approach(reach.value, goal, 3.2, dt);
      uniforms.uAlpha.value = alpha;
      uniforms.uTime.value = calm ? 0 : time % 1000;
      root.visible = alpha > 0.001;
    },
  };
}
