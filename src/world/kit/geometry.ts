import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/**
 * Geometry cache: builders call these instead of `new XGeometry(...)`, so a
 * model made of 400 identical rounded boxes uploads one buffer. Cached
 * geometries are flagged `userData.shared` and must never be mutated.
 */
const cache = new Map<string, THREE.BufferGeometry>();

const n = (v: number) => Math.round(v * 10000) / 10000;

function cached<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = cache.get(key) as T | undefined;
  if (!g) {
    g = make();
    g.userData.shared = true;
    g.name = `geo:${key}`;
    cache.set(key, g);
  }
  return g;
}

export function roundedBoxGeo(w: number, h: number, d: number, r: number, seg = 3) {
  return cached(`rbox|${n(w)}|${n(h)}|${n(d)}|${n(r)}|${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, r));
}

export function boxGeo(w: number, h: number, d: number) {
  return cached(`box|${n(w)}|${n(h)}|${n(d)}`, () => new THREE.BoxGeometry(w, h, d));
}

export function cylGeo(
  rt: number,
  rb: number,
  h: number,
  seg = 24,
  open = false,
  thetaStart = 0,
  thetaLength = Math.PI * 2,
) {
  return cached(
    `cyl|${n(rt)}|${n(rb)}|${n(h)}|${seg}|${open ? 1 : 0}|${n(thetaStart)}|${n(thetaLength)}`,
    () => new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, thetaStart, thetaLength),
  );
}

export function sphereGeo(
  r: number,
  ws = 24,
  hs = 16,
  phiStart = 0,
  phiLength = Math.PI * 2,
  thetaStart = 0,
  thetaLength = Math.PI,
) {
  return cached(
    `sph|${n(r)}|${ws}|${hs}|${n(phiStart)}|${n(phiLength)}|${n(thetaStart)}|${n(thetaLength)}`,
    () => new THREE.SphereGeometry(r, ws, hs, phiStart, phiLength, thetaStart, thetaLength),
  );
}

export function icoGeo(r: number, detail = 0) {
  return cached(`ico|${n(r)}|${detail}`, () => new THREE.IcosahedronGeometry(r, detail));
}

export function octaGeo(r: number, detail = 0) {
  return cached(`octa|${n(r)}|${detail}`, () => new THREE.OctahedronGeometry(r, detail));
}

export function torusGeo(r: number, t: number, arc = Math.PI * 2, radial = 12, tubular = 32) {
  return cached(`tor|${n(r)}|${n(t)}|${n(arc)}|${radial}|${tubular}`, () => new THREE.TorusGeometry(r, t, radial, tubular, arc));
}

export function coneGeo(r: number, h: number, seg = 24) {
  return cached(`cone|${n(r)}|${n(h)}|${seg}`, () => new THREE.ConeGeometry(r, h, seg));
}

export function capsuleGeo(r: number, len: number, capSeg = 4, radial = 8) {
  return cached(`cap|${n(r)}|${n(len)}|${capSeg}|${radial}`, () => new THREE.CapsuleGeometry(r, len, capSeg, radial));
}

export function planeGeo(w: number, h: number) {
  return cached(`plane|${n(w)}|${n(h)}`, () => new THREE.PlaneGeometry(w, h));
}

export function circleGeo(r: number, seg = 32, thetaStart = 0, thetaLength = Math.PI * 2) {
  return cached(`circ|${n(r)}|${seg}|${n(thetaStart)}|${n(thetaLength)}`, () => new THREE.CircleGeometry(r, seg, thetaStart, thetaLength));
}

export function geometryCacheSize(): number {
  return cache.size;
}

/**
 * Randomly displace each unique vertex (welded by position) — the reference
 * `jitter`. Mutates and returns `geo`; only call on unshared geometry.
 */
export function jitter(geo: THREE.BufferGeometry, amt: number, rr: (a: number, b: number) => number, keepZ = false) {
  const p = geo.getAttribute('position') as THREE.BufferAttribute;
  const map = new Map<string, [number, number, number]>();
  for (let i = 0; i < p.count; i++) {
    const k = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3);
    let d = map.get(k);
    if (!d) {
      d = [rr(-amt, amt), rr(-amt, amt), rr(-amt, amt)];
      map.set(k, d);
    }
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], keepZ ? p.getZ(i) : p.getZ(i) + d[2]);
  }
  geo.computeVertexNormals();
  return geo;
}
