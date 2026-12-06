import * as THREE from 'three';
import { item, type ItemModel } from '../kit/items';
import { disposeObject } from '../../engine/dispose';

interface Pop {
  obj: THREE.Group;
  from: THREE.Vector3;
  t: number;
  size: number;
}

const RISE = 0.45;
const HOLD = 0.55;
const FLY = 0.4;
const box = new THREE.Box3();
const size = new THREE.Vector3();
const center = new THREE.Vector3();

/**
 * A find pops out of its block, spins, then shrinks away toward the HUD
 * ("into the inventory"). Models are built per pop; geometry is shared.
 */
export class FindPop {
  readonly group = new THREE.Group();
  private readonly pops: Pop[] = [];
  /** Where finds fly to, in world space (set from the camera each frame). */
  readonly target = new THREE.Vector3();

  constructor() {
    this.group.name = 'find-pops';
  }

  spawn(model: string, x: number, y: number, z = 0.35): void {
    const inner = item(model as ItemModel);
    // Normalise: largest side 0.95 units, centred.
    box.setFromObject(inner);
    box.getSize(size);
    box.getCenter(center);
    const k = 0.95 / Math.max(size.x, size.y, size.z, 0.01);
    inner.scale.setScalar(k);
    inner.position.set(-center.x * k, -center.y * k, -center.z * k);
    inner.traverse((o) => {
      if (o instanceof THREE.Mesh) o.castShadow = true;
    });
    const obj = new THREE.Group();
    obj.add(inner);
    obj.position.set(x, y, z);
    obj.scale.setScalar(0.01);
    this.group.add(obj);
    this.pops.push({ obj, from: new THREE.Vector3(x, y, z), t: 0, size: 1 });
  }

  get active(): boolean {
    return this.pops.length > 0;
  }

  update(dt: number, reducedMotion: boolean): void {
    for (let i = this.pops.length - 1; i >= 0; i--) {
      const p = this.pops[i]!;
      p.t += dt;
      const o = p.obj;
      if (p.t < RISE) {
        const k = p.t / RISE;
        const e = 1 - (1 - k) ** 3;
        o.position.set(p.from.x, p.from.y + e * 1.1, p.from.z + e * 0.5);
        o.scale.setScalar(reducedMotion ? 1.15 : 0.2 + e * 0.95 + Math.sin(k * Math.PI) * 0.15);
      } else if (p.t < RISE + HOLD) {
        o.position.y = p.from.y + 1.1 + Math.sin((p.t - RISE) * 6) * 0.03;
        o.scale.setScalar(1.15);
      } else if (p.t < RISE + HOLD + FLY) {
        const k = (p.t - RISE - HOLD) / FLY;
        const e = k * k;
        const start = new THREE.Vector3(p.from.x, p.from.y + 1.1, p.from.z + 0.5);
        o.position.lerpVectors(start, this.target, e);
        o.scale.setScalar(1.15 * (1 - e * 0.85));
      } else {
        disposeObject(o);
        this.pops.splice(i, 1);
        continue;
      }
      o.rotation.y += dt * (reducedMotion ? 1.5 : 5);
    }
  }

  dispose(): void {
    for (const p of this.pops) disposeObject(p.obj);
    this.pops.length = 0;
    this.group.removeFromParent();
  }
}
