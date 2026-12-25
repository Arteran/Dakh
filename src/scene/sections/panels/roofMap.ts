import {
  Color,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Object3D,
  PlaneGeometry,
} from 'three';
import { clamp01, lerp, ramp } from '@/lib/math';
import type { PanelCount } from '@/types/choices';
import type { HouseModel } from '@/types/scene';
import { PANEL_GRID as CELL } from '@/scene/model/plan';
import { CELLS, DAY, STEPS, measureLight, type SlopeLight } from './sunMap';

/** Colours of the map: [direct sun, colour]. Shade is the blue of the evening sky, full light is the sun of the design system. */
const SCALE: [number, Color][] = [
  [0, new Color('#1f2d62')],
  [0.08, new Color('#6c79ae')],
  [0.3, new Color('#a9b0cf')],
  [0.6, new Color('#ffd76a')],
  [1, new Color('#ffc42e')],
];
function lightColor(light: number, out: Color): Color {
  let i = 1;
  while (i < SCALE.length - 1 && SCALE[i][0] < light) i++;
  const [a, from] = SCALE[i - 1],
    [b, to] = SCALE[i];
  return out.lerpColors(from, to, clamp01((light - a) / (b - a)));
}

/** The light of one slope through the day, painted with the colours of the roof map. */
export function dayGradient(light: SlopeLight) {
  const color = new Color();
  const stops = Array.from({ length: STEPS }, (_, step) => {
    const cells = light.cells.subarray(step * CELLS, (step + 1) * CELLS);
    const mean = cells.reduce((sum, cell) => sum + cell, 0) / CELLS;
    return `${lightColor(mean, color).getStyle()} ${((step / (STEPS - 1)) * 100).toFixed(1)}%`;
  });
  return `linear-gradient(90deg, ${stops.join(', ')})`;
}

/** Just above the tiles and below the panels, so a panel lands on its cell. */
const HEIGHT = 0.047;

export interface RoofMap {
  south: SlopeLight;
  north: SlopeLight;
  /** Points for the names of the slopes. */
  southAt: Object3D;
  northAt: Object3D;
  /**
   * hour colours the cells, weight 0..1 lays them out from the west to the east.
   * The south slope shows only the places of the chosen panels, the same ones that are outlined at dawn.
   */
  draw(hour: number, weight: number, count: PanelCount, still: boolean): void;
}

/** Light map on both slopes: one tinted cell for each place where a panel could lie. */
export function createRoofMap(house: HouseModel, extras: Group): RoofMap {
  const lid = house.southSlope;
  house.root.updateMatrixWorld(true);
  // The north slope mirrors the south one: the same frame turned around the vertical line through the ridge
  const southFrame = lid.matrixWorld.clone(),
    ridge = new Matrix4().copyPosition(southFrame);
  const northFrame = ridge
    .clone()
    .multiply(new Matrix4().makeRotationY(Math.PI))
    .multiply(ridge.clone().invert())
    .multiply(southFrame);
  const slopes = [southFrame, northFrame].map((frame) => {
    const group = new Group();
    group.matrixAutoUpdate = false;
    group.matrix.copy(frame);
    extras.add(group);
    return { group, light: measureLight(house.root, frame, lid) };
  });

  const plane = new PlaneGeometry(CELL.w, CELL.d).rotateX(-Math.PI / 2);
  const paint = new MeshBasicMaterial({
    transparent: true,
    opacity: 0.9,
    toneMapped: false,
    depthWrite: false,
  });
  const meshes = slopes.map(({ group }) => {
    const mesh = new InstancedMesh(plane, paint, CELLS);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  });
  const at = (group: Group, x: number, z: number) => {
    const o = new Object3D();
    o.position.set(x, HEIGHT, z);
    group.add(o);
    return o;
  };

  const m = new Matrix4(),
    color = new Color();
  let lastHour = -1,
    lastWeight = -1,
    lastCount = 0;
  const map: RoofMap = {
    south: slopes[0].light,
    north: slopes[1].light,
    southAt: at(slopes[0].group, 2.5 * CELL.dx, CELL.top),
    northAt: at(slopes[1].group, 2.5 * CELL.dx, CELL.top + 1.5 * CELL.dz),
    draw(hour, weight, count, still) {
      if (hour !== lastHour) {
        lastHour = hour;
        const s = Math.min(STEPS - 1, Math.max(0, (hour - DAY.from) / DAY.step)),
          a = Math.floor(s),
          b = Math.min(STEPS - 1, a + 1);
        meshes.forEach((mesh, k) => {
          const { cells } = slopes[k].light;
          for (let i = 0; i < CELLS; i++)
            mesh.setColorAt(
              i,
              lightColor(lerp(cells[a * CELLS + i], cells[b * CELLS + i], s - a), color),
            );
          mesh.instanceColor!.needsUpdate = true;
        });
      }
      const shown = still ? (weight > 0.1 ? 1 : 0) : weight;
      if (shown === lastWeight && count === lastCount) return;
      lastWeight = shown;
      lastCount = count;
      meshes.forEach((mesh, k) => {
        for (let i = 0; i < CELLS; i++) {
          const col = i % CELL.cols,
            row = (i / CELL.cols) | 0,
            order = (k ? CELL.cols - 1 - col : col) + row;
          // The whole map is out before the first panel touches the roof
          const isUsed = k === 1 || i < count;
          const size = isUsed
            ? Math.max(1e-4, ramp(shown, 0.015 * order, 0.015 * order + 0.08))
            : 1e-4;
          m.makeScale(size, 1, size).setPosition(
            (col - (CELL.cols - 1) / 2) * CELL.dx,
            HEIGHT,
            CELL.top + row * CELL.dz,
          );
          mesh.setMatrixAt(i, m);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
    },
  };
  // The cells need their colours from the start: a mesh that gets them later has its material compiled again, in the middle of the scroll
  map.draw(DAY.from, 0, 12, false);
  return map;
}
