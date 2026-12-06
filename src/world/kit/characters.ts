import * as THREE from 'three';
import { C } from './palette';
import { mat } from './materials';
import { capsuleGeo, cylGeo, sphereGeo } from './geometry';
import { at, box, cone, cyl, mesh, rbox, sph, tor } from './primitives';

export interface HomeownerParts {
  /** Everything above the feet — bobbed for idle breathing. */
  upper: THREE.Group;
  /** Shovel pivot (null when built without a shovel). */
  shovel: THREE.Group | null;
}

/** The homeowner: mustard hard hat, teal cardigan, mustache, shovel. */
export function homeowner(o: { shovel?: boolean } = {}): THREE.Group {
  const g = new THREE.Group();
  g.name = 'homeowner';
  const ink = mat(C.ink);
  const teal = mat(C.tealD);
  const skin = mat(C.skin, { r: 0.6 });
  const hat = mat(C.mustard, { r: 0.45 });
  const boot = mat('#4A3A30');

  g.add(at(rbox(0.16, 0.42, 0.18, 0.06, ink), -0.11, 0.21, 0));
  g.add(at(rbox(0.16, 0.42, 0.18, 0.06, ink), 0.11, 0.21, 0));
  g.add(at(rbox(0.2, 0.1, 0.28, 0.05, boot), -0.11, 0.05, 0.05));
  g.add(at(rbox(0.2, 0.1, 0.28, 0.05, boot), 0.11, 0.05, 0.05));

  const upper = new THREE.Group();
  upper.name = 'upper';
  g.add(upper);
  upper.add(mesh(capsuleGeo(0.27, 0.32, 6, 16), teal, 0, 0.72, 0));
  upper.add(at(box(0.04, 0.5, 0.02, C.cream), 0, 0.74, 0.27));
  upper.add(at(mesh(capsuleGeo(0.075, 0.32, 4, 10), teal), -0.33, 0.74, 0.02, 0, 0, 0.35));
  upper.add(at(mesh(capsuleGeo(0.075, 0.32, 4, 10), teal), 0.33, 0.74, 0.08, -0.5, 0, -0.3));
  upper.add(at(sph(0.08, skin), -0.4, 0.55, 0.05));
  upper.add(at(sph(0.08, skin), 0.4, 0.58, 0.2));
  upper.add(at(sph(0.27, skin), 0, 1.3, 0));
  upper.add(at(sph(0.06, skin), 0, 1.27, 0.26));
  // mustache
  upper.add(at(rbox(0.22, 0.06, 0.06, 0.03, mat('#5C3D26')), 0, 1.19, 0.25));
  upper.add(at(sph(0.035, ink), -0.09, 1.36, 0.24));
  upper.add(at(sph(0.035, ink), 0.09, 1.36, 0.24));
  upper.add(mesh(sphereGeo(0.29, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.4, 0));
  upper.add(at(cyl(0.4, 0.4, 0.04, hat), 0, 1.41, 0.04));
  upper.add(at(rbox(0.05, 0.08, 0.3, 0.02, hat), 0, 1.64, 0));

  let shovel: THREE.Group | null = null;
  if (o.shovel !== false) {
    // Pivot at the hand so a swing rotates around the grip.
    shovel = new THREE.Group();
    shovel.name = 'shovel';
    const sh = new THREE.Group();
    sh.add(at(cyl(0.035, 0.035, 1.2, C.wood), 0, 0.6, 0));
    sh.add(at(rbox(0.22, 0.06, 0.06, 0.02, C.ink), 0, 1.2, 0));
    sh.add(at(rbox(0.3, 0.36, 0.04, 0.05, C.steel, { m: 0.6, r: 0.35 }), 0, -0.12, 0.02));
    at(sh, 0.46, 0.18, 0.22, 0.15, 0, -0.18);
    const grip = new THREE.Vector3(0.4, 0.58, 0.2);
    shovel.position.copy(grip);
    sh.position.sub(grip);
    shovel.add(sh);
    upper.add(shovel);
  }

  const parts: HomeownerParts = { upper, shovel };
  g.userData.parts = parts;
  return g;
}

/** Mo the pawnbroker behind his counter: green visor, red shirt. */
export function mo(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'mo';
  const skin = mat('#E0B48A', { r: 0.6 });
  const ink = mat(C.ink);
  g.add(at(mesh(capsuleGeo(0.42, 0.2, 6, 18), mat(C.red)), 0, 0.3, 0));
  g.add(at(rbox(0.3, 0.18, 0.1, 0.03, C.cream), 0, 0.62, 0.36, -0.3));
  g.add(at(sph(0.36, skin), 0, 1.02, 0));
  g.add(at(sph(0.07, skin), 0, 0.98, 0.35));
  g.add(at(sph(0.04, ink), -0.12, 1.08, 0.32));
  g.add(at(sph(0.04, ink), 0.12, 1.08, 0.32));
  g.add(at(rbox(0.1, 0.03, 0.04, 0.015, ink), -0.12, 1.16, 0.33, 0, 0, 0.15));
  g.add(at(rbox(0.1, 0.03, 0.04, 0.015, ink), 0.12, 1.16, 0.33, 0, 0, -0.15));
  g.add(at(tor(0.12, 0.02, ink, {}, Math.PI), 0, 0.92, 0.33, 0, 0, Math.PI));
  const visorMat = mat(C.teal, { t: true, op: 0.85, r: 0.3 });
  g.add(at(cyl(0.37, 0.37, 0.12, mat(C.tealD)), 0, 1.24, 0));
  g.add(at(mesh(cylGeo(0.5, 0.5, 0.03, 32, false, -Math.PI / 2, Math.PI), visorMat), 0, 1.2, 0.05, 0.12));
  g.add(at(rbox(2.4, 0.3, 1.0, 0.06, C.wood), 0, -0.05, 0.6));
  g.add(at(rbox(2.5, 0.08, 1.1, 0.03, C.woodL), 0, 0.12, 0.6));
  return g;
}

/** The bunker cat (end screen). */
export function cat(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'cat';
  const fur = mat(C.mustard, { r: 0.8 });
  g.add(at(mesh(capsuleGeo(0.16, 0.22, 4, 12), fur), 0, 0.2, 0, 0, 0, Math.PI / 2));
  g.add(at(sph(0.15, fur), 0.24, 0.36, 0));
  g.add(at(cone(0.06, 0.12, fur), 0.18, 0.52, 0.05));
  g.add(at(cone(0.06, 0.12, fur), 0.3, 0.52, -0.05));
  g.add(at(mesh(capsuleGeo(0.035, 0.3, 4, 8), fur), -0.3, 0.32, 0, 0, 0, 0.6));
  g.add(at(sph(0.025, C.ink), 0.33, 0.39, 0.1));
  g.add(at(sph(0.025, C.ink), 0.36, 0.39, 0.02));
  return g;
}
