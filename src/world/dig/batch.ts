import * as THREE from 'three';
import type { Part } from '../kit/soil';

export interface BatchOpts {
  castShadow?: boolean;
  receiveShadow?: boolean;
  renderOrder?: number;
}

const WHITE = new THREE.Color(1, 1, 1);

/**
 * A set of InstancedMeshes (one per Part) filled together: one instance per
 * tile. Refilled from scratch for the visible window, so only visible rows
 * ever hold instances. Geometry and materials stay shared.
 */
export class Batch {
  readonly meshes: THREE.InstancedMesh[];
  private n = 0;

  constructor(
    parts: readonly Part[],
    readonly capacity: number,
    o: BatchOpts = {},
  ) {
    this.meshes = parts.map((p) => {
      const m = new THREE.InstancedMesh(p.geometry, p.material, capacity);
      m.name = `batch:${p.name}`;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      m.setColorAt(0, WHITE);
      m.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      m.castShadow = o.castShadow ?? p.castShadow;
      m.receiveShadow = o.receiveShadow ?? true;
      m.renderOrder = o.renderOrder ?? 0;
      // The window keeps instances on screen; skip per-mesh bounds work.
      m.frustumCulled = false;
      m.count = 0;
      m.visible = false;
      return m;
    });
  }

  get size(): number {
    return this.n;
  }

  begin(): void {
    this.n = 0;
  }

  push(matrix: THREE.Matrix4, color: THREE.Color = WHITE): void {
    if (this.n >= this.capacity) return;
    for (const m of this.meshes) {
      m.setMatrixAt(this.n, matrix);
      m.setColorAt(this.n, color);
    }
    this.n++;
  }

  end(): void {
    for (const m of this.meshes) {
      m.count = this.n;
      m.visible = this.n > 0;
      if (!this.n) continue;
      m.instanceMatrix.clearUpdateRanges();
      m.instanceMatrix.addUpdateRange(0, this.n * 16);
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.clearUpdateRanges();
      m.instanceColor!.addUpdateRange(0, this.n * 3);
      m.instanceColor!.needsUpdate = true;
    }
  }

  addTo(parent: THREE.Object3D): this {
    for (const m of this.meshes) parent.add(m);
    return this;
  }

  dispose(): void {
    for (const m of this.meshes) {
      m.removeFromParent();
      m.dispose();
    }
  }
}

/** A Part from a geometry/material pair (for decals and overlays). */
export const part = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material, castShadow = false): Part => ({
  name,
  geometry,
  material,
  castShadow,
});
