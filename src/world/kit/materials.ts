import * as THREE from 'three';
import { GLOW_HEX } from './palette';

/** Options mirror the reference `M(color, o)` helper. */
export interface MatOpts {
  /** roughness (default 0.78) */
  r?: number;
  /** metalness (default 0) */
  m?: number;
  flat?: boolean;
  /** emissive colour */
  e?: string;
  /** emissive intensity (default 1) */
  ei?: number;
  /** transparent */
  t?: boolean;
  /** opacity */
  op?: number;
  side?: THREE.Side;
  /**
   * envMapIntensity multiplier. Soil uses ~0.4 so that, with the world's
   * scene.environmentIntensity of 0.55, blocks get the 0.22 the design specifies.
   */
  env?: number;
}

const cache = new Map<string, THREE.MeshStandardMaterial>();

function keyOf(color: string, o: MatOpts): string {
  return [
    color.toLowerCase(),
    o.r ?? 0.78,
    o.m ?? 0,
    o.flat ? 1 : 0,
    (o.e ?? '#000000').toLowerCase(),
    o.ei ?? 1,
    o.t ? 1 : 0,
    o.op ?? 1,
    o.side ?? THREE.FrontSide,
    o.env ?? 1,
  ].join('|');
}

/**
 * Shared MeshStandardMaterial. Identical arguments return the same instance,
 * so never mutate a material returned from here — use `uniqueMat` for that.
 */
export function mat(color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const key = keyOf(color, o);
  let m = cache.get(key);
  if (!m) {
    m = uniqueMat(color, o);
    m.userData.shared = true;
    m.name = `mat:${key}`;
    cache.set(key, m);
  }
  return m;
}

/** A fresh, unshared material (safe to animate). Caller owns disposal. */
export function uniqueMat(color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.r ?? 0.78,
    metalness: o.m ?? 0,
    flatShading: o.flat ?? false,
    emissive: o.e ?? '#000000',
    emissiveIntensity: o.ei ?? 1,
    transparent: !!o.t,
    opacity: o.op ?? 1,
    side: o.side ?? THREE.FrontSide,
  });
  m.envMapIntensity = o.env ?? 1;
  return m;
}

/** True for radioactive-green emissive materials (the only ones that bloom). */
export function isGlowMaterial(m: THREE.Material): boolean {
  if (!(m instanceof THREE.MeshStandardMaterial)) return false;
  return m.emissiveIntensity > 0 && m.emissive.getHex() === GLOW_HEX;
}

export function materialCacheSize(): number {
  return cache.size;
}

export type MatLike = string | THREE.Material;

export function resolveMat(c: MatLike, o?: MatOpts): THREE.Material {
  return typeof c === 'string' ? mat(c, o) : c;
}
