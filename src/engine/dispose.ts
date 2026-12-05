import * as THREE from 'three';

/**
 * Free GPU resources under `root` that belong to it. Geometries and materials
 * from the kit caches carry `userData.shared` and are kept for reuse.
 */
export function disposeObject(root: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  root.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.Points || o instanceof THREE.Line) {
      const g = o.geometry as THREE.BufferGeometry;
      if (!g.userData.shared) geos.add(g);
      const list = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of list as THREE.Material[]) if (!m.userData.shared) mats.add(m);
      if (o instanceof THREE.InstancedMesh) o.dispose();
    }
    if (o instanceof THREE.Light) o.dispose();
  });
  for (const g of geos) g.dispose();
  for (const m of mats) {
    for (const v of Object.values(m)) if (v instanceof THREE.Texture) v.dispose();
    m.dispose();
  }
  root.removeFromParent();
}
