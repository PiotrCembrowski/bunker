import * as THREE from 'three';
import { C } from './palette';
import { mat } from './materials';
import { at, box, cone, cyl, grp, ico, mesh, rbox, rock, sph, tor } from './primitives';
import { jitter } from './geometry';
import { rr } from './rand';

/** Cream house with red roof, chimney, teal door. */
export function house(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'house';
  g.add(at(rbox(2.4, 1.5, 1.8, 0.05, C.cream), 0, 0.75, 0));
  g.add(at(rbox(2.5, 0.12, 1.9, 0.03, '#D9C597'), 0, 0.06, 0));
  const roofMat = mat(C.red, { r: 0.7 });
  g.add(at(rbox(2.7, 0.12, 1.25, 0.04, roofMat), 0, 1.82, 0.47, 0.72));
  g.add(at(rbox(2.7, 0.12, 1.25, 0.04, roofMat), 0, 1.82, -0.47, -0.72));
  g.add(at(mesh(gableGeo(), mat('#EADBB5')), -1.18, 1.5, 0, 0, Math.PI / 2));
  g.add(at(rbox(0.3, 0.7, 0.3, 0.03, C.redD), 0.7, 2.1, -0.3));
  g.add(at(rbox(0.5, 0.95, 0.08, 0.04, C.tealD), 0.55, 0.5, 0.91));
  g.add(at(sph(0.04, C.mustard, { m: 0.5 }), 0.72, 0.5, 0.96));
  g.add(houseWindow(-0.5, 0.85, 0.91));
  g.add(houseWindow(1.21, 0.85, 0.1, Math.PI / 2));
  g.add(at(rbox(0.7, 0.08, 0.35, 0.03, C.cream), 0.55, 0.04, 1.08));
  return g;
}

let gable: THREE.ExtrudeGeometry | null = null;
function gableGeo(): THREE.ExtrudeGeometry {
  if (!gable) {
    const s = new THREE.Shape();
    s.moveTo(-0.9, 0);
    s.lineTo(0.9, 0);
    s.lineTo(0, 0.8);
    s.lineTo(-0.9, 0);
    gable = new THREE.ExtrudeGeometry(s, { depth: 2.36, bevelEnabled: false });
    gable.userData.shared = true;
  }
  return gable;
}

function houseWindow(x: number, y: number, z: number, ry = 0): THREE.Group {
  const w = new THREE.Group();
  w.add(rbox(0.55, 0.5, 0.06, 0.03, C.cream));
  w.add(at(box(0.45, 0.4, 0.04, C.turq, { r: 0.15, m: 0.1 }), 0, 0, 0.02));
  w.add(at(box(0.04, 0.4, 0.06, C.cream), 0, 0, 0.03));
  w.add(at(box(0.45, 0.04, 0.06, C.cream), 0, 0, 0.03));
  w.add(at(rbox(0.6, 0.06, 0.12, 0.02, C.cream), 0, -0.27, 0.05));
  return at(w, x, y, z, 0, ry);
}

/** Teal garden shed with a mustard door. */
export function shed(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'shed';
  g.add(at(rbox(1.2, 1.0, 1.0, 0.04, C.teal), 0, 0.5, 0));
  g.add(at(rbox(1.4, 0.14, 1.2, 0.04, C.ink), 0, 1.06, 0, 0, 0, 0.12));
  g.add(at(rbox(0.45, 0.8, 0.06, 0.03, C.mustard), 0.15, 0.42, 0.51));
  g.add(at(box(0.04, 0.6, 0.02, C.mustardD), 0.15, 0.42, 0.55));
  g.add(at(sph(0.035, C.ink), 0.3, 0.42, 0.56));
  return g;
}

/** Picket fence of `n` pickets. */
export function fence(n: number, gap = 0.28): THREE.Group {
  const g = new THREE.Group();
  g.name = 'fence';
  const w = mat(C.cream);
  for (let i = 0; i < n; i++) {
    g.add(at(rbox(0.14, 0.62, 0.06, 0.03, w), i * gap, 0.31, 0));
    g.add(at(cone(0.1, 0.12, w, {}, 4), i * gap, 0.68, 0, 0, Math.PI / 4, 0, [1, 1, 0.42]));
  }
  g.add(at(box(n * gap, 0.06, 0.04, C.cream), ((n - 1) * gap) / 2, 0.42, -0.05));
  g.add(at(box(n * gap, 0.06, 0.04, C.cream), ((n - 1) * gap) / 2, 0.18, -0.05));
  return g;
}

export function tree(s = 1): THREE.Group {
  const g = new THREE.Group();
  g.name = 'tree';
  g.add(at(cyl(0.08, 0.12, 0.8, '#6B4630'), 0, 0.4, 0));
  g.add(at(ico(0.55, '#5E9E4E', {}, 1), 0, 1.05, 0));
  g.add(at(ico(0.4, '#7FB069', {}, 1), 0.25, 1.35, 0.1));
  g.add(at(ico(0.35, '#4E8A44', {}, 1), -0.25, 1.25, -0.1));
  g.scale.setScalar(s);
  return g;
}

export function bush(s = 1): THREE.Group {
  const g = grp(at(ico(0.3, '#6FA85B', {}, 1), 0, 0.22, 0), at(ico(0.22, '#5E9E4E', {}, 1), 0.25, 0.16, 0.05));
  g.name = 'bush';
  g.scale.setScalar(s);
  return g;
}

export function dirtPile(s = 1): THREE.Group {
  const g = new THREE.Group();
  g.name = 'dirtPile';
  const geo = new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  jitter(geo, 0.05, rr);
  g.add(at(mesh(geo, mat('#7A5233', { flat: true })), 0, 0, 0, 0, 0, 0, [1, 0.55, 0.8]));
  for (let i = 0; i < 5; i++) g.add(at(rock(0.08, '#5C3D26'), rr(-0.5, 0.5), 0.03, rr(-0.3, 0.4)));
  g.scale.setScalar(s);
  return g;
}

/** The dig hole at the surface with the top of the ladder. */
export function hole(w = 0.9, d = 0.7): THREE.Group {
  const g = new THREE.Group();
  g.name = 'hole';
  g.add(at(box(w, 0.02, d, '#1E1815', { r: 1 }), 0, 0.012, 0));
  g.add(at(box(w + 0.1, 0.06, 0.06, '#5C3D26'), 0, 0.02, d / 2));
  g.add(at(box(w + 0.1, 0.06, 0.06, '#5C3D26'), 0, 0.02, -d / 2));
  const lad = new THREE.Group();
  lad.add(at(box(0.05, 0.6, 0.05, C.woodL), -0.18, 0.2, 0));
  lad.add(at(box(0.05, 0.6, 0.05, C.woodL), 0.18, 0.2, 0));
  lad.add(at(box(0.36, 0.04, 0.04, C.woodL), 0, 0.15, 0));
  lad.add(at(box(0.36, 0.04, 0.04, C.woodL), 0, 0.38, 0));
  g.add(at(lad, 0, 0, d / 2 - 0.08, -0.2));
  return g;
}

export function wheelbarrow(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'wheelbarrow';
  g.add(at(rbox(0.7, 0.3, 0.45, 0.05, C.red), 0, 0.42, 0, 0, 0, -0.1));
  g.add(at(rock(0.12, '#7A5233'), -0.05, 0.6, 0));
  g.add(at(rock(0.1, '#B5653A'), 0.12, 0.58, 0.06));
  g.add(at(tor(0.14, 0.05, C.ink), 0.42, 0.16, 0, 0, Math.PI / 2));
  g.add(at(box(0.6, 0.04, 0.04, C.ink), -0.45, 0.35, 0.18, 0, 0, 0.3));
  g.add(at(box(0.6, 0.04, 0.04, C.ink), -0.45, 0.35, -0.18, 0, 0, 0.3));
  return g;
}

/** Faint outline of the future oil derrick (desktop yard). */
export function ghostDerrick(): THREE.Group {
  const dr = new THREE.Group();
  dr.name = 'ghostDerrick';
  const ghost = mat('#9AA0A6', { t: true, op: 0.45 });
  for (const x of [-0.4, 0.4]) dr.add(at(box(0.06, 2.0, 0.06, ghost), x * 0.5, 1.0, 0, 0, 0, -x * 0.25));
  dr.add(at(box(0.6, 0.06, 0.06, ghost), 0, 0.7, 0));
  dr.traverse((o) => {
    o.castShadow = false;
  });
  return dr;
}

/** Grass tuft (instanced by the yard). */
export function grassTuft(): THREE.Mesh {
  return cone(0.05, 0.16, C.grassD, {}, 5);
}

export interface PumpJackParts {
  /** The walking beam: rotate about z to nod. */
  beam: THREE.Group;
  crank: THREE.Group;
}

/** A little nodding pump jack for an oil pocket with a derrick on it. */
export function pumpJack(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'pumpJack';
  g.add(at(rbox(1.3, 0.1, 0.5, 0.03, C.ink, { r: 0.6 }), 0, 0.05, 0));
  // Samson post: an A-frame holding the beam's pivot.
  for (const z of [-0.14, 0.14]) {
    g.add(at(box(0.06, 0.78, 0.06, C.red, { r: 0.45 }), -0.16, 0.48, z, 0, 0, -0.18));
    g.add(at(box(0.06, 0.78, 0.06, C.red, { r: 0.45 }), 0.16, 0.48, z, 0, 0, 0.18));
  }
  const beam = new THREE.Group();
  beam.position.set(0, 0.86, 0);
  beam.add(at(rbox(1.25, 0.09, 0.09, 0.02, C.mustard, { r: 0.4 }), 0.05, 0, 0));
  // Horse head on the well end.
  beam.add(at(rbox(0.16, 0.34, 0.12, 0.04, C.mustard, { r: 0.4 }), -0.6, -0.08, 0));
  beam.add(at(cyl(0.008, 0.008, 0.62, C.ink), -0.66, -0.44, 0));
  g.add(beam);
  const crank = new THREE.Group();
  crank.position.set(0.5, 0.34, 0);
  crank.add(at(rbox(0.34, 0.12, 0.08, 0.03, C.steelD, { m: 0.5 }), 0.08, 0, 0.12));
  g.add(at(rbox(0.22, 0.22, 0.2, 0.04, C.steel, { m: 0.5 }), 0.5, 0.2, -0.05));
  g.add(crank);
  g.add(at(cyl(0.05, 0.05, 0.12, C.steel, { m: 0.6 }), -0.66, 0.16, 0));
  const parts: PumpJackParts = { beam, crank };
  g.userData.parts = parts;
  return g;
}
