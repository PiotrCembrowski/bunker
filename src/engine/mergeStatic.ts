import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Merge every still mesh under `root` into one mesh per material (and shadow
 * setting), baked into `root`'s space, to cut draw calls: the yard is ~100
 * little meshes but only a dozen materials. Subtrees in `keep` (animated or
 * resized at runtime) and instanced meshes are left alone.
 */
export function mergeStatic(root: THREE.Object3D, keep: THREE.Object3D[] = []): void {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const kept = new Set(keep);
  const groups = new Map<string, { material: THREE.Material; cast: boolean; receive: boolean; geos: THREE.BufferGeometry[] }>();
  const victims: THREE.Mesh[] = [];

  const visit = (o: THREE.Object3D) => {
    if (kept.has(o)) return;
    if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !Array.isArray(o.material) && o.visible) {
      const src = o.geometry as THREE.BufferGeometry;
      let g = src.index ? src.toNonIndexed() : src.clone();
      for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
      if (!g.attributes.normal) g.computeVertexNormals();
      g.morphAttributes = {};
      g.clearGroups();
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
      // A mirrored transform flips the winding; turn the triangles back.
      if (o.matrixWorld.determinant() < 0) g = flipWinding(g);
      const m = o.material as THREE.Material;
      const key = `${m.uuid}|${o.castShadow ? 1 : 0}|${o.receiveShadow ? 1 : 0}`;
      let entry = groups.get(key);
      if (!entry) groups.set(key, (entry = { material: m, cast: o.castShadow, receive: o.receiveShadow, geos: [] }));
      entry.geos.push(g);
      victims.push(o);
    }
    for (const c of o.children) visit(c);
  };
  visit(root);

  for (const v of victims) {
    v.removeFromParent();
    if (!(v.geometry as THREE.BufferGeometry).userData.shared) v.geometry.dispose();
  }
  // Drop the now-empty groups left behind.
  const prune = (o: THREE.Object3D) => {
    for (const c of [...o.children]) {
      if (kept.has(c)) continue;
      prune(c);
      if (c.type === 'Group' && c.children.length === 0) c.removeFromParent();
    }
  };
  prune(root);

  for (const { material, cast, receive, geos } of groups.values()) {
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    merged.computeBoundingSphere();
    const mesh = new THREE.Mesh(merged, material);
    mesh.name = `merged:${material.name || (material as THREE.MeshStandardMaterial).color?.getHexString() || 'mat'}`;
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    root.add(mesh);
  }
}

function flipWinding(g: THREE.BufferGeometry): THREE.BufferGeometry {
  for (const name of ['position', 'normal'] as const) {
    const a = g.attributes[name] as THREE.BufferAttribute;
    const arr = a.array as Float32Array;
    for (let i = 0; i < a.count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const t = arr[(i + 1) * 3 + k]!;
        arr[(i + 1) * 3 + k] = arr[(i + 2) * 3 + k]!;
        arr[(i + 2) * 3 + k] = t;
      }
    }
    a.needsUpdate = true;
  }
  return g;
}
