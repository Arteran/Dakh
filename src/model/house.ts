import { Group, Object3D } from 'three';
import { reflectedSky, keyDirection } from '../core/daylight';
import { clamp01, lerp, smooth } from '../core/math';
import type { AnchorName, HouseModel } from '../core/types';
import { Batch } from './geo';
import { createHome } from './home';
import { batteryCharge, createInterior } from './interior';
import { createGrass, garden, land } from './island';
import { material, world } from './materials';
import { createNeighbors } from './neighbors';
import { createPanels } from './panels';
import { HOUSE as H, HX, LIFT, SLOPE } from './plan';
import { createPlants, flowers } from './plants';

/** The whole diorama. Static parts are merged, so it costs a few dozen draw calls. */
export function createHouse(): HouseModel {
  const root = new Group(),
    ground = new Batch(),
    yard = new Batch(),
    matte = material({});
  const home = createHome(),
    interior = createInterior(),
    neighbors = createNeighbors(),
    plants = createPlants(yard);
  land(ground);
  garden(yard);
  flowers(yard, '#5b4030');
  root.add(
    ground.build(matte),
    yard.build(matte),
    createGrass(),
    plants.root,
    home.root,
    interior.root,
    neighbors.root,
  );
  const lay = createPanels(home.lid);

  const anchor = (parent: Object3D, x: number, y: number, z: number) => {
    const o = new Object3D();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const inside = (k: keyof typeof interior.at) => {
    const [x, y, z] = interior.at[k];
    return anchor(interior.root, x, y, z);
  };
  const anchors: Record<AnchorName, Object3D> = {
    ridge: anchor(root, HX, H.ridgeY + 0.06, H.ridgeZ),
    battery: inside('battery'),
    fridge: inside('fridge'),
    lamp: inside('lamp'),
    router: inside('router'),
  };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let hour = -1,
    open = -1;

  return {
    root,
    anchors,
    southSlope: home.lid,
    apply(s, app, dt, time) {
      // Opening: the roof slope lifts first, then the wall slides down. Both run on s.open, so they scrub.
      const lift = smooth(s.open / 0.7),
        sink = smooth((s.open - 0.12) / 0.88),
        drop = sink * (H.eave + 0.04);
      home.wallGroup.position.y = -drop;
      home.wallGroup.visible = s.open < 0.995;
      const angle = SLOPE - lift * LIFT;
      home.lid.rotation.x = angle;
      world.uDrop.value = drop;
      world.uLid.value = lerp(
        H.eave,
        H.ridgeY - (H.z1 - H.ridgeZ) * Math.tan(angle) - 0.05,
        clamp01(lift * 1.2),
      );

      const t = calm.matches ? 0 : time;
      world.uTime.value = t;
      plants.sway(t);
      world.uHome.value = s.home;
      home.bulb.emissiveIntensity = s.home * 3;
      interior.shade.emissiveIntensity = s.home * 1.7;
      interior.uniforms.uCharge.value = batteryCharge(s.hour);
      interior.uniforms.uTime.value = t;
      keyDirection(s.hour, world.uSun.value);
      reflectedSky(s.hour, world.uSkyTop.value, world.uSkyLow.value, world.uSunColor.value);
      neighbors.light(s.neighbors, app.gridPower, dt);
      const laid = lay(s.panels, app.panelCount, dt),
        turned = s.hour !== hour || s.open !== open;
      hour = s.hour;
      open = s.open;
      return laid || turned;
    },
  };
}
