import { Group, MeshBasicMaterial, type Mesh } from 'three';
import type { PanelCount } from '@/types/choices';
import { Batch, box, place } from '@/scene/model/geo';
import { HOUSE, HX, PANEL_GRID, SLOPE } from '@/scene/model/plan';

const { cols: COLS, rows: ROWS, dx: DX, dz: DZ, top: TOP } = PANEL_GRID,
  LIFT = 0.056,
  LINE = 0.016;

/** Fitter's marks on the bare south slope: the outline of the panels that will be laid at 10:00. */
export function createMarks() {
  const root = new Group(),
    ink = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  root.position.set(HX, HOUSE.ridgeY, HOUSE.ridgeZ);
  root.rotation.x = SLOPE;
  // Drawn from the east edge, where the sun comes up
  const pen = new Group();
  pen.position.x = (COLS / 2) * DX;
  root.add(pen);
  const width = COLS * DX,
    start = TOP - DZ / 2,
    sets = new Map<number, Mesh>();
  for (let rows = 1; rows <= ROWS; rows++) {
    const lines = new Batch(),
      depth = rows * DZ;
    for (let r = 0; r <= rows; r++)
      lines.add(
        box(width + LINE, 0.004, LINE),
        '#fff1c9',
        place([-width / 2, LIFT, start + r * DZ]),
      );
    for (let c = 0; c <= COLS; c++)
      lines.add(box(LINE, 0.004, depth), '#fff1c9', place([-c * DX, LIFT, start + depth / 2]));
    const mesh = lines.build(ink);
    mesh.castShadow = mesh.receiveShadow = false;
    sets.set(rows * COLS, mesh);
    pen.add(mesh);
  }
  return {
    root,
    choose(count: PanelCount) {
      sets.forEach((mesh, n) => {
        mesh.visible = n === count;
      });
    },
    /** 0 = nothing, 1 = the whole grid. */
    draw(k: number) {
      root.visible = k > 0.001;
      pen.scale.x = Math.max(k, 0.001);
    },
  };
}
