import * as THREE from 'three';
import { mergeStatic } from '../../engine/mergeStatic';
import { C } from './palette';
import { mat } from './materials';
import { coneGeo } from './geometry';
import { at, box } from './primitives';
import { rr, srand } from './rand';
import { homeowner } from './characters';
import { bush, dirtPile, fence, ghostDerrick, hole, house, shed, tree, wheelbarrow } from './yard';

export interface YardLayoutOpts {
  houseX?: number;
  houseZ?: number;
  houseS?: number;
  fenceX?: number;
  fenceN?: number;
  shedX?: number;
  treeX?: number;
  wbX?: number;
  bushX?: number;
  /** Faint future-derrick outline at this x (desktop). */
  derrickX?: number;
}

export interface YardHandles {
  homeowner: THREE.Group;
  ground: THREE.Mesh;
  dirt: THREE.Object3D;
}

/** Desktop layout from the reference `yard_d` job. */
export const DESKTOP_YARD: YardLayoutOpts = {
  houseX: -4.6,
  houseS: 0.85,
  fenceX: -2.6,
  fenceN: 18,
  shedX: 4.9,
  treeX: 2.2,
  wbX: 2.3,
  bushX: -3.2,
  derrickX: 6.0,
};

/**
 * The backyard strip (reference `yard`): ground slab, grass tufts, hole +
 * ladder, homeowner, dirt pile, house, fence, shed, tree, wheelbarrow, bushes.
 * `W` is the visible width in world units; the ground's front edge is z = 0.
 */
export function yardLayout(W: number, holeX: number, o: YardLayoutOpts = {}): THREE.Group {
  srand(7);
  const g = new THREE.Group();
  g.name = 'yard';
  const ground = at(box(W + 6, 0.4, 12, C.grass, { r: 0.95 }), 0, -0.2, -6);
  ground.name = 'ground';
  g.add(ground);

  const tufts = new THREE.InstancedMesh(coneGeo(0.05, 0.16, 5), mat(C.grassD), 26);
  tufts.name = 'tufts';
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 26; i++) {
    m4.makeTranslation(rr(-W / 2, W / 2), 0.07, rr(-6, -0.2));
    tufts.setMatrixAt(i, m4);
  }
  tufts.castShadow = true;
  tufts.receiveShadow = true;
  g.add(tufts);

  const holeG = hole(0.92, 0.8);
  holeG.position.set(holeX, 0, -0.42);
  g.add(holeG);
  const ho = at(homeowner(), holeX - 1.05, 0, -0.75, 0, 0.45, 0, 0.62);
  g.add(ho);
  // Wrapped so callers can grow the pile without touching dirtPile's own scale.
  const dp = new THREE.Group();
  dp.name = 'dirt-pile';
  dp.add(dirtPile(1.1));
  dp.position.set(holeX + 1.35, 0, -0.9);
  g.add(dp);
  g.add(at(house(), o.houseX ?? -2.7, 0, o.houseZ ?? -3.6, 0, 0.32, 0, o.houseS ?? 0.78));
  g.add(at(fence(o.fenceN ?? 12), o.fenceX ?? -0.9, 0, -3.1, 0, 0, 0, 0.8));
  g.add(at(shed(), o.shedX ?? 3.25, 0, -2.9, 0, -0.35, 0, 0.85));
  const tr = tree(0.9);
  tr.position.set(o.treeX ?? 1.2, 0, -4.4);
  g.add(tr);
  g.add(at(wheelbarrow(), o.wbX ?? 2.5, 0, -1.25, 0, -0.6, 0, 0.75));
  for (const [x, z] of [
    [-3.6, -1.4],
    [o.bushX ?? -1.9, -2.6],
    [3.9, -1.5],
  ] as const) {
    const b = bush(0.8);
    b.position.set(x, 0, z);
    g.add(b);
  }
  const ghost = o.derrickX !== undefined ? at(ghostDerrick(), o.derrickX, 0, -2.4) : null;
  if (ghost) g.add(ghost);

  // Everything that never moves becomes one mesh per material (~100 → ~15 draws).
  mergeStatic(g, [ho, dp, ground, tufts, ...(ghost ? [ghost] : [])]);
  const handles: YardHandles = { homeowner: ho, ground, dirt: dp };
  g.userData.handles = handles;
  return g;
}
