import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial, Object3D } from 'three';
import { approach, smooth } from '../core/math';
import type { AnchorName, HouseModel } from '../core/types';

/** Grey-box stand-in with the final proportions. The detailed model replaces this file. */
export function createHouse(): HouseModel {
  const root = new Group();
  const mat = (color: string) => new MeshStandardMaterial({ color, roughness: 0.9 });
  const box = (parent: Object3D, size: [number, number, number], pos: [number, number, number], material: MeshStandardMaterial) => {
    const m = new Mesh(new BoxGeometry(...size), material); m.position.set(...pos); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const wall = mat('#d9d9d6'), glow = new MeshStandardMaterial({ color: '#8a9096', emissive: new Color('#ffb04d'), emissiveIntensity: 0 }), far = glow.clone();
  box(root, [5.2, 0.3, 4.4], [0, -0.15, 0], mat('#a9b0a4'));
  box(root, [2, 1.1, 1.54], [-0.35, 0.55, 0.32], wall);
  const front = box(root, [2, 1.1, 0.06], [-0.35, 0.55, 1.12], wall);
  [-0.95, 0.25].forEach((x) => box(front, [0.42, 0.42, 0.04], [x + 0.35, 0.05, 0.03], glow));
  const slope = Math.atan2(0.75, 0.8), roofMat = mat('#8f8a86');
  const south = new Group(); south.position.set(-0.35, 1.86, 0.35); south.rotation.x = slope; root.add(south);
  const north = new Group(); north.position.copy(south.position); north.rotation.set(slope, Math.PI, 0, 'YXZ'); root.add(north);
  [south, north].forEach((g) => box(g, [2.3, 0.08, 1.24], [0, 0, 0.62], roofMat));
  box(root, [0.24, 0.7, 0.24], [0.27, 1.8, -0.07], roofMat);
  const panel = mat('#2b3b52');
  const panels = Array.from({ length: 18 }, (_, i) => box(south, [0.34, 0.03, 0.34], [-0.9 + (i % 6) * 0.36, 0.07, 0.26 + Math.floor(i / 6) * 0.36], panel));
  [[1.85, -1.1], [-1.9, -1.35]].forEach(([x, z]) => { const n = box(root, [1, 1.1, 0.9], [x, 0.55, z], wall); box(n, [0.5, 0.3, 0.04], [0, 0.05, 0.45], far); });
  const at: Record<AnchorName, [number, number, number]> = {
    roof: [-0.35, 1.5, 0.8], ridge: [-0.35, 1.9, 0.35], chimney: [0.27, 2.2, -0.07], battery: [-1.05, 0.5, -0.25], inverter: [-0.75, 0.6, -0.3], fridge: [0.37, 0.5, -0.2],
    lamp: [-0.3, 0.85, 0.35], router: [0, 0.6, -0.3], door: [-0.35, 0.4, 1.16], tree: [1.55, 1, 1.15], neighbor: [1.85, 1.2, -1.1],
  };
  const anchors = Object.fromEntries(Object.entries(at).map(([k, v]) => { const o = new Object3D(); o.position.set(...v); root.add(o); return [k, o]; })) as Record<AnchorName, Object3D>;
  let shown = 12;
  return {
    root, anchors,
    apply(s, app, dt) {
      shown = approach(shown, app.panelCount, 5, dt);
      panels.forEach((m, i) => { const e = smooth(s.panels * 19 - i) * smooth(shown - i); m.visible = e > 0.01; m.scale.setScalar(Math.max(e, 0.001)); m.position.y = 0.07 + (1 - e); });
      front.scale.y = Math.max(0.001, 1 - s.open); front.position.y = 0.55 * (1 - s.open); front.visible = s.open < 0.99;
      glow.emissiveIntensity = s.home * 1.6; far.emissiveIntensity = s.neighbors * app.gridPower * 1.6;
    },
  };
}
