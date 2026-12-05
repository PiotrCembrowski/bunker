import * as THREE from 'three';
import { C } from './palette';
import { mat } from './materials';
import { at, box, cone, cyl, ico, rbox, sph, tor } from './primitives';
import { rr, srand } from './rand';

export type RoomKind =
  | 'airlock'
  | 'bunks'
  | 'food'
  | 'water'
  | 'generator'
  | 'air'
  | 'medical'
  | 'workshop'
  | 'comms'
  | 'arcade'
  | 'cinema'
  | 'toilet';

export const ROOM_KINDS: readonly RoomKind[] = [
  'airlock',
  'bunks',
  'food',
  'water',
  'generator',
  'air',
  'medical',
  'workshop',
  'comms',
  'arcade',
  'cinema',
  'toilet',
];

/** 0 = Makeshift (planks), 1 = Solid (concrete), 2 = High-tech (mint, green strip). */
export type Tier = 0 | 1 | 2;

const TIER = [
  { wall: '#D9B886', side: '#C9A26B', floor: '#8A6A43', ceil: '#9A7748', plank: true, glow: false },
  { wall: '#DCD3C0', side: '#C9C0AC', floor: '#8C877C', ceil: '#A79C88', plank: false, glow: false },
  { wall: '#D6F3EE', side: '#B5E3DC', floor: '#2E9C93', ceil: '#9FD8D0', plank: false, glow: true },
] as const;

/** Interior box dimensions shared by every room. */
export const ROOM_DIMS = { W: 2.2, H: 1.32, D: 1.3 } as const;

export interface RoomHandles {
  bulb: THREE.Mesh;
  light: THREE.PointLight;
}

/** Open dollhouse box: floor, back wall, side walls, ceiling, warm bulb + PointLight. */
export function roomShell(t: Tier): THREE.Group {
  const T = TIER[t];
  const { W, H, D } = ROOM_DIMS;
  const g = new THREE.Group();
  g.name = `shell-${t}`;
  g.add(at(box(W, 0.08, D, T.floor, { r: 0.9 }), 0, -0.04, -D / 2));
  g.add(at(box(W, H, 0.08, T.wall, { r: 0.95 }), 0, H / 2, -D));
  g.add(at(box(0.08, H, D, T.side, { r: 0.95 }), -W / 2, H / 2, -D / 2));
  g.add(at(box(0.08, H, D, T.side, { r: 0.95 }), W / 2, H / 2, -D / 2));
  g.add(at(box(W, 0.08, D, T.ceil), 0, H + 0.04, -D / 2));
  if (T.plank) for (let i = 1; i < 4; i++) g.add(at(box(W, 0.015, 0.02, '#B08A57'), 0, (i * H) / 4, -D + 0.05));
  if (T.glow) g.add(at(box(W - 0.3, 0.04, 0.04, mat(C.green, { e: C.green, ei: 1.5 })), 0, H - 0.06, -D + 0.08));
  const bulb = at(sph(0.06, mat('#FFF3C4', { e: '#FFE08A', ei: 2 })), 0, H - 0.12, -D / 2);
  bulb.castShadow = false;
  g.add(bulb);
  const light = new THREE.PointLight('#FFE2A8', 2.2, 4, 1.4);
  light.position.set(0, H - 0.25, -D / 2 + 0.2);
  g.add(light);
  const handles: RoomHandles = { bulb, light };
  g.userData.handles = handles;
  g.userData.dims = { W, H, D };
  return g;
}

/** Prop set for a room kind at a tier (reference `props`, plus 4 new kinds). */
export function roomProps(kind: RoomKind, t: Tier): THREE.Group {
  const g = new THREE.Group();
  g.name = `props-${kind}-${t}`;
  switch (kind) {
    case 'bunks':
      bunks(g, t);
      break;
    case 'airlock': {
      const d = new THREE.Group();
      d.add(at(cyl(0.45, 0.45, 0.1, C.teal, { m: 0.4, r: 0.4 }, 32), 0, 0, 0, Math.PI / 2));
      d.add(at(tor(0.2, 0.035, C.mustard, { m: 0.5 }), 0, 0, 0.07));
      d.add(at(box(0.5, 0.04, 0.04, C.mustard), 0, 0, 0.08));
      d.add(at(box(0.04, 0.5, 0.04, C.mustard), 0, 0, 0.08));
      d.add(at(tor(0.47, 0.04, C.steelD, { m: 0.6 }), 0, 0, 0.03));
      g.add(at(d, 0.2, 0.62, -1.2));
      const lad = new THREE.Group();
      lad.add(at(box(0.04, 1.3, 0.04, C.steelD), -0.15, 0.65, 0));
      lad.add(at(box(0.04, 1.3, 0.04, C.steelD), 0.15, 0.65, 0));
      for (let i = 0; i < 5; i++) lad.add(at(box(0.3, 0.03, 0.03, C.steelD), 0, 0.15 + i * 0.25, 0));
      g.add(at(lad, -0.75, 0, -0.9));
      break;
    }
    case 'food': {
      srand(77);
      const sh = new THREE.Group();
      for (const y of [0.3, 0.7]) {
        sh.add(at(box(0.9, 0.04, 0.3, '#ECEFEA', { m: 0.3 }), 0, y, 0));
        [C.red, C.mustard, C.teal, C.red, C.mustard].forEach((c, i) =>
          sh.add(at(cyl(0.06, 0.06, 0.16, c, { m: 0.5, r: 0.35 }), -0.34 + i * 0.17, y + 0.1, 0)),
        );
      }
      g.add(at(sh, -0.5, 0, -1.05));
      const pl = new THREE.Group();
      pl.add(at(rbox(0.8, 0.22, 0.4, 0.04, '#5C3D26'), 0, 0.11, 0));
      for (let i = 0; i < 5; i++) {
        pl.add(at(cone(0.07, 0.3, '#5FB35A'), -0.3 + i * 0.15, 0.36, rr(-0.08, 0.08)));
        pl.add(at(ico(0.07, C.red), -0.3 + i * 0.15, 0.3, 0.12));
      }
      pl.add(at(box(0.8, 0.04, 0.2, mat('#F0A0F0', { e: '#C060FF', ei: 0.6 })), 0, 0.85, 0));
      g.add(at(pl, 0.5, 0, -0.75));
      break;
    }
    case 'water':
      g.add(at(cyl(0.32, 0.32, 0.9, C.turq, { m: 0.2, r: 0.3 }), -0.45, 0.45, -0.85));
      g.add(at(tor(0.33, 0.03, C.steelD, { m: 0.6 }), -0.45, 0.6, -0.85, Math.PI / 2));
      g.add(at(cyl(0.05, 0.05, 0.8, C.steelD, { m: 0.6 }), 0.0, 0.85, -0.85, 0, 0, Math.PI / 2));
      g.add(at(cyl(0.05, 0.05, 0.7, C.steelD, { m: 0.6 }), 0.4, 0.5, -0.85));
      g.add(at(rbox(0.36, 0.3, 0.3, 0.04, C.cream), 0.55, 0.15, -0.8));
      g.add(at(sph(0.07, mat(C.turq, { t: true, op: 0.8 })), 0.4, 0.35, -0.75));
      break;
    case 'generator': {
      const gen = new THREE.Group();
      gen.name = 'generator';
      gen.add(at(rbox(0.9, 0.55, 0.5, 0.06, C.mustard, { m: 0.3, r: 0.45 }), 0, 0.28, 0));
      for (let i = 0; i < 4; i++) gen.add(at(box(0.5, 0.03, 0.02, C.ink), 0, 0.15 + i * 0.08, 0.26));
      gen.add(at(cyl(0.05, 0.05, 0.6, C.steelD, { m: 0.6 }), 0.3, 0.85, -0.1));
      gen.add(at(box(0.12, 0.2, 0.02, C.red), -0.3, 0.38, 0.26));
      g.add(at(gen, -0.3, 0, -0.85));
      g.add(at(barrelProp(), 0.6, 0, -0.7));
      break;
    }
    case 'air': {
      const fan = new THREE.Group();
      fan.name = 'fan';
      fan.add(at(cyl(0.36, 0.36, 0.1, C.cream, {}, 32), 0, 0, 0, Math.PI / 2));
      for (let i = 0; i < 4; i++)
        fan.add(at(rbox(0.3, 0.1, 0.02, 0.03, C.teal), Math.cos(i * 1.57) * 0.14, Math.sin(i * 1.57) * 0.14, 0.06, 0, 0, i * 1.57 + 0.4));
      fan.add(at(tor(0.36, 0.03, C.steelD, { m: 0.5 }), 0, 0, 0.05));
      g.add(at(fan, -0.4, 0.7, -1.2));
      g.add(at(rbox(0.45, 0.8, 0.4, 0.04, '#A79C88', { m: 0.3 }), 0.55, 0.4, -0.95));
      for (let i = 0; i < 5; i++) g.add(at(box(0.35, 0.03, 0.02, C.steelD), 0.55, 0.2 + i * 0.12, -0.74));
      break;
    }
    case 'medical': {
      g.add(at(rbox(0.95, 0.12, 0.45, 0.03, C.cream), -0.3, 0.42, -0.75));
      g.add(at(box(0.04, 0.4, 0.04, C.steel), -0.7, 0.2, -0.6));
      g.add(at(box(0.04, 0.4, 0.04, C.steel), 0.1, 0.2, -0.6));
      g.add(at(rbox(0.25, 0.08, 0.3, 0.03, '#FFFFFF'), -0.62, 0.52, -0.75));
      const cab = new THREE.Group();
      cab.add(rbox(0.45, 0.55, 0.25, 0.03, C.cream));
      cab.add(at(box(0.08, 0.28, 0.02, C.red), 0, 0, 0.13));
      cab.add(at(box(0.28, 0.08, 0.02, C.red), 0, 0, 0.13));
      g.add(at(cab, 0.6, 0.75, -1.1));
      break;
    }
    case 'workshop':
      g.add(at(rbox(1.3, 0.08, 0.45, 0.02, C.wood), 0, 0.5, -0.9));
      g.add(at(box(0.05, 0.5, 0.05, C.ink), -0.6, 0.25, -0.75));
      g.add(at(box(0.05, 0.5, 0.05, C.ink), 0.6, 0.25, -0.75));
      g.add(at(box(1.3, 0.6, 0.03, C.woodL), 0, 0.95, -1.2));
      g.add(at(box(0.04, 0.35, 0.04, C.wood), -0.4, 0.95, -1.15, 0, 0, 0.2));
      g.add(at(rbox(0.18, 0.08, 0.06, 0.02, C.steel, { m: 0.6 }), -0.43, 1.12, -1.15));
      g.add(at(tor(0.1, 0.025, C.red), 0.1, 1.0, -1.15));
      g.add(at(box(0.3, 0.05, 0.04, C.steel, { m: 0.6 }), 0.4, 0.95, -1.15, 0, 0, -0.5));
      g.add(at(rbox(0.25, 0.18, 0.2, 0.03, C.red), 0.35, 0.63, -0.85));
      break;
    // --- Added in the port (no reference props): same vocabulary and palette. ---
    case 'comms': {
      g.add(at(rbox(1.4, 0.08, 0.5, 0.02, C.wood), 0, 0.55, -0.95));
      g.add(at(box(0.05, 0.55, 0.05, C.ink), -0.62, 0.27, -0.78));
      g.add(at(box(0.05, 0.55, 0.05, C.ink), 0.62, 0.27, -0.78));
      const set = new THREE.Group();
      set.add(rbox(0.7, 0.36, 0.3, 0.06, C.wood, { r: 0.55 }));
      set.add(at(rbox(0.42, 0.16, 0.04, 0.03, '#121012'), 0.08, 0.04, 0.15));
      set.add(at(box(0.36, 0.11, 0.02, mat(C.green, { e: C.green, ei: 1.3 })), 0.08, 0.04, 0.17));
      set.add(at(cyl(0.05, 0.05, 0.05, C.gold, { m: 0.8, r: 0.3 }), -0.24, -0.08, 0.16, Math.PI / 2));
      g.add(at(set, -0.15, 0.77, -1.0));
      g.add(at(tor(0.12, 0.025, C.ink, {}, Math.PI), 0.45, 0.66, -0.95, 0, 0.4));
      g.add(at(cyl(0.015, 0.015, 0.9, C.steel, { m: 0.7 }), 0.2, 1.05, -1.15, 0, 0, -0.35));
      g.add(at(box(0.5, 0.36, 0.02, C.cream), 0.55, 1.0, -1.24));
      g.add(at(box(0.18, 0.12, 0.022, C.teal), 0.48, 1.04, -1.235));
      break;
    }
    case 'arcade':
      for (const [x, c] of [
        [-0.5, C.red],
        [0.35, C.tealD],
      ] as const) {
        const cab = new THREE.Group();
        cab.add(at(rbox(0.5, 1.0, 0.45, 0.05, c), 0, 0.5, 0));
        cab.add(at(rbox(0.38, 0.28, 0.05, 0.03, '#121012'), 0, 0.78, 0.22, -0.15));
        cab.add(at(box(0.32, 0.22, 0.02, mat(C.green, { e: C.green, ei: 1.2 })), 0, 0.78, 0.25, -0.15));
        cab.add(at(rbox(0.46, 0.06, 0.2, 0.02, C.ink), 0, 0.56, 0.28));
        cab.add(at(sph(0.035, C.mustard), -0.08, 0.62, 0.3));
        cab.add(at(rbox(0.5, 0.12, 0.47, 0.03, C.mustard), 0, 1.04, 0));
        g.add(at(cab, x, 0, -0.95, 0, -x * 0.25));
      }
      g.add(at(cyl(0.14, 0.12, 0.3, C.red), 0.85, 0.15, -0.55));
      break;
    case 'cinema':
      g.add(at(rbox(1.6, 0.8, 0.04, 0.02, mat(C.creamL, { e: '#FFF1C9', ei: 0.25 })), 0, 0.85, -1.22));
      g.add(at(box(1.7, 0.06, 0.06, C.ink), 0, 1.27, -1.2));
      for (let row = 0; row < 2; row++)
        for (let i = 0; i < 3; i++) {
          const seat = new THREE.Group();
          seat.add(at(rbox(0.36, 0.14, 0.3, 0.05, C.red), 0, 0.2, 0));
          seat.add(at(rbox(0.36, 0.32, 0.08, 0.05, C.red), 0, 0.36, -0.13));
          g.add(at(seat, -0.5 + i * 0.5, row * 0.06, -0.55 + row * 0.35));
        }
      g.add(at(cyl(0.07, 0.05, 0.16, C.cream), 0.85, 0.08, -0.3));
      g.add(at(cyl(0.071, 0.071, 0.04, C.red), 0.85, 0.12, -0.3));
      break;
    case 'toilet': {
      g.add(at(goldToilet(), 0.15, 0, -0.85, 0, -0.2));
      g.add(at(box(0.04, 0.45, 0.04, C.steelD, { m: 0.5 }), -0.6, 0.22, -1.05));
      g.add(at(cyl(0.07, 0.07, 0.12, C.creamL), -0.6, 0.5, -1.0, 0, 0, Math.PI / 2));
      g.add(at(box(0.5, 0.36, 0.02, mat(C.gold, { m: 0.9, r: 0.25 })), 0.15, 1.0, -1.24));
      break;
    }
  }
  return g;
}

function bunks(g: THREE.Group, t: Tier) {
  const n = t === 0 ? 1 : 2;
  for (let k = 0; k < n; k++) {
    const x = n === 1 ? -0.1 : -0.5 + k * 1.0;
    const b = new THREE.Group();
    if (t === 0) {
      b.add(at(rbox(0.8, 0.2, 0.45, 0.03, C.woodL), 0, 0.1, 0));
      b.add(at(rbox(0.8, 0.2, 0.45, 0.03, C.woodL), 0.9, 0.1, 0));
      b.add(at(rbox(0.74, 0.08, 0.4, 0.03, '#A79C88'), 0, 0.24, 0));
      b.add(at(rbox(0.74, 0.08, 0.4, 0.03, C.red), 0.9, 0.24, 0));
      b.add(at(rbox(0.2, 0.07, 0.28, 0.03, C.cream), -0.24, 0.31, 0));
    } else if (t === 1) {
      [0.3, 0.8].forEach((y, i) => {
        b.add(at(rbox(0.8, 0.08, 0.42, 0.03, i ? C.mustard : C.tealD), 0, y, 0));
        b.add(at(rbox(0.2, 0.06, 0.28, 0.03, C.cream), -0.26, y + 0.07, 0));
      });
      for (const [px, pz] of [
        [-0.4, -0.2],
        [0.4, -0.2],
        [-0.4, 0.2],
        [0.4, 0.2],
      ] as const)
        b.add(at(box(0.04, 1.0, 0.04, C.steelD, { m: 0.5, r: 0.4 }), px, 0.5, pz));
    } else {
      for (const y of [0.3, 0.78]) {
        b.add(at(rbox(0.85, 0.34, 0.46, 0.15, C.teal), 0, y, 0));
        b.add(at(rbox(0.6, 0.2, 0.05, 0.08, mat('#C9F1EA', { t: true, op: 0.7, r: 0.1 })), 0, y + 0.02, 0.22));
        b.add(at(sph(0.03, mat(C.green, { e: C.green, ei: 2 })), 0.34, y, 0.24));
      }
    }
    g.add(at(b, x, 0, -0.75));
  }
  if (t === 0) g.add(at(rbox(0.35, 0.3, 0.3, 0.02, C.woodL), 0.85, 0.15, -0.95));
}

/** Oil barrel prop (generator room, derrick). */
export function barrelProp(): THREE.Group {
  const bar = new THREE.Group();
  bar.add(at(cyl(0.17, 0.17, 0.5, C.ink, { r: 0.5 }), 0, 0.25, 0));
  bar.add(at(tor(0.17, 0.02, C.teal), 0, 0.12, 0, Math.PI / 2));
  bar.add(at(tor(0.17, 0.02, C.teal), 0, 0.38, 0, Math.PI / 2));
  return bar;
}

/** The gold-plated toilet (from the reference night scene). */
export function goldToilet(): THREE.Group {
  const toilet = new THREE.Group();
  toilet.name = 'goldToilet';
  const gm = mat(C.gold, { m: 0.9, r: 0.25 });
  toilet.add(at(rbox(0.28, 0.24, 0.34, 0.08, gm), 0, 0.14, 0));
  toilet.add(at(rbox(0.3, 0.32, 0.1, 0.04, gm), 0, 0.4, -0.15));
  toilet.add(at(tor(0.12, 0.03, gm), 0, 0.27, 0.02, Math.PI / 2));
  return toilet;
}

/** A complete room: shell + props. */
export function room(kind: RoomKind, t: Tier): THREE.Group {
  const g = new THREE.Group();
  g.name = `room-${kind}-${t}`;
  const shell = roomShell(t);
  g.add(shell);
  g.add(roomProps(kind, t));
  g.userData.handles = shell.userData.handles;
  return g;
}
