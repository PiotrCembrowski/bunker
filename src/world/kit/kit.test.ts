import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  ClockProp,
  ITEM_MODELS,
  LAYERS,
  ROOM_KINDS,
  brokenBlockParts,
  cat,
  cavityParts,
  diorama,
  geometryCacheSize,
  homeowner,
  item,
  materialCacheSize,
  mo,
  radio,
  room,
  soilBlockParts,
  yardLayout,
  DESKTOP_YARD,
  type HomeownerParts,
  type Tier,
} from './index';
import { disposeObject } from '../../engine/dispose';

function meshes(root: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) out.push(o);
  });
  return out;
}

/** Positions of every mesh in world space, rounded, as a determinism fingerprint. */
function fingerprint(root: THREE.Object3D): string {
  root.updateMatrixWorld(true);
  const v = new THREE.Vector3();
  return meshes(root)
    .map((m) => {
      m.getWorldPosition(v);
      const g = m.geometry.getAttribute('position');
      return `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}:${g?.count ?? 0}`;
    })
    .join('|');
}

function isFiniteBox(root: THREE.Object3D) {
  const b = new THREE.Box3().setFromObject(root);
  return !b.isEmpty() && [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].every(Number.isFinite);
}

describe('model kit', () => {
  it('builds every item model with meshes and a finite bounding box', () => {
    for (const m of ITEM_MODELS) {
      const g = item(m);
      expect(meshes(g).length, m).toBeGreaterThan(0);
      expect(isFiniteBox(g), m).toBe(true);
    }
  });

  it('item models are deterministic (seeded like the reference)', () => {
    for (const m of ITEM_MODELS) expect(fingerprint(item(m)), m).toBe(fingerprint(item(m)));
  });

  it('builds every room kind at every tier', () => {
    for (const k of ROOM_KINDS) {
      for (const t of [0, 1, 2] as Tier[]) {
        const r = room(k, t);
        expect(meshes(r).length, `${k}/${t}`).toBeGreaterThan(5);
        expect(isFiniteBox(r), `${k}/${t}`).toBe(true);
      }
    }
  });

  it('room tiers differ', () => {
    for (const k of ROOM_KINDS) expect(fingerprint(room(k, 0)), k).not.toBe(fingerprint(room(k, 2)));
  });

  it('reuses cached geometry and materials across builds', () => {
    item('pottery');
    room('bunks', 1);
    const g = geometryCacheSize();
    const m = materialCacheSize();
    for (let i = 0; i < 5; i++) {
      item('pottery');
      room('bunks', 1);
    }
    expect(geometryCacheSize()).toBe(g);
    expect(materialCacheSize()).toBe(m);
  });

  it('tags exactly the green-glow meshes for bloom', () => {
    const r = radio();
    const tagged = meshes(r).filter((o) => o.userData.bloom);
    expect(tagged.length).toBeGreaterThan(0);
    for (const o of meshes(r)) {
      const mat = o.material as THREE.MeshStandardMaterial;
      const glows = mat.emissive?.getHex() === 0x8cff3f && mat.emissiveIntensity > 0;
      expect(Boolean(o.userData.bloom)).toBe(glows);
    }
  });

  it('builds soil tiles as mergeable parts for every layer', () => {
    for (const L of LAYERS) {
      for (const v of [0, 1] as const) {
        const parts = soilBlockParts(L, v);
        expect(parts.length, L.id).toBeGreaterThan(0);
        for (const p of parts) expect(p.geometry.getAttribute('position').count).toBeGreaterThan(0);
      }
      expect(brokenBlockParts(L).length).toBeGreaterThan(0);
    }
    for (const k of ['dug', 'water', 'oil'] as const) expect(cavityParts(k).length).toBeGreaterThan(0);
  });

  it('soil parts are deterministic', () => {
    const a = soilBlockParts(LAYERS[2]!, 1).map((p) => p.geometry.getAttribute('position').array.slice(0, 30).join());
    const b = soilBlockParts(LAYERS[2]!, 1).map((p) => p.geometry.getAttribute('position').array.slice(0, 30).join());
    expect(a).toEqual(b);
  });

  it('builds characters, the homeowner exposes animation parts', () => {
    const h = homeowner();
    const parts = h.userData.parts as HomeownerParts;
    expect(parts.upper).toBeInstanceOf(THREE.Object3D);
    expect(parts.shovel).toBeInstanceOf(THREE.Object3D);
    expect((homeowner({ shovel: false }).userData.parts as HomeownerParts).shovel).toBeFalsy();
    expect(isFiniteBox(mo())).toBe(true);
    expect(isFiniteBox(cat())).toBe(true);
  });

  it('the clock turns red at midnight', () => {
    const c = new ClockProp(5);
    const before = fingerprintMaterials(c.group);
    c.set(0);
    expect(fingerprintMaterials(c.group)).not.toBe(before);
    c.set(5);
    expect(fingerprintMaterials(c.group)).toBe(before);
  });

  it('builds the day and night dioramas and the yard', () => {
    expect(isFiniteBox(diorama())).toBe(true);
    expect(isFiniteBox(diorama({ night: true, noOwner: true }))).toBe(true);
    expect(isFiniteBox(yardLayout(13, 0, DESKTOP_YARD))).toBe(true);
  });

  it('disposeObject keeps shared cache resources', () => {
    const r = room('generator', 2);
    const shared = meshes(r).find((m) => m.geometry.userData.shared)!;
    let disposed = false;
    shared.geometry.addEventListener('dispose', () => (disposed = true));
    const parent = new THREE.Group().add(r);
    disposeObject(r);
    expect(disposed).toBe(false);
    expect(parent.children).toHaveLength(0);
  });
});

function fingerprintMaterials(root: THREE.Object3D): string {
  return meshes(root)
    .map((m) => (m.material as THREE.Material).uuid)
    .join();
}
