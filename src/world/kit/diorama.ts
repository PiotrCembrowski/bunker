import * as THREE from 'three';
import { C } from './palette';
import { mat } from './materials';
import { roundedBoxGeo } from './geometry';
import { at, box, cyl, rbox, rock, sph } from './primitives';
import { rnd, rr, srand } from './rand';
import { homeowner } from './characters';
import { dirtPile, fence, house, shed, tree } from './yard';

export interface DioramaRoomBounds {
  rx0: number;
  rx1: number;
  ry0: number;
  ry1: number;
  rz: number;
}

export interface DioramaOpts {
  night?: boolean;
  /** Hide the homeowner on the surface (the end screen puts them inside). */
  noOwner?: boolean;
  /** Add props inside the lit bunker room. */
  inside?: (room: THREE.Group, b: DioramaRoomBounds) => void;
}

export interface DioramaHandles {
  bunkerLight: THREE.PointLight;
  house: THREE.Group;
}

/**
 * The title/end-screen voxel diorama (reference `diorama`): a 12×8×8 block of
 * soil layers with the shaft and a lit bunker room carved into the front, the
 * backyard on top. Soil and grass are InstancedMeshes (one draw per layer).
 */
export function diorama(o: DioramaOpts = {}): THREE.Group {
  const S = 0.5;
  const NX = 12;
  const NZ = 8;
  const NY = 8;
  const rows = ['topsoil', 'clay', 'clay', 'rock', 'rock', 'deep', 'deep', 'bedrock'] as const;
  const carved = (x: number, y: number, z: number) =>
    (x === 4 && y <= 4 && z <= 2) || (y >= 4 && y <= 6 && x >= 5 && x <= 10 && z <= 3);

  const byLayer = new Map<string, [number, number, number][]>();
  for (let x = 0; x < NX; x++)
    for (let y = 0; y < NY; y++)
      for (let z = 0; z < NZ; z++) {
        if (carved(x, y, z)) continue;
        const exposed =
          z === 0 ||
          x === NX - 1 ||
          y === 0 ||
          carved(x, y, z - 1) ||
          carved(x + 1, y, z) ||
          carved(x, y - 1, z) ||
          carved(x - 1, y, z) ||
          carved(x, y + 1, z);
        if (!exposed) continue;
        const k = rows[y]!;
        let list = byLayer.get(k);
        if (!list) byLayer.set(k, (list = []));
        list.push([x, y, z]);
      }

  const col: Record<string, string> = { topsoil: '#7A5233', clay: '#B5653A', rock: '#8C877C', deep: '#4B4A55', bedrock: '#2A2630' };
  const root = new THREE.Group();
  root.name = o.night ? 'diorama-night' : 'diorama';
  const rgeo = roundedBoxGeo(S * 0.97, S * 0.97, S * 0.97, 0.05, 2);
  const white = mat('#ffffff', { r: 0.9 });
  const m4 = new THREE.Matrix4();
  const cvar = new THREE.Color();
  srand(3);
  for (const [k, list] of byLayer) {
    const im = new THREE.InstancedMesh(rgeo, white, list.length);
    im.name = `diorama-${k}`;
    list.forEach(([x, y, z], i) => {
      m4.makeTranslation((x - NX / 2 + 0.5) * S, -(y + 0.5) * S, -(z + 0.5) * S);
      im.setMatrixAt(i, m4);
      cvar.set(col[k]!).offsetHSL(0, 0, rr(-0.035, 0.035));
      im.setColorAt(i, cvar);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    root.add(im);
  }

  // Grass cap: one instanced rounded tile per surface cell, two greens.
  const grassCells: [number, number, string][] = [];
  for (let x = 0; x < NX; x++)
    for (let z = 0; z < NZ; z++) {
      if (carved(x, 0, z)) continue;
      grassCells.push([x, z, rnd() > 0.5 ? '#7FB069' : '#76A862']);
    }
  const grass = new THREE.InstancedMesh(roundedBoxGeo(S * 0.98, 0.1, S * 0.98, 0.03), mat('#ffffff', { r: 0.95 }), grassCells.length);
  grass.name = 'diorama-grass';
  grassCells.forEach(([x, z, c], i) => {
    m4.makeTranslation((x - NX / 2 + 0.5) * S, 0.03, -(z + 0.5) * S);
    grass.setMatrixAt(i, m4);
    grass.setColorAt(i, cvar.set(c));
  });
  grass.castShadow = true;
  grass.receiveShadow = true;
  root.add(grass);

  const specks: [string, number, string][] = [
    ['clay', 1, '#F2C9A0'],
    ['rock', 3, '#5E5A52'],
    ['deep', 5, '#E8B530'],
    ['deep', 6, '#E8B530'],
    ['bedrock', 7, '#5FB3B8'],
  ];
  for (const [k, y, c] of specks)
    for (let i = 0; i < 7; i++) {
      const x = Math.floor(rr(0, NX));
      if (carved(x, y, 0)) continue;
      const r = rock(0.05, c, k === 'deep' ? { m: 0.7, r: 0.3 } : {});
      r.position.set((x - NX / 2 + 0.5) * S + rr(-0.15, 0.15), -(y + 0.5) * S + rr(-0.15, 0.15), 0.01);
      root.add(r);
    }

  root.add(at(sph(0.22, mat('#121012', { r: 0.1, m: 0.3 })), (2 - NX / 2) * S, -7.5 * S, 0.02, 0, 0, 0, [1.4, 0.7, 0.5]));

  const lad = new THREE.Group();
  lad.add(at(box(0.04, 2.6, 0.04, C.woodL), -0.14, 0, 0));
  lad.add(at(box(0.04, 2.6, 0.04, C.woodL), 0.14, 0, 0));
  for (let i = 0; i < 9; i++) lad.add(at(box(0.28, 0.035, 0.035, C.woodL), 0, -1.2 + i * 0.3, 0));
  root.add(at(lad, (4 - NX / 2 + 0.5) * S, -1.15, -0.6));

  // Bunker room carved into the front.
  const b: DioramaRoomBounds = { rx0: (5 - NX / 2) * S, rx1: (11 - NX / 2) * S, ry0: -7 * S, ry1: -4 * S, rz: -4 * S };
  const { rx0, rx1, ry0, ry1, rz } = b;
  const room = new THREE.Group();
  room.name = 'diorama-bunker';
  room.add(at(box(rx1 - rx0, 0.06, -rz, '#8C877C'), (rx0 + rx1) / 2, ry0 + 0.03, rz / 2));
  room.add(at(box(rx1 - rx0, ry1 - ry0, 0.06, '#E8DCC0'), (rx0 + rx1) / 2, (ry0 + ry1) / 2, rz + 0.03));
  room.add(at(box(rx1 - rx0, 0.12, 0.08, C.teal), (rx0 + rx1) / 2, ry0 + 0.12, rz + 0.08));
  const bulb = at(sph(0.08, mat('#FFF3C4', { e: '#FFE08A', ei: 2 })), (rx0 + rx1) / 2, ry1 - 0.18, rz / 2);
  bulb.castShadow = false;
  room.add(bulb);
  const bunkerLight = new THREE.PointLight('#FFD98A', o.night ? 6 : 3, 4, 1.5);
  bunkerLight.position.copy(bulb.position);
  bunkerLight.position.y -= 0.1;
  room.add(bunkerLight);

  const bunk = new THREE.Group();
  bunk.add(at(rbox(0.9, 0.1, 0.42, 0.03, C.red), 0, 0.3, 0));
  bunk.add(at(rbox(0.9, 0.1, 0.42, 0.03, C.tealD), 0, 0.8, 0));
  for (const [x, z] of [
    [-0.45, -0.2],
    [0.45, -0.2],
    [-0.45, 0.2],
    [0.45, 0.2],
  ] as const)
    bunk.add(at(box(0.04, 1.0, 0.04, C.steelD), x, 0.5, z));
  bunk.add(at(rbox(0.22, 0.08, 0.3, 0.03, C.cream), -0.3, 0.38, 0));
  bunk.add(at(rbox(0.22, 0.08, 0.3, 0.03, C.cream), -0.3, 0.88, 0));
  room.add(at(bunk, rx0 + 0.6, ry0 + 0.06, rz + 0.35));

  const tbl = new THREE.Group();
  tbl.add(at(rbox(0.6, 0.06, 0.4, 0.02, C.wood), 0, 0.38, 0));
  tbl.add(at(cyl(0.04, 0.04, 0.36, C.ink), 0, 0.18, 0));
  tbl.add(at(box(0.1, 0.01, 0.14, C.cream), -0.1, 0.42, 0.02, 0, 0.3));
  tbl.add(at(box(0.1, 0.01, 0.14, C.cream), 0.12, 0.42, -0.02, 0, -0.2));
  room.add(at(tbl, rx0 + 1.6, ry0 + 0.06, rz / 2 - 0.1));

  const shelf = new THREE.Group();
  shelf.add(box(0.5, 0.04, 0.2, C.woodL));
  [C.red, C.mustard, C.teal, C.red].forEach((c, i) => shelf.add(at(cyl(0.05, 0.05, 0.12, c, { m: 0.4, r: 0.4 }), -0.18 + i * 0.12, 0.08, 0)));
  room.add(at(shelf, rx1 - 0.45, ry1 - 0.5, rz + 0.15));
  room.add(at(box(0.35, 0.25, 0.05, C.night), rx1 - 0.45, ry0 + 0.55, rz + 0.1));
  room.add(at(box(0.29, 0.19, 0.02, mat(C.green, { e: C.green, ei: 1.2 })), rx1 - 0.45, ry0 + 0.55, rz + 0.13));
  o.inside?.(room, b);
  root.add(room);

  // Surface.
  const top = new THREE.Group();
  top.name = 'diorama-surface';
  const hs = at(house(), -1.6, 0.08, -2.4, 0, 0, 0, 0.62);
  top.add(hs);
  top.add(at(shed(), 2.35, 0.08, -3.0, 0, 0, 0, 0.6));
  top.add(at(fence(9), -0.4, 0.08, -3.7, 0, 0, 0, 0.6));
  // tree() and dirtPile() carry their own scale, so only position them.
  const tr = tree(0.75);
  tr.position.set(0.6, 0.08, -3.4);
  top.add(tr);
  const dp = dirtPile(0.7);
  dp.position.set(-0.05, 0.08, -0.55);
  top.add(dp);
  if (!o.noOwner) top.add(at(homeowner(), -0.95, 0.08, -0.6, 0, 0.5, 0, 0.45));
  root.add(top);

  const handles: DioramaHandles = { bunkerLight, house: hs };
  root.userData.handles = handles;
  return root;
}
