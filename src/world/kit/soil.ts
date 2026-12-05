import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, type MatOpts } from './materials';
import { jitter } from './geometry';
import { mesh, rockGeo } from './primitives';
import { rnd, rr, srand } from './rand';

export type LayerId = 'topsoil' | 'clay' | 'rock' | 'deepRock' | 'bedrock';

export interface SoilLayer {
  id: LayerId;
  base: string;
  speck: string;
  rough: number;
  jag: number;
}

/** Soil layers in depth order (reference LAYERS). */
export const LAYERS: readonly SoilLayer[] = [
  { id: 'topsoil', base: '#7A5233', speck: '#C9A26B', rough: 0.95, jag: 0.03 },
  { id: 'clay', base: '#B5653A', speck: '#F2C9A0', rough: 0.85, jag: 0.02 },
  { id: 'rock', base: '#8C877C', speck: '#5E5A52', rough: 0.9, jag: 0.06 },
  { id: 'deepRock', base: '#4B4A55', speck: '#E8B530', rough: 0.8, jag: 0.07 },
  { id: 'bedrock', base: '#2A2630', speck: '#5FB3B8', rough: 0.7, jag: 0.08 },
];

export const layerIndex = (id: LayerId) => LAYERS.findIndex((l) => l.id === id);
export const layerById = (id: LayerId): SoilLayer => LAYERS[layerIndex(id)]!;

/**
 * Soil materials receive less environment light than the rest of the world:
 * the design renders tiles at environmentIntensity 0.22 vs 0.55 for the world.
 */
export const SOIL_ENV = 0.22 / 0.55;

/** A merged geometry + material pair: one draw call, or one InstancedMesh. */
export interface Part {
  name: string;
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow: boolean;
}

const partCache = new Map<string, Part[]>();

function cachedParts(key: string, make: () => Part[]): Part[] {
  let p = partCache.get(key);
  if (!p) {
    p = make();
    for (const part of p) part.geometry.userData.shared = true;
    partCache.set(key, p);
  }
  return p;
}

/** Bake an object's local transform into a clone of its geometry. */
function baked(geo: THREE.BufferGeometry, obj: THREE.Object3D): THREE.BufferGeometry {
  obj.updateMatrix();
  return geo.clone().applyMatrix4(obj.matrix);
}

function merge(name: string, geos: THREE.BufferGeometry[], material: THREE.Material, castShadow = true): Part {
  const geometry = geos.length === 1 ? geos[0]! : mergeGeometries(geos, false);
  if (!geometry) throw new Error(`merge failed for ${name}`);
  geometry.name = name;
  return { name, geometry, material, castShadow };
}

const tmp = new THREE.Object3D();
function place(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: [number, number, number] = [1, 1, 1]) {
  tmp.position.set(x, y, z);
  tmp.rotation.set(rx, ry, rz);
  tmp.scale.set(s[0], s[1], s[2]);
  return tmp;
}

const soilMat = (color: string, o: MatOpts = {}) => mat(color, { env: SOIL_ENV, ...o });

/**
 * Parts for a solid block of `layer`, variant 0 (a) or 1 (b): a jittered
 * rounded unit cube plus embedded pebbles; root curls in topsoil, teal
 * crystals in bedrock. Same seeds and RNG order as reference `soilBlock`.
 */
export function soilBlockParts(layer: SoilLayer, variant: 0 | 1): Part[] {
  return cachedParts(`block|${layer.id}|${variant}`, () => {
    const idx = layerIndex(layer.id);
    srand(1000 + idx * 37 + variant * 101);
    // 2 segments keep the bevel and the jagged look at a third of the triangles.
    const block = new RoundedBoxGeometry(1, 1, 1, 2, 0.1);
    jitter(block, layer.jag * 0.5, rr);
    const parts: Part[] = [merge(`${layer.id}-block`, [block], soilMat(layer.base, { r: layer.rough, flat: layer.jag > 0.04 }))];

    const metal = layer.id === 'deepRock';
    const pebbles: THREE.BufferGeometry[] = [];
    const count = 7 + Math.floor(rnd() * 4);
    for (let i = 0; i < count; i++) {
      const g = rockGeo(rr(0.04, 0.09), 0, 0.25);
      pebbles.push(baked(g, place(rr(-0.36, 0.36), rr(-0.36, 0.36), 0.47)));
      g.dispose();
    }
    parts.push(
      merge(`${layer.id}-pebbles`, pebbles, soilMat(layer.speck, { flat: true, m: metal ? 0.7 : 0, r: metal ? 0.3 : 0.9 }), false),
    );

    if (layer.id === 'topsoil') {
      const curls: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 2; i++) {
        const r = rr(0.15, 0.25);
        const arc = rr(1, 2);
        const g = new THREE.TorusGeometry(r, 0.015, 4, 14, arc);
        curls.push(baked(g, place(rr(-0.2, 0.2), rr(-0.2, 0.2), 0.5, 0, 0, rr(0, 6))));
        g.dispose();
      }
      parts.push(merge('topsoil-curls', curls, soilMat('#C9A26B'), false));
    }
    if (layer.id === 'bedrock') {
      const crystals: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 3; i++) {
        const g = new THREE.OctahedronGeometry(rr(0.05, 0.08));
        crystals.push(baked(g, place(rr(-0.3, 0.3), rr(-0.3, 0.3), 0.5)));
        g.dispose();
      }
      parts.push(merge('bedrock-crystals', crystals, soilMat('#7FD1C4', { r: 0.2, m: 0.2, e: '#2E9C93', ei: 0.4 }), false));
    }
    return parts;
  });
}

/** Parts for the stage-2 "breaking" block: 4 tilted chunks with gaps. */
export function brokenBlockParts(layer: SoilLayer): Part[] {
  return cachedParts(`broken|${layer.id}`, () => {
    srand(500 + layerIndex(layer.id) * 13);
    const chunks: THREE.BufferGeometry[] = [];
    const specks: THREE.BufferGeometry[] = [];
    const layout: [number, number, number, number][] = [
      [-0.25, 0.24, 0.47, 0.5],
      [0.26, 0.26, 0.46, 0.46],
      [-0.24, -0.25, 0.5, 0.48],
      [0.25, -0.24, 0.48, 0.5],
    ];
    for (const [x, y, w, h] of layout) {
      const g = new RoundedBoxGeometry(w, h, 0.96, 2, 0.07);
      jitter(g, 0.025, rr);
      const z = rr(-0.06, 0.02);
      const rx = rr(-0.08, 0.08);
      const ry = rr(-0.1, 0.1);
      const rz = rr(-0.12, 0.12);
      chunks.push(baked(g, place(x * 1.06, y * 1.06, z, rx, ry, rz)));
      g.dispose();
      const s = rockGeo(0.05);
      specks.push(baked(s, place(x, y, 0.47)));
      s.dispose();
    }
    return [
      merge(`${layer.id}-chunks`, chunks, soilMat(layer.base, { r: layer.rough, flat: true })),
      merge(`${layer.id}-chunk-specks`, specks, soilMat(layer.speck, { flat: true }), false),
    ];
  });
}

export type CavityKind = 'dug' | 'water' | 'oil';

/**
 * Parts for a dug tile: a recess with a dark back wall, four angled inner walls
 * and loose pebbles. Water adds a translucent teal fill; oil a glossy black blob.
 * The opening sits at z = 0 and the recess goes back to z = -0.6.
 */
export function cavityParts(kind: CavityKind = 'dug'): Part[] {
  return cachedParts(`cavity|${kind}`, () => {
    // The reference doesn't reseed here; we do, so every session matches.
    srand(900);
    const inner = 0.64;
    const depth = 0.6;
    const o5 = 0.5;
    const i5 = inner / 2;
    const z = -depth;
    const back = new THREE.PlaneGeometry(inner, inner).translate(0, 0, z);
    const parts: Part[] = [merge('cavity-back', [back], soilMat('#33261F', { r: 1 }), false)];

    const v = (a: number[], b: number[], c: number[], d: number[]) => [...a, ...b, ...c, ...a, ...c, ...d];
    const quads = [
      v([-o5, o5, 0], [o5, o5, 0], [i5, i5, z], [-i5, i5, z]),
      v([-o5, -o5, 0], [-i5, -i5, z], [i5, -i5, z], [o5, -o5, 0]),
      v([-o5, o5, 0], [-i5, i5, z], [-i5, -i5, z], [-o5, -o5, 0]),
      v([o5, o5, 0], [o5, -o5, 0], [i5, -i5, z], [i5, i5, z]),
    ];
    const walls = new THREE.BufferGeometry();
    walls.setAttribute('position', new THREE.Float32BufferAttribute(quads.flat(), 3));
    walls.computeVertexNormals();
    parts.push(merge('cavity-walls', [walls], soilMat('#4A372B', { r: 1, side: THREE.DoubleSide, flat: true }), false));

    const pebbles: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 5; i++) {
      const g = rockGeo(rr(0.03, 0.06));
      pebbles.push(baked(g, place(rr(-0.25, 0.25), -inner / 2 + 0.03, rr(-0.5, -0.1))));
      g.dispose();
    }
    parts.push(merge('cavity-pebbles', pebbles, soilMat('#5C3D26', { flat: true })));

    if (kind === 'water') {
      const front = new THREE.PlaneGeometry(inner + 0.2, 0.62).translate(0, -0.19, -0.05);
      parts.push(
        merge('water-front', [front], mat('#2E8C9A', { r: 0.15, m: 0.1, t: true, op: 0.9, e: '#1E6E7A', ei: 0.3 }), false),
      );
      const top = new THREE.PlaneGeometry(inner + 0.2, 0.5);
      parts.push(merge('water-top', [baked(top, place(0, 0.12, -0.3, -Math.PI / 2))], mat('#7FD1C4', { r: 0.1, t: true, op: 0.85 }), false));
      top.dispose();
    }
    if (kind === 'oil') {
      const blob = new THREE.SphereGeometry(0.26, 24, 16);
      parts.push(merge('oil-blob', [baked(blob, place(0, -0.08, -0.25, 0, 0, 0, [1, 0.8, 0.6]))], mat('#121012', { r: 0.08, m: 0.3 })));
      const sheen = new THREE.SphereGeometry(0.07, 24, 16);
      parts.push(
        merge('oil-sheen', [baked(sheen, place(-0.08, 0.02, -0.08, 0, 0, 0, [1, 0.6, 0.4]))], mat('#7FD1C4', { e: '#2E9C93', ei: 0.6, r: 0.1 })),
      );
      blob.dispose();
      sheen.dispose();
    }
    return parts;
  });
}

/** Build plain meshes from parts (gallery, icons, one-off props). */
export function partsToGroup(parts: Part[], name: string): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  for (const p of parts) {
    const m = mesh(p.geometry, p.material);
    m.name = p.name;
    m.castShadow = p.castShadow;
    g.add(m);
  }
  return g;
}

export const soilBlock = (layer: SoilLayer, variant: 0 | 1 = 0) => partsToGroup(soilBlockParts(layer, variant), `block-${layer.id}-${variant}`);
export const brokenBlock = (layer: SoilLayer) => partsToGroup(brokenBlockParts(layer), `broken-${layer.id}`);
export const cavity = (kind: CavityKind = 'dug') => partsToGroup(cavityParts(kind), `cavity-${kind}`);
