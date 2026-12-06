import * as THREE from 'three';
import { createScene } from '../../engine/render';
import { CAMERA } from '../../engine/cameras';
import type { SlotFactory } from '../../engine/slots';
import { effectBus } from '../../store/effects';
import { room, type RoomHandles, type RoomKind, type Tier } from '../kit';

/** Rooms built in the last moments, so their freshly mounted scene pops in. */
const recent = new Map<string, number>();
const POP_WINDOW_MS = 1500;
effectBus.on((e) => {
  if (e.type === 'built') recent.set(`${e.room}:${e.tier}`, performance.now());
});
const justBuilt = (kind: RoomKind, level: number) => performance.now() - (recent.get(`${kind}:${level}`) ?? -Infinity) < POP_WINDOW_MS;

export interface RoomSceneOpts {
  kind: RoomKind;
  /** Built tier 1–3 (the kit's Tier is 0–2). */
  level: 1 | 2 | 3;
  /** Lights out: a generator without fuel. */
  dark?: boolean;
  /** 'zoom' pushes the camera in (Room sheet opening); 'pop' scales the room in. */
  intro?: 'zoom' | 'pop' | 'none';
  reducedMotion?: boolean;
}

const LOOK = new THREE.Vector3(0, 0.62, -0.6);

/** Straight-on 24° camera distance that keeps the 2.2-wide room in frame. */
function roomDistance(aspect: number): number {
  const base = aspect > 1.9 ? 3.25 : 3.75;
  const fit = 1.25 / (Math.tan(THREE.MathUtils.degToRad(CAMERA.room.fov / 2)) * aspect);
  return Math.max(base, fit);
}

const easeOutBack = (p: number) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
const easeOutCubic = (p: number) => 1 - (1 - p) ** 3;

/**
 * One bunker room as a live slot: a perspective camera straight on (24° FOV),
 * warm bulb, soft key light. Still rooms don't redraw; building or upgrading
 * pops the room in, and an unfuelled generator sits in the dark.
 */
export function roomScene(o: RoomSceneOpts): SlotFactory {
  return (renderer) => {
    const scene = createScene(renderer, o.dark ? 0.25 : 0.55);
    const hemi = new THREE.HemisphereLight('#FFF3D6', '#7A5A40', o.dark ? 0.35 : 1.0);
    const key = new THREE.DirectionalLight('#FFF0D2', o.dark ? 0.35 : 1.4);
    key.position.set(-2, 4, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 });
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    scene.add(hemi, key);

    const g = room(o.kind, (o.level - 1) as Tier);
    g.traverse((m) => {
      if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true;
    });
    const h = g.userData.handles as RoomHandles;
    h.bulb.castShadow = false;
    if (o.dark) {
      h.bulb.visible = false;
      h.light.intensity = 0.15;
      h.light.color.set('#FF7A5A');
    }
    // Scale about the floor's front centre so the pop grows out of the floor.
    const pivot = new THREE.Group();
    pivot.position.set(0, 0, -0.65);
    g.position.set(0, 0, 0.65);
    pivot.add(g);
    scene.add(pivot);

    const camera = new THREE.PerspectiveCamera(CAMERA.room.fov, 1, 0.1, 100);
    const wanted = o.intro ?? 'none';
    const intro = o.reducedMotion ? 'none' : wanted === 'none' && justBuilt(o.kind, o.level) ? 'pop' : wanted;
    let aspect = 0;
    let t = 0;
    const dur = intro === 'zoom' ? 0.9 : 0.55;
    if (intro === 'pop') pivot.scale.setScalar(0.01);

    const place = (k: number) => {
      const z = roomDistance(aspect);
      // Zoom intro starts further out and slightly higher, then settles.
      camera.position.set(0.12, 0.9 + (1 - k) * 0.35, z + (1 - k) * 2.2);
      camera.lookAt(LOOK);
    };

    return {
      scene,
      camera,
      update({ dt, width, height }) {
        let changed = false;
        if (width / height !== aspect) {
          aspect = width / height;
          place(intro === 'zoom' ? easeOutCubic(Math.min(1, t / dur)) : 1);
          changed = true;
        }
        if (intro === 'none' || t >= dur) return changed;
        t += dt;
        const p = Math.min(1, t / dur);
        if (intro === 'pop') pivot.scale.setScalar(Math.max(0.01, easeOutBack(p)));
        else place(easeOutCubic(p));
        return true;
      },
    };
  };
}
