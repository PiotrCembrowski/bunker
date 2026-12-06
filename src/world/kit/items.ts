import * as THREE from 'three';
import { C } from './palette';
import { mat } from './materials';
import { capsuleGeo, cylGeo, octaGeo, sphereGeo, torusGeo } from './geometry';
import { at, box, cyl, mesh, rbox, rock, sph, tor } from './primitives';
import { rr, srand } from './rand';

/** The 16 treasures, top layer to bedrock. */
export type TreasureModel =
  | 'coins'
  | 'caps'
  | 'rocket'
  | 'key'
  | 'ring'
  | 'pottery'
  | 'helmet'
  | 'watch'
  | 'capsule'
  | 'fossil'
  | 'gem'
  | 'safe'
  | 'chest'
  | 'nugget'
  | 'vein'
  | 'oil';
export type CurrencyModel = 'cash' | 'ingot' | 'barrel';
/** Shop items that are neither finds nor tools. */
export type UtilityModel = 'pump';
export type ToolModel = 'shovel' | 'pickaxe' | 'jackhammer' | 'excavator' | 'rig';
export type ItemModel = TreasureModel | CurrencyModel | ToolModel | UtilityModel;

const gold = () => mat(C.goldBright, { m: 0.75, r: 0.3 });

let ingotGeo: THREE.BufferGeometry | null = null;
function ingotGeometry() {
  if (!ingotGeo) {
    ingotGeo = new THREE.CylinderGeometry(0.55, 0.78, 0.4, 4, 1);
    ingotGeo.rotateY(Math.PI / 4);
    ingotGeo.scale(1.5, 1, 0.7);
    ingotGeo.computeVertexNormals();
    ingotGeo.userData.shared = true;
  }
  return ingotGeo;
}

let rocketGeo: THREE.BufferGeometry | null = null;
function rocketBody() {
  if (!rocketGeo) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push(new THREE.Vector2(0.32 * Math.sin(Math.PI * Math.min(1, t * 1.2)) + 0.02, t * 1.5));
    }
    rocketGeo = new THREE.LatheGeometry(pts, 24);
    rocketGeo.userData.shared = true;
  }
  return rocketGeo;
}

let potteryGeo: THREE.BufferGeometry | null = null;
function potteryBody() {
  if (!potteryGeo) {
    const pts = [
      [0.0, 0],
      [0.25, 0.02],
      [0.42, 0.3],
      [0.48, 0.6],
      [0.38, 0.95],
      [0.2, 1.1],
      [0.2, 1.3],
      [0.28, 1.35],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    potteryGeo = new THREE.LatheGeometry(pts, 28);
    potteryGeo.userData.shared = true;
  }
  return potteryGeo;
}

const BUILDERS: Record<ItemModel, () => THREE.Group> = {
  coins: () => {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) g.add(at(cyl(0.42, 0.42, 0.09, gold(), {}, 32), rr(-0.04, 0.04), 0.05 + i * 0.1, rr(-0.04, 0.04)));
    g.add(at(cyl(0.42, 0.42, 0.09, gold(), {}, 32), 0.65, 0.2, 0.2, 1.2, 0, 0.3));
    g.add(at(cyl(0.42, 0.42, 0.09, gold(), {}, 32), -0.5, 0.05, 0.4));
    return g;
  },
  caps: () => {
    const g = new THREE.Group();
    const cap = (c: string) => {
      const k = new THREE.Group();
      k.add(cyl(0.42, 0.46, 0.14, c, { m: 0.5, r: 0.35 }, 20));
      k.add(at(cyl(0.3, 0.3, 0.02, C.cream, {}, 24), 0, 0.075, 0));
      return k;
    };
    g.add(at(cap(C.red), -0.3, 0.07, 0.1));
    g.add(at(cap(C.teal), 0.35, 0.18, -0.15, 0.3, 0, 0.25));
    return g;
  },
  rocket: () => {
    const g = new THREE.Group();
    g.add(mesh(rocketBody(), mat(C.red, { m: 0.5, r: 0.3 })));
    g.add(at(cyl(0.13, 0.13, 0.05, C.turq, { r: 0.1 }), 0, 0.85, 0.27, Math.PI / 2));
    g.add(at(tor(0.13, 0.03, C.mustard, { m: 0.6 }), 0, 0.85, 0.28));
    for (let i = 0; i < 3; i++)
      g.add(at(rbox(0.05, 0.4, 0.3, 0.02, C.mustard, { m: 0.4 }), Math.sin(i * 2.09) * 0.3, 0.2, Math.cos(i * 2.09) * 0.3, 0, i * 2.09));
    g.add(at(box(0.06, 0.3, 0.06, C.steel, { m: 0.6 }), 0.36, 0.6, 0, 0, 0, Math.PI / 2));
    g.rotation.z = -0.35;
    return g;
  },
  key: () => {
    const g = new THREE.Group();
    const rust = mat('#A0522D', { r: 0.9, m: 0.3, flat: true });
    g.add(at(tor(0.3, 0.09, rust), -0.6, 0.12, 0, Math.PI / 2));
    g.add(at(cyl(0.07, 0.07, 1.1, rust), 0.15, 0.12, 0, 0, 0, Math.PI / 2));
    g.add(at(box(0.08, 0.25, 0.12, rust), 0.55, 0.0, 0));
    g.add(at(box(0.08, 0.18, 0.12, rust), 0.4, 0.02, 0));
    for (const [x, y] of [
      [-0.2, 0.18],
      [0.3, 0.15],
    ] as const)
      g.add(at(sph(0.06, '#C9704A', { flat: true }), x, y, 0.06));
    return g;
  },
  ring: () => {
    const g = new THREE.Group();
    g.add(at(tor(0.42, 0.09, gold()), 0, 0.5, 0));
    g.add(at(mesh(octaGeo(0.2), mat(C.turq, { r: 0.05, m: 0.1, e: '#2E9C93', ei: 0.3 })), 0, 1.0, 0, 0, 0, 0, [1, 1.2, 1]));
    g.add(at(cyl(0.12, 0.08, 0.1, gold()), 0, 0.88, 0));
    g.rotation.y = 0.5;
    return g;
  },
  pottery: () => {
    const g = new THREE.Group();
    g.add(mesh(potteryBody(), mat('#C9704A', { r: 0.85 })));
    g.add(at(tor(0.47, 0.03, C.cream), 0, 0.55, 0, Math.PI / 2));
    g.add(at(tor(0.18, 0.04, '#B5653A', {}, Math.PI), -0.33, 1.0, 0, 0, 0, Math.PI / 2 + 0.3));
    g.add(at(tor(0.18, 0.04, '#B5653A', {}, Math.PI), 0.33, 1.0, 0, 0, Math.PI, Math.PI / 2 + 0.3));
    return g;
  },
  helmet: () => {
    const g = new THREE.Group();
    const olive = mat('#6F7A5A', { r: 0.7, m: 0.3 });
    g.add(mesh(sphereGeo(0.55, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), olive));
    g.add(at(cyl(0.72, 0.72, 0.05, olive, {}, 32), 0, 0.02, 0));
    g.add(at(tor(0.3, 0.03, '#4E4136', {}, Math.PI), 0, 0.02, 0, Math.PI / 2));
    g.add(at(sph(0.05, '#C9D1B4'), 0.2, 0.45, 0.25));
    g.rotation.x = -0.2;
    return g;
  },
  watch: () => {
    const g = new THREE.Group();
    const gm = gold();
    g.add(at(cyl(0.55, 0.55, 0.16, gm, {}, 36), 0, 0, 0, Math.PI / 2));
    g.add(at(cyl(0.46, 0.46, 0.02, C.creamL, {}, 36), 0, 0, 0.09, Math.PI / 2));
    g.add(at(box(0.04, 0.32, 0.02, C.ink), 0, 0.14, 0.11));
    g.add(at(box(0.22, 0.05, 0.02, C.ink), 0.09, -0.03, 0.11, 0, 0, -0.5));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283;
      g.add(at(box(0.03, 0.07, 0.02, C.ink), Math.sin(a) * 0.38, Math.cos(a) * 0.38, 0.1, 0, 0, -a));
    }
    g.add(at(cyl(0.08, 0.08, 0.15, gm), 0, 0.62, 0));
    g.add(at(tor(0.1, 0.03, gm), 0, 0.78, 0));
    g.position.y = 0.6;
    g.rotation.set(-0.1, 0.45, 0.1);
    return g;
  },
  capsule: () => {
    const g = new THREE.Group();
    g.add(mesh(capsuleGeo(0.32, 0.9, 8, 24), mat('#A79C88', { m: 0.7, r: 0.35 })));
    g.add(at(cyl(0.335, 0.335, 0.12, C.teal, { m: 0.4 }), 0, 0.2, 0));
    g.add(at(cyl(0.335, 0.335, 0.05, C.steelD, { m: 0.6 }), 0, -0.25, 0));
    for (let i = 0; i < 6; i++) g.add(at(sph(0.03, C.steelD, { m: 0.6 }), Math.sin(i) * 0.33, -0.25, Math.cos(i) * 0.33));
    g.rotation.set(0, 0, 1.1);
    g.position.y = 0.4;
    return g;
  },
  fossil: () => {
    const g = new THREE.Group();
    g.add(at(rock(0.7, '#ABA698', {}, 1, 0.18), 0, 0.35, 0, 0, 0, 0, [1, 0.55, 0.9]));
    const sp = new THREE.Group();
    for (let i = 0; i < 4; i++) sp.add(at(tor(0.38 - i * 0.09, 0.045, '#D9C597', {}, Math.PI * 1.6), 0.02 * i, 0, 0, 0, 0, i * 0.8));
    g.add(at(sp, 0, 0.72, 0.2, -1.1));
    return g;
  },
  gem: () => {
    const g = new THREE.Group();
    g.add(at(mesh(octaGeo(0.55), mat(C.teal, { r: 0.05, m: 0.2, flat: true, e: '#1A6B65', ei: 0.25 })), 0, 0.75, 0, 0, 0.5, 0, [1, 1.35, 1]));
    g.add(at(mesh(octaGeo(0.2), mat(C.green, { e: C.green, ei: 0.8, flat: true })), 0.55, 0.25, 0.2));
    g.add(at(rock(0.3, '#8C877C'), -0.45, 0.15, 0.1));
    return g;
  },
  safe: () => {
    const g = new THREE.Group();
    g.add(at(rbox(1.0, 1.05, 0.9, 0.08, '#4B4A55', { m: 0.6, r: 0.4 }), 0, 0.55, 0));
    g.add(at(rbox(0.8, 0.85, 0.05, 0.05, '#64636F', { m: 0.6, r: 0.4 }), 0, 0.55, 0.45));
    g.add(at(cyl(0.18, 0.18, 0.08, '#A79C88', { m: 0.7, r: 0.3 }), -0.1, 0.6, 0.5, Math.PI / 2));
    g.add(at(box(0.06, 0.3, 0.06, C.gold, { m: 0.8, r: 0.3 }), 0.28, 0.6, 0.5));
    for (const [x, z] of [
      [-0.4, -0.35],
      [0.4, -0.35],
      [-0.4, 0.35],
      [0.4, 0.35],
    ] as const)
      g.add(at(cyl(0.05, 0.05, 0.08, C.ink), x, 0.02, z));
    g.rotation.y = -0.35;
    return g;
  },
  chest: () => {
    const g = new THREE.Group();
    const wood = mat(C.wood, { r: 0.8 });
    const iron = mat(C.steelD, { m: 0.7, r: 0.4 });
    g.add(at(rbox(1.3, 0.7, 0.8, 0.05, wood), 0, 0.35, 0));
    const lid = new THREE.Group();
    lid.add(at(mesh(cylGeo(0.4, 0.4, 1.3, 24, false, 0, Math.PI), wood), 0, 0, 0, 0, 0, Math.PI / 2));
    for (const x of [-0.4, 0.4]) lid.add(at(mesh(cylGeo(0.42, 0.42, 0.1, 24, false, 0, Math.PI), iron), x, 0, 0, 0, 0, Math.PI / 2));
    g.add(at(lid, 0, 0.72, -0.4, -1.1));
    for (const x of [-0.4, 0.4]) g.add(at(box(0.12, 0.72, 0.84, iron), x, 0.36, 0));
    g.add(at(rbox(0.22, 0.26, 0.06, 0.03, C.gold, { m: 0.8, r: 0.3 }), 0, 0.45, 0.42));
    for (let i = 0; i < 18; i++) {
      const x = rr(-0.55, 0.55);
      const y = 0.72 + rr(0, 0.12);
      const z = rr(-0.3, 0.3);
      const rx = rr(-0.6, 0.6);
      const rz = rr(-0.6, 0.6);
      g.add(at(cyl(0.1, 0.1, 0.03, gold(), {}, 16), x, y, z, rx, 0, rz));
    }
    g.add(at(mesh(octaGeo(0.12), mat(C.green, { e: C.green, ei: 1.2 })), 0.1, 0.95, 0));
    g.rotation.y = -0.3;
    return g;
  },
  nugget: () => {
    const g = new THREE.Group();
    g.add(at(rock(0.5, C.goldBright, { m: 0.75, r: 0.3 }, 1, 0.3), 0, 0.4, 0, 0, 0, 0, [1.2, 0.8, 1]));
    g.add(at(rock(0.25, C.goldBright, { m: 0.75, r: 0.3 }, 0, 0.3), 0.6, 0.18, 0.2));
    return g;
  },
  vein: () => {
    const g = new THREE.Group();
    g.add(at(rock(0.7, '#4B4A55', {}, 1, 0.2), 0, 0.45, 0, 0, 0, 0, [1.1, 0.75, 0.9]));
    for (let i = 0; i < 6; i++)
      g.add(at(rock(rr(0.08, 0.16), C.goldBright, { m: 0.75, r: 0.3 }, 0, 0.3), -0.45 + i * 0.18, 0.55 + Math.sin(i) * 0.15, 0.55));
    return g;
  },
  oil: () => {
    const g = new THREE.Group();
    g.add(at(rock(0.7, '#2A2630', {}, 1, 0.2), 0, 0.42, -0.1, 0, 0, 0, [1.1, 0.7, 0.9]));
    g.add(at(sph(0.38, mat('#121012', { r: 0.05, m: 0.4 })), 0, 0.5, 0.35, 0, 0, 0, [1, 0.85, 0.6]));
    g.add(at(sph(0.1, mat(C.turq, { e: C.teal, ei: 0.6, r: 0.1 })), -0.12, 0.62, 0.55, 0, 0, 0, [1, 0.5, 0.3]));
    g.add(at(sph(0.07, mat(C.green, { e: C.green, ei: 1.4 })), 0.22, 0.7, 0.52));
    return g;
  },
  cash: () => {
    const g = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const x = rr(-0.06, 0.06);
      const ry = rr(-0.15, 0.15);
      g.add(at(rbox(1.1, 0.12, 0.6, 0.03, C.grass), x, 0.06 + i * 0.13, 0, 0, ry));
    }
    g.add(at(rbox(0.25, 0.42, 0.64, 0.02, C.mustard), 0, 0.2, 0));
    g.add(at(cyl(0.14, 0.14, 0.01, C.cream, {}, 20), 0.3, 0.33, 0));
    return g;
  },
  ingot: () => {
    const g = new THREE.Group();
    const m = mat(C.goldBright, { m: 0.75, r: 0.28, flat: true });
    g.add(at(mesh(ingotGeometry(), m), 0, 0.2, 0));
    g.add(at(mesh(ingotGeometry(), m), 0.25, 0.6, -0.1, 0, 0.3));
    return g;
  },
  barrel: () => {
    const g = new THREE.Group();
    g.add(at(cyl(0.45, 0.45, 1.2, C.ink, { r: 0.5, m: 0.2 }, 32), 0, 0.6, 0));
    for (const y of [0.3, 0.9]) g.add(at(tor(0.455, 0.04, C.teal, { m: 0.3 }), 0, y, 0, Math.PI / 2));
    g.add(at(cyl(0.08, 0.08, 0.05, C.steel, { m: 0.6 }), 0.2, 1.22, 0.1));
    g.add(at(sph(0.12, mat(C.green, { e: C.green, ei: 1 })), 0, 0.6, 0.45, 0, 0, 0, [1, 1.3, 0.3]));
    return g;
  },
  pump: () => {
    // Little red water pump: skid, tank, motor, coiled hose.
    const g = new THREE.Group();
    g.add(at(rbox(1.1, 0.12, 0.7, 0.04, C.ink, { r: 0.6 }), 0, 0.06, 0));
    g.add(at(cyl(0.3, 0.3, 0.7, C.red, { r: 0.35, m: 0.2 }, 28), -0.15, 0.45, 0, 0, 0, Math.PI / 2));
    for (const x of [-0.42, 0.12]) g.add(at(tor(0.305, 0.03, C.steelD, { m: 0.5 }), x, 0.45, 0, 0, Math.PI / 2));
    g.add(at(rbox(0.32, 0.36, 0.42, 0.05, C.steel, { m: 0.6, r: 0.35 }), 0.36, 0.33, 0));
    g.add(at(cyl(0.05, 0.05, 0.22, C.steelD, { m: 0.6 }), -0.15, 0.82, 0));
    g.add(at(cyl(0.11, 0.11, 0.05, C.ink), -0.15, 0.94, 0));
    g.add(at(tor(0.22, 0.05, C.teal, { r: 0.6 }), 0.36, 0.56, 0.0, Math.PI / 2));
    g.add(at(tor(0.16, 0.05, C.teal, { r: 0.6 }), 0.36, 0.62, 0.0, Math.PI / 2));
    g.add(at(cyl(0.06, 0.06, 0.25, C.teal, { r: 0.6 }), -0.58, 0.32, 0, 0, 0, 0.9));
    g.rotation.y = -0.35;
    return g;
  },
  shovel: () => {
    const g = new THREE.Group();
    g.add(at(cyl(0.05, 0.05, 1.4, C.wood), 0, 0.9, 0));
    g.add(at(rbox(0.36, 0.08, 0.08, 0.03, C.ink), 0, 1.62, 0));
    g.add(at(rbox(0.48, 0.55, 0.05, 0.08, C.steel, { m: 0.7, r: 0.3 }), 0, 0.0, 0.02));
    g.rotation.set(0.1, 0.4, -0.6);
    g.position.y = 0.4;
    return g;
  },
  pickaxe: () => {
    const g = new THREE.Group();
    g.add(at(cyl(0.05, 0.05, 1.5, C.wood), 0, 0.75, 0));
    g.add(at(mesh(torusGeo(0.75, 0.07, Math.PI * 0.75, 10, 24), mat(C.steel, { m: 0.7, r: 0.3 })), 0, 0.85, 0, 0, 0, Math.PI * 0.125));
    g.add(at(rbox(0.18, 0.18, 0.18, 0.04, C.steelD, { m: 0.6 }), 0, 1.58, 0));
    g.rotation.set(0.1, 0.4, -0.5);
    g.position.y = 0.2;
    return g;
  },
  jackhammer: () => {
    const g = new THREE.Group();
    g.add(at(rbox(1.0, 0.12, 0.12, 0.05, C.ink), 0, 1.6, 0));
    g.add(at(rbox(0.5, 0.9, 0.45, 0.1, C.mustard, { m: 0.3, r: 0.4 }), 0, 1.05, 0));
    for (let i = 0; i < 3; i++) g.add(at(box(0.3, 0.04, 0.02, C.ink), 0, 0.9 + i * 0.12, 0.23));
    g.add(at(cyl(0.12, 0.12, 0.2, C.steelD, { m: 0.6 }), 0, 0.5, 0));
    g.add(at(cyl(0.04, 0.01, 0.6, C.steel, { m: 0.7 }), 0, 0.1, 0));
    g.rotation.set(0, 0.5, -0.15);
    return g;
  },
  excavator: () => {
    const g = new THREE.Group();
    g.add(at(rbox(1.3, 0.3, 0.7, 0.14, C.ink), 0, 0.15, 0));
    for (let i = 0; i < 4; i++) g.add(at(cyl(0.1, 0.1, 0.72, C.steelD, {}, 16), -0.45 + i * 0.3, 0.15, 0, Math.PI / 2));
    g.add(at(rbox(0.9, 0.5, 0.65, 0.08, C.mustard, { m: 0.3, r: 0.4 }), -0.1, 0.55, 0));
    g.add(at(rbox(0.45, 0.4, 0.5, 0.06, C.mustard), -0.25, 0.98, 0));
    g.add(at(box(0.3, 0.25, 0.02, mat(C.turq, { r: 0.1 })), -0.2, 0.98, 0.26));
    g.add(at(rbox(0.9, 0.12, 0.12, 0.05, C.mustardD), 0.65, 1.05, 0, 0, 0, 0.6));
    g.add(at(rbox(0.7, 0.1, 0.1, 0.04, C.mustardD), 1.15, 0.85, 0, 0, 0, -0.9));
    g.add(at(rbox(0.35, 0.3, 0.4, 0.05, C.steel, { m: 0.6 }), 1.35, 0.45, 0, 0, 0, 0.3));
    g.rotation.y = -0.4;
    return g;
  },
  rig: () => {
    const g = new THREE.Group();
    const t = mat(C.red, { m: 0.3, r: 0.5 });
    for (const [x, z] of [
      [-0.35, -0.35],
      [0.35, -0.35],
      [-0.35, 0.35],
      [0.35, 0.35],
    ] as const)
      g.add(at(box(0.06, 2.0, 0.06, t), x * 0.6, 1.0, z * 0.6, -z * 0.32, 0, x * 0.32));
    for (let i = 0; i < 4; i++) {
      const w = 0.62 - i * 0.12;
      g.add(at(box(w, 0.05, 0.05, t), 0, 0.3 + i * 0.45, w / 2));
      g.add(at(box(0.05, 0.05, w, t), w / 2, 0.3 + i * 0.45, 0));
    }
    g.add(at(rbox(1.0, 0.15, 1.0, 0.04, C.steelD, { m: 0.5 }), 0, 0.07, 0));
    g.add(at(cyl(0.04, 0.04, 1.8, C.teal, { m: 0.5 }), 0, 0.9, 0));
    g.add(at(sph(0.08, mat(C.green, { e: C.green, ei: 1.5 })), 0, 2.05, 0));
    g.rotation.y = 0.5;
    return g;
  },
};

export const TREASURE_MODELS: readonly TreasureModel[] = [
  'coins',
  'caps',
  'rocket',
  'key',
  'ring',
  'pottery',
  'helmet',
  'watch',
  'capsule',
  'fossil',
  'gem',
  'safe',
  'chest',
  'nugget',
  'vein',
  'oil',
];
export const CURRENCY_MODELS: readonly CurrencyModel[] = ['cash', 'ingot', 'barrel'];
export const TOOL_MODELS: readonly ToolModel[] = ['shovel', 'pickaxe', 'jackhammer', 'excavator', 'rig'];
export const UTILITY_MODELS: readonly UtilityModel[] = ['pump'];
export const ITEM_MODELS: readonly ItemModel[] = [...TREASURE_MODELS, ...CURRENCY_MODELS, ...TOOL_MODELS, ...UTILITY_MODELS];

/**
 * Build an item model. Each build reseeds the RNG so randomly scattered
 * details (coins, chest gold, vein flecks) are identical every time.
 */
export function item(model: ItemModel): THREE.Group {
  srand(1);
  const inner = BUILDERS[model]();
  // Wrap so callers can freely position/rotate without losing the model's own pose.
  const g = new THREE.Group();
  g.name = `item-${model}`;
  g.add(inner);
  return g;
}

/** The valve radio from the event card. */
export function radio(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'radio';
  const wood = mat(C.wood, { r: 0.55 });
  g.add(at(rbox(3.0, 1.5, 1.0, 0.25, wood), 0, 0.85, 0));
  g.add(at(rbox(1.4, 1.0, 0.1, 0.12, C.cream), -0.62, 0.85, 0.48));
  for (let i = 0; i < 6; i++) g.add(at(box(1.2, 0.04, 0.03, '#C9A26B'), -0.62, 0.5 + i * 0.14, 0.54));
  g.add(at(rbox(1.0, 0.42, 0.08, 0.06, '#121012'), 0.78, 1.15, 0.5));
  g.add(at(box(0.88, 0.3, 0.03, mat(C.green, { e: C.green, ei: 1.3 })), 0.78, 1.15, 0.55));
  g.add(at(box(0.02, 0.3, 0.02, C.red), 0.9, 1.15, 0.58));
  for (const x of [0.45, 1.1]) g.add(at(cyl(0.15, 0.15, 0.12, C.gold, { m: 0.8, r: 0.3 }), x, 0.6, 0.52, Math.PI / 2));
  for (const x of [-1.3, 1.3]) g.add(at(rbox(0.25, 0.12, 0.25, 0.04, '#5C3D26'), x, 0.06, 0.25));
  g.add(at(cyl(0.02, 0.02, 1.0, C.steel, { m: 0.7 }), 1.2, 2.0, -0.2, 0, 0, -0.4));
  const glow = new THREE.PointLight('#8CFF3F', 3, 3);
  glow.position.set(0.78, 1.15, 1.2);
  g.add(glow);
  return g;
}
