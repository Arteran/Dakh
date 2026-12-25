import type { Material, Mesh, Object3D } from 'three';

/** Frees what the graphics card keeps for these objects. */
export function disposeTree(root: Object3D) {
  root.traverse((object) => {
    const { geometry, material } = object as Partial<Mesh>;
    geometry?.dispose();
    const materials: Material[] = material ? [material].flat() : [];
    materials.forEach((item) => item.dispose());
  });
}
