import { Color, DirectionalLight, Group, HemisphereLight, Vector3 } from 'three';
import { clamp01, lerp, ramp } from '@/lib/math';

export const SUNRISE = 6;
export const SUNSET = 19.2;

/** Unit vector from the house to the sun. East is +x, south is +z. */
export function sunDirection(hour: number, out = new Vector3()): Vector3 {
  const a = ((hour - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI;
  return out.set(Math.cos(a) * 1.1, Math.max(0.24, Math.sin(a) * 1.05), 0.62).normalize();
}

/** hour, key colour + intensity, light from the sky, light from the ground, their intensity, reflected sky top and horizon */
type Row = [number, string, number, string, string, number, string, string];
const TABLE: Row[] = [
  [6.0, '#ff8a4a', 0.0, '#8f8fc8', '#7d6a72', 1.0, '#8f9fd0', '#ffc59a'],
  [7.4, '#ffa862', 4.0, '#b9bdea', '#d79a72', 1.4, '#7f9fd6', '#ffd0a0'],
  [10.0, '#ffe8c6', 3.7, '#c4dcff', '#b0a67e', 1.5, '#4b8bd0', '#c4def0'],
  [13.0, '#fff4e0', 3.9, '#bcdcff', '#b4ac84', 1.5, '#3a80cc', '#bcdcf0'],
  [16.0, '#ffe0ac', 3.8, '#c6d8f6', '#bda27a', 1.45, '#5a8fc8', '#ecd8b6'],
  [18.0, '#ff9c62', 4.1, '#aaa0d8', '#c08c74', 1.3, '#6f70b8', '#ffa872'],
  [18.9, '#ff5a36', 1.3, '#8076b8', '#8a5a62', 1.25, '#55508f', '#f08a68'],
  [19.25, '#ff4a34', 0.0, '#6f73b0', '#4d4260', 1.3, '#3f4684', '#b4718a'],
  [20.5, '#a9c0f4', 1.5, '#7186c4', '#3a4062', 1.25, '#1c2c60', '#56649c'],
  [23.0, '#b4c9f8', 1.75, '#667cba', '#2c345a', 1.1, '#101c44', '#3a4c84'],
  [24.0, '#b4c9f8', 1.75, '#667cba', '#2c345a', 1.1, '#101c44', '#3a4c84'],
];
const KEYS = TABLE.map(([hour, key, power, sky, ground, fill, top, low]) => ({
  hour,
  power,
  fill,
  key: new Color(key),
  sky: new Color(sky),
  ground: new Color(ground),
  top: new Color(top),
  low: new Color(low),
}));

const MOONRISE = 19.25;
const MOON = new Vector3(-0.55, 0.8, 0.62).normalize();

/** Direction of whatever casts the shadows: the sun by day, the moon by night. */
export function keyDirection(hour: number, out = new Vector3()): Vector3 {
  return hour < MOONRISE ? sunDirection(hour, out) : out.copy(MOON);
}

const found = { a: KEYS[0], b: KEYS[1], t: 0 };
function at(hour: number) {
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].hour <= hour) i++;
  found.a = KEYS[i];
  found.b = KEYS[i + 1];
  found.t = clamp01((hour - found.a.hour) / (found.b.hour - found.a.hour));
  return found;
}

/** Colours of the sky as seen in glass, and the strength of the sun or moon in it. */
export function reflectedSky(hour: number, top: Color, low: Color, sun: Color) {
  const { a, b, t } = at(hour);
  top.lerpColors(a.top, b.top, t);
  low.lerpColors(a.low, b.low, t);
  sun.lerpColors(a.key, b.key, t).multiplyScalar(lerp(a.power, b.power, t) * 0.25);
}

/** One shadow-casting key light, a sky dome, and a faint shadowless light that models the shaded side. */
export function createDaylight() {
  const root = new Group();
  const key = new DirectionalLight('#fff', 3),
    fill = new DirectionalLight('#fff', 0.4),
    sky = new HemisphereLight('#fff', '#888', 1);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  Object.assign(key.shadow.camera, {
    left: -3.7,
    right: 3.7,
    top: 3.5,
    bottom: -3.5,
    near: 2,
    far: 18,
  });
  root.add(key, key.target, fill, sky);
  const dir = new Vector3();
  return {
    root,
    set(hour: number) {
      const { a, b, t } = at(hour);
      keyDirection(hour, dir);
      key.color.lerpColors(a.key, b.key, t);
      key.intensity = lerp(a.power, b.power, t);
      key.position.copy(dir).multiplyScalar(10);
      // Shadows are sharp at noon and softer when the sun is low or the moon is up
      key.shadow.radius = lerp(5.5, 2.6, ramp(dir.y, 0.25, 0.8) * (1 - ramp(hour, 19, 19.3)));
      sky.color.lerpColors(a.sky, b.sky, t);
      sky.groundColor.lerpColors(a.ground, b.ground, t);
      sky.intensity = lerp(a.fill, b.fill, t);
      fill.color.copy(sky.color);
      fill.intensity = sky.intensity * 0.45;
      fill.position.set(-dir.x * 8, 4, 6);
    },
  };
}
