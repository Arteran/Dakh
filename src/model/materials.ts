import {
  Color,
  DoubleSide,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  ShaderChunk,
  Vector3,
  Vector4,
} from 'three';
import {
  EAST_WINDOWS,
  FRONT_WINDOWS,
  HOUSE as H,
  HX,
  LAMP,
  STREET_LAMP,
  WEST_WINDOWS,
  WINDOW,
} from './plan';

/** Values shared by every material. house.apply() writes them once per frame. */
export const world = {
  uTime: { value: 0 },
  uSun: { value: new Vector3(0, 1, 0) },
  uSunColor: { value: new Color() },
  uSkyTop: { value: new Color() },
  uSkyLow: { value: new Color() },
  /** Light in the visitor's house. */
  uHome: { value: 0 },
  /** How far the front wall has sunk, and the height of the lifted eave. */
  uDrop: { value: 0 },
  uLid: { value: H.eave },
  /** Neighbour A, neighbour B, street lamp. */
  uGrid: { value: new Vector4() },
};

const f = (x: number) => x.toFixed(4);
const pane = (at: number, w: number) =>
  `rect(q, vec2(${f(at - w / 2)}, ${f(WINDOW.y - WINDOW.h / 2)}), vec2(${f(at + w / 2)}, ${f(WINDOW.y + WINDOW.h / 2)}), s)`;

/**
 * Light from the rooms, solved analytically instead of with shadow-casting lamps: a ray from the lamp
 * to the shaded point must pass through a window or the open front, so the lawn gets real window-shaped patches.
 */
const LIGHTS = /* glsl */ `
uniform float uTime, uHome, uDrop, uLid; uniform vec4 uGrid;
uniform vec3 uSun, uSunColor, uSkyTop, uSkyLow;
varying vec3 vW;
float rect(vec2 p, vec2 a, vec2 b, float s) { vec2 r = smoothstep(a - s, a + s, p) * (1.0 - smoothstep(b - s, b + s, p)); return r.x * r.y; }
float lampAt(vec3 at, vec3 n, float soft) { vec3 d = at - vW; float r = dot(d, d); return max(dot(n, d / sqrt(r)) + 0.15, 0.0) / (soft + r * 5.0); }
vec3 roomLight(vec3 n) {
  vec3 warm = vec3(1.0, 0.55, 0.22); float e = 0.0; vec3 sum = vec3(0.0);
  if (uHome > 0.001) {
    if (vW.x > ${f(H.x0 + 0.01)} && vW.x < ${f(H.x1 - 0.01)} && vW.z > ${f(H.z0 + 0.01)} && vW.z < ${f(H.z1 - 0.012)}) {
      vec3 d = vec3(${f(LAMP.x)}, ${f(LAMP.y)}, ${f(LAMP.z)}) - vW; float r = dot(d, d), l = dot(n, d / sqrt(r));
      #ifdef INDOOR
        e = 0.34 + 1.25 * max(l * 0.8 + 0.2, 0.0) / (0.42 + r * 1.15);
      #else
        e = smoothstep(0.0, 0.2, l) * (0.26 + 1.25 * l / (0.42 + r * 1.15));
      #endif
    } else {
      vec3 L = vec3(${f(HX)}, 1.32, ${f(H.ridgeZ)}), d = L - vW; float r = dot(d, d), l = max(dot(n, d / sqrt(r)), 0.0), m = 0.0;
      if (vW.z > ${f(H.z1 - 0.012)}) {
        float z = ${f(H.z1 - 0.03)}; vec2 q = mix(L.xy, vW.xy, (z - L.z) / (vW.z - L.z)); float s = 0.012 + 0.09 * (vW.z - z);
        m = rect(q, vec2(${f(H.x0 + 0.06)}, ${f(H.eave)} - uDrop), vec2(${f(H.x1 - 0.06)}, uLid), s + 0.03) * smoothstep(0.02, 0.2, uDrop);
        q.y += uDrop; m = max(m, ${FRONT_WINDOWS.map((w) => pane(w.x, w.w)).join(' + ')} + 0.4 * rect(q, vec2(${f(HX - 0.1)}, 0.58), vec2(${f(HX + 0.1)}, 0.72), s));
      } else if (vW.x > ${f(H.x1 - 0.01)}) {
        float x = ${f(H.x1 - 0.03)}; vec2 q = mix(L.zy, vW.zy, (x - L.x) / (vW.x - L.x)); float s = 0.012 + 0.09 * (vW.x - x);
        m = ${EAST_WINDOWS.map((w) => pane(w.z, w.w)).join(' + ')};
      } else if (vW.x < ${f(H.x0 + 0.01)}) {
        float x = ${f(H.x0 + 0.03)}; vec2 q = mix(L.zy, vW.zy, (x - L.x) / (vW.x - L.x)); float s = 0.012 + 0.09 * (x - vW.x);
        m = ${WEST_WINDOWS.map((w) => pane(w.z, w.w)).join(' + ')};
      }
      e = m * (l * 0.75 + 0.25) * 2.1 / (0.7 + r * 0.42);
      e += 0.16 * lampAt(vec3(${f(HX)}, 0.92, 1.36), n, 0.25) * step(${f(H.z1 - 0.012)}, vW.z);
    }
    sum += warm * e * uHome;
  }
  if (uGrid.x + uGrid.y + uGrid.z > 0.001) {
    float g = uGrid.x * (lampAt(vec3(1.78, 0.42, -0.36), n, 0.5) + lampAt(vec3(1.15, 0.42, -1.1), n, 0.7) * 0.6);
    g += uGrid.y * lampAt(vec3(-2.05, 0.42, -0.12), n, 0.5);
    g += uGrid.z * 0.85 * lampAt(vec3(${f(STREET_LAMP.x - 0.13)}, ${f(STREET_LAMP.y - 0.05)}, ${f(STREET_LAMP.z)}), n, 0.35);
    sum += vec3(1.0, 0.60, 0.28) * g * 0.5;
  }
  return sum;
}
vec3 skyIn(vec3 r) {
  vec3 c = mix(uSkyLow, uSkyTop, pow(clamp(r.y, 0.0, 1.0), 0.55));
  c = mix(c, uSkyLow * vec3(0.32, 0.36, 0.28), smoothstep(0.02, -0.12, r.y));
  float s = max(dot(r, uSun), 0.0);
  return c + uSunColor * (pow(s, 900.0) * 14.0 + pow(s, 50.0) * 1.1 + pow(s, 10.0) * 0.06);
}
`;

/** Fixed soft disk instead of three's per-pixel noise: no grain while the sun moves. */
const SHADOWS = ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\([\s\S]*?\) \* 0\.2;/,
  'shadow = 0.0; for (int i = 0; i < 16; i++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(i, 16, 0.6) * radius, shadowCoord.z)); shadow /= 16.0;',
);

export interface Extra {
  indoor?: boolean;
  /** Hides everything below the plinth, for the wall that slides into the ground. */
  sink?: boolean;
  /** Normals point out of a crown, so ignore which side of a leaf is seen. */
  leaf?: boolean;
  sway?: boolean;
  /** GLSL that may use diffuseColor, N (world normal), V (to camera) and glow. */
  surface?: string;
  head?: string;
  uniforms?: Record<string, { value: unknown }>;
}

export function material(params: MeshStandardMaterialParameters, extra: Extra = {}) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.86, ...params });
  if (extra.leaf) m.side = DoubleSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, world, extra.uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vW; varying vec2 vUvw; varying float vId; uniform float uTime;',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vUvw = uv; vId = 0.0;
        #ifdef USE_INSTANCING
          vId = float(gl_InstanceID);
          ${extra.sway ? 'float sw = sin(uTime * 1.6 + instanceMatrix[3].x * 2.3 + instanceMatrix[3].z * 1.7) + 0.4 * sin(uTime * 3.7 + vId); transformed.x += position.y * position.y * sw * 1.6;' : ''}
        #endif`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        { vec4 p = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        vW = (modelMatrix * p).xyz; }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#define WARMTH ${extra.indoor ? '0.0' : '0.5'}\n${extra.indoor ? '#define INDOOR' : ''}\n#include <common>\nvarying vec2 vUvw; varying float vId;\n${LIGHTS}\n${extra.head ?? ''}`,
      )
      .replace('#include <shadowmap_pars_fragment>', SHADOWS)
      .replace(
        '#include <clipping_planes_fragment>',
        extra.sink ? `if (vW.y < ${f(H.floor + 0.004)}) discard;` : '',
      )
      .replace(
        '#include <normal_fragment_begin>',
        extra.leaf
          ? ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')
          : '#include <normal_fragment_begin>',
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
        vec3 N = normalize((vec4(normal, 0.0) * viewMatrix).xyz), V = normalize(cameraPosition - vW), glow = vec3(0.0);
        ${extra.surface ?? ''}
        totalEmissiveRadiance += glow + roomLight(N) * mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.45))), WARMTH);`,
      );
  };
  const key = JSON.stringify([
    extra.indoor,
    extra.sink,
    extra.leaf,
    extra.sway,
    extra.surface,
    extra.head,
  ]);
  m.customProgramCacheKey = () => key;
  return m;
}

/** Window glass: sky reflection by day, a curtained warm room by night. lit is the light behind it. own: a window of the house that opens, seen from inside too. */
export const windowGlass = (lit: { value: number }, own = false, sink = false) =>
  material(
    { roughness: 0.25, vertexColors: false, color: '#26323d' },
    {
      sink,
      uniforms: { uLit: lit },
      head: 'uniform float uLit;',
      surface: /* glsl */ `
    float fr = 0.10 + 0.75 * pow(1.0 - abs(dot(N, V)), 4.0);
    vec2 u = vUvw; float side = smoothstep(0.20, 0.27, abs(u.x - 0.5)), fold = 0.86 + 0.14 * sin(u.x * 70.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.50, 0.47, 0.42) * fold, side * 0.55);
    glow = skyIn(reflect(-V, N)) * fr * (1.0 - 0.6 * uLit);
    vec3 room = mix(vec3(1.0, 0.33, 0.06), vec3(1.0, 0.50, 0.14), smoothstep(0.1, 0.95, u.y));
    glow += room * uLit * mix(1.35 - 0.7 * length(u - vec2(0.5, 0.75)), 0.72 * fold, side) * 1.05;
    ${own ? `if (dot(N, vec3(${f(HX)}, vW.y, ${f(H.ridgeZ)}) - vW) > 0.0) { glow = mix(uSkyLow, uSkyTop, 0.5) * 0.5; diffuseColor.rgb *= 0.5; }` : ''}`,
    },
  );

/** Solar cells: dark glass, thin conductors, sky and sun in the reflection. */
export const solarGlass = () =>
  material(
    { roughness: 1, vertexColors: false, color: '#0a1a38' },
    {
      surface: /* glsl */ `
    vec2 g = vUvw * vec2(6.0, 7.0), c = abs(fract(g) - 0.5), w = fwidth(g);
    vec2 id = floor(g); float hash = fract(sin(dot(id, vec2(12.7, 78.2)) + vId * 3.1) * 43758.5);
    float gap = max(smoothstep(0.465 - w.x, 0.465 + w.x, c.x), smoothstep(0.465 - w.y, 0.465 + w.y, c.y));
    gap = max(gap, smoothstep(0.86 - w.x, 0.86 + w.x, c.x + c.y));
    float bus = 1.0 - smoothstep(0.0, w.x * 3.0 + 0.02, abs(abs(fract(g.x) - 0.5) - 0.2));
    float fade = 1.0 - smoothstep(0.25, 0.6, max(w.x, w.y));
    diffuseColor.rgb = mix(diffuseColor.rgb * (0.8 + 0.6 * hash), vec3(0.12, 0.17, 0.26), gap * 0.7 * fade);
    diffuseColor.rgb += vec3(0.018, 0.026, 0.045) * bus * fade * (1.0 - gap);
    vec3 n = normalize(N + 0.022 * (vec3(fract(vId * 0.618), 0.5, fract(vId * 0.414)) - 0.5));
    float fr = 0.045 + 0.75 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
    glow = skyIn(reflect(-V, n)) * fr * (1.0 - 0.35 * gap);`,
    },
  );
