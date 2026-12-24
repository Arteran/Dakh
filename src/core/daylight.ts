import { Color, DirectionalLight, Group, HemisphereLight, Vector3 } from 'three';
import { lerp, ramp } from './math';

export const SUNRISE = 6;
export const SUNSET = 19.2;

/** Unit vector from the house to the sun. East is +x, south is +z. */
export function sunDirection(hour: number, out = new Vector3()): Vector3 {
  const a = ((hour - SUNRISE) / (SUNSET - SUNRISE)) * Math.PI;
  return out.set(Math.cos(a) * 1.1, Math.max(0.24, Math.sin(a) * 1.05), 0.62).normalize();
}

const MOON = new Vector3(-0.5, 0.8, 0.5).normalize();
const LOW = new Color('#ffb36b'), HIGH = new Color('#fff4e2'), MOONLIGHT = new Color('#8fb0ff');
const SKY_DAY = new Color('#cfe6ff'), SKY_NIGHT = new Color('#33497f');
const GROUND_DAY = new Color('#b9a88a'), GROUND_NIGHT = new Color('#141b33');

export function createDaylight() {
  const root = new Group();
  const key = new DirectionalLight('#fff', 3);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  Object.assign(key.shadow.camera, { left: -4.2, right: 4.2, top: 4.2, bottom: -4.2, near: 1, far: 20 });
  const sky = new HemisphereLight('#fff', '#888', 1);
  root.add(key, key.target, sky);
  const dir = new Vector3();
  return {
    root,
    set(hour: number) {
      const night = ramp(hour, 19.4, 20.6), day = 1 - ramp(hour, 17.6, 19.2);
      sunDirection(hour, dir);
      const height = ramp(dir.y, 0.25, 0.75);
      if (hour < 19.3) { key.color.copy(LOW).lerp(HIGH, height); key.intensity = lerp(2.6, 3.4, height) * day; }
      else { dir.copy(MOON); key.color.copy(MOONLIGHT); key.intensity = 0.75 * night; }
      key.position.copy(dir).multiplyScalar(10);
      const n = ramp(hour, 17.5, 20.2);
      sky.color.copy(SKY_DAY).lerp(SKY_NIGHT, n); sky.groundColor.copy(GROUND_DAY).lerp(GROUND_NIGHT, n);
      sky.intensity = lerp(1.5, 0.55, n);
    },
  };
}
