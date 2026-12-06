import * as THREE from 'three';
import { C } from './palette';
import { mat } from './materials';
import { circleGeo } from './geometry';
import { at, box, cyl, mesh, rbox, sph, tor } from './primitives';

/**
 * The 3D Doomsday Clock (reference `clock3d`), as a live prop: `set(minutes)`
 * moves the hands, and at 0 the face turns red with cream ticks and hands.
 */
export class ClockProp {
  readonly group = new THREE.Group();
  private readonly face: THREE.Mesh;
  private readonly wedge: THREE.Mesh;
  private readonly ticks: THREE.Mesh[] = [];
  private readonly minuteHand: THREE.Group;
  private readonly hourHand: THREE.Group;
  private readonly handMeshes: THREE.Mesh[] = [];
  private readonly hub: THREE.Mesh;
  private midnight: boolean | null = null;

  constructor(minutes = 3) {
    const g = this.group;
    g.name = 'clock';
    this.face = at(cyl(1, 1, 0.22, C.creamL, { r: 0.5 }, 48), 0, 0, 0, Math.PI / 2);
    g.add(this.face);
    g.add(at(tor(1, 0.09, C.ink, { r: 0.4 }), 0, 0, 0.02));
    this.wedge = mesh(circleGeo(0.86, 32, Math.PI / 2, Math.PI / 4), mat(C.red));
    this.wedge.position.z = 0.115;
    g.add(this.wedge);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const t = at(box(0.05, i % 3 ? 0.1 : 0.18, 0.03, C.ink), Math.sin(a) * 0.82, Math.cos(a) * 0.82, 0.13, 0, 0, -a);
      this.ticks.push(t);
      g.add(t);
    }
    this.minuteHand = this.hand(0.75, 0.06);
    this.hourHand = this.hand(0.5, 0.1);
    this.hub = at(cyl(0.08, 0.08, 0.06, C.ink), 0, 0, 0.2, Math.PI / 2);
    g.add(this.hub);
    g.add(at(sph(0.14, C.mustard, { m: 0.4, r: 0.35 }), 0, 1.12, 0));
    this.set(minutes);
  }

  private hand(len: number, w: number): THREE.Group {
    const h = new THREE.Group();
    const m = at(rbox(w, len, 0.04, 0.02, C.ink), 0, len / 2, 0);
    this.handMeshes.push(m);
    h.add(m);
    h.position.z = 0.17;
    this.group.add(h);
    return h;
  }

  /** Minutes to midnight (0–15). Fractions sweep the hands smoothly. */
  set(minutes: number): void {
    const mins = Math.max(0, minutes);
    this.minuteHand.rotation.z = (mins * 6 * Math.PI) / 180;
    this.hourHand.rotation.z = (mins * 0.5 * Math.PI) / 180;
    const midnight = mins <= 0;
    if (midnight === this.midnight) return;
    this.midnight = midnight;
    this.face.material = midnight ? mat(C.red, { r: 0.5 }) : mat(C.creamL, { r: 0.5 });
    this.wedge.visible = !midnight;
    const detail = midnight ? mat(C.cream) : mat(C.ink);
    for (const t of this.ticks) t.material = detail;
    for (const h of this.handMeshes) h.material = detail;
    this.hub.material = detail;
  }
}

/** Static builder matching the reference signature. */
export function clock3d(minutes = 3, midnight = false): THREE.Group {
  const c = new ClockProp(midnight ? 0 : minutes);
  return c.group;
}
