import * as THREE from 'three';
import {
  boxGeo,
  capsuleGeo,
  coneGeo,
  cylGeo,
  icoGeo,
  jitter,
  roundedBoxGeo,
  sphereGeo,
  torusGeo,
} from './geometry';
import { isGlowMaterial, resolveMat, type MatLike, type MatOpts } from './materials';
import { rr } from './rand';

/**
 * Typed ports of the reference helpers (mesh, rbox, box, cyl, sph, ico, tor,
 * cone, grp, at, rock). Same signatures, but backed by the geometry and
 * material caches. Meshes that use radioactive-green emissive are tagged
 * `userData.bloom = true` for the selective bloom pass.
 */

export function mesh(geo: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  if (isGlowMaterial(material)) m.userData.bloom = true;
  return m;
}

export function rbox(w: number, h: number, d: number, r: number, c: MatLike, o?: MatOpts) {
  const rad = Math.max(0.001, Math.min(r, Math.min(w, h, d) / 2 - 0.001));
  return mesh(roundedBoxGeo(w, h, d, rad), resolveMat(c, o));
}

export function box(w: number, h: number, d: number, c: MatLike, o?: MatOpts) {
  return mesh(boxGeo(w, h, d), resolveMat(c, o));
}

export function cyl(rt: number, rb: number, h: number, c: MatLike, o?: MatOpts, seg = 24) {
  return mesh(cylGeo(rt, rb, h, seg), resolveMat(c, o));
}

export function sph(r: number, c: MatLike, o?: MatOpts, ws = 24, hs = 16) {
  return mesh(sphereGeo(r, ws, hs), resolveMat(c, o));
}

export function ico(r: number, c: MatLike, o?: MatOpts, detail = 0) {
  return mesh(icoGeo(r, detail), resolveMat(c, { flat: true, ...o }));
}

export function tor(r: number, t: number, c: MatLike, o?: MatOpts, arc = Math.PI * 2) {
  return mesh(torusGeo(r, t, arc), resolveMat(c, o));
}

export function cone(r: number, h: number, c: MatLike, o?: MatOpts, seg = 24) {
  return mesh(coneGeo(r, h, seg), resolveMat(c, o));
}

export function capsule(r: number, len: number, c: MatLike, capSeg = 4, radial = 8, o?: MatOpts) {
  return mesh(capsuleGeo(r, len, capSeg, radial), resolveMat(c, o));
}

export function grp(...kids: (THREE.Object3D | null | undefined | false)[]): THREE.Group {
  const g = new THREE.Group();
  for (const k of kids) if (k) g.add(k);
  return g;
}

export type Scale = number | [number, number, number];

/** Position, rotate and scale in one call (reference `at`). */
export function at<T extends THREE.Object3D>(obj: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: Scale = 1): T {
  obj.position.set(x, y, z);
  obj.rotation.set(rx, ry, rz);
  if (typeof s === 'number') obj.scale.setScalar(s);
  else obj.scale.set(s[0], s[1], s[2]);
  return obj;
}

/**
 * Flat-shaded jittered icosahedron. Each call owns a unique geometry (its
 * jitter depends on the RNG), flagged so `disposeObject` frees it.
 */
export function rockGeo(r: number, detail = 1, amt = 0.15): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(r, detail);
  jitter(g, r * amt, rr);
  return g;
}

export function rock(r: number, color: string, o: MatOpts = {}, detail = 1, amt = 0.15): THREE.Mesh {
  return mesh(rockGeo(r, detail, amt), resolveMat(color, { flat: true, ...o }));
}
