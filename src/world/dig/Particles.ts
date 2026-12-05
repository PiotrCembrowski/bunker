import * as THREE from 'three';
import { roundedBoxGeo } from '../kit/geometry';
import { mat } from '../kit/materials';

const POOL = 256;
const GRAVITY = -11;

interface Crumb {
  p: THREE.Vector3;
  v: THREE.Vector3;
  r: THREE.Euler;
  spin: THREE.Vector3;
  size: number;
  life: number;
  max: number;
  color: THREE.Color;
}

const m4 = new THREE.Matrix4();
const q = new THREE.Quaternion();
const s = new THREE.Vector3();

/** Pooled crumble particles: small rounded chunks in the layer colour (CPU sim). */
export class Particles {
  readonly mesh: THREE.InstancedMesh;
  private readonly crumbs: Crumb[] = [];
  private next = 0;

  constructor() {
    this.mesh = new THREE.InstancedMesh(roundedBoxGeo(1, 1, 1, 0.2, 1), mat('#FFFFFF', { r: 0.9, flat: true, env: 0.4 }), POOL);
    this.mesh.name = 'crumbs';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color());
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.count = 0;
    for (let i = 0; i < POOL; i++)
      this.crumbs.push({
        p: new THREE.Vector3(),
        v: new THREE.Vector3(),
        r: new THREE.Euler(),
        spin: new THREE.Vector3(),
        size: 0,
        life: 0,
        max: 1,
        color: new THREE.Color(),
      });
  }

  /** Burst `count` crumbs from a point (front face of a tile). */
  burst(x: number, y: number, z: number, color: THREE.ColorRepresentation, count: number, power = 1): void {
    const base = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      const c = this.crumbs[this.next]!;
      this.next = (this.next + 1) % POOL;
      c.p.set(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.5) * 0.7, z + Math.random() * 0.1);
      const a = Math.random() * Math.PI * 2;
      const sp = (0.8 + Math.random() * 1.6) * power;
      c.v.set(Math.cos(a) * sp, 1.2 + Math.random() * 2.4 * power, 0.6 + Math.random() * 1.6);
      c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      c.spin.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 12);
      c.size = 0.05 + Math.random() * 0.08;
      c.max = c.life = 0.55 + Math.random() * 0.45;
      c.color.copy(base).multiplyScalar(0.85 + Math.random() * 0.3);
    }
  }

  update(dt: number): void {
    let n = 0;
    for (const c of this.crumbs) {
      if (c.life <= 0) continue;
      c.life -= dt;
      if (c.life <= 0) continue;
      c.v.y += GRAVITY * dt;
      c.p.addScaledVector(c.v, dt);
      c.r.x += c.spin.x * dt;
      c.r.y += c.spin.y * dt;
      c.r.z += c.spin.z * dt;
      const k = Math.min(1, c.life / (c.max * 0.4));
      s.setScalar(c.size * k);
      m4.compose(c.p, q.setFromEuler(c.r), s);
      this.mesh.setMatrixAt(n, m4);
      this.mesh.setColorAt(n, c.color);
      n++;
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    if (n) {
      this.mesh.instanceMatrix.needsUpdate = true;
      this.mesh.instanceColor!.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.dispose();
  }
}
