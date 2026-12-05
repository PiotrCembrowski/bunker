import * as THREE from 'three';
import { createRenderer, createScene } from './render';
import { dayLights, shadowCatcher } from './lighting';
import { persFit } from './cameras';
import { disposeObject } from './dispose';
import { ClockProp, homeowner, item, room, type ItemModel, type RoomKind, type Tier } from '../world/kit';

/**
 * Render-to-texture icon cache: each 3D icon (item, tool, clock, room) is
 * rendered once on a small offscreen renderer and kept as a PNG data URL for
 * <img> tags, so UI icons cost nothing per frame.
 *
 * Keys: `item:<model>`, `clock:<minutes>`, `room:<kind>:<tier>`, `owner`.
 */

type Listener = () => void;

const urls = new Map<string, string>();
const listeners = new Map<string, Set<Listener>>();
const queue: { key: string; size: number }[] = [];
let renderer: THREE.WebGLRenderer | null = null;
let pumping = false;

function getRenderer(size: number): THREE.WebGLRenderer {
  if (!renderer) {
    const canvas = document.createElement('canvas');
    renderer = createRenderer({ canvas, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
  }
  renderer.setSize(size, size, false);
  return renderer;
}

interface Built {
  scene: THREE.Scene;
  camera: THREE.Camera;
}

function build(key: string, size: number, r: THREE.WebGLRenderer): Built {
  const scene = createScene(r);
  const [kind, a, b] = key.split(':');
  switch (kind) {
    case 'clock': {
      dayLights(scene, { shadowSize: 2, keyPos: [-3, 5, 7], hemi: 1.4, shadowMapSize: 512 });
      const c = new ClockProp(Number(a));
      c.group.rotation.y = 0.35;
      scene.add(c.group);
      return { scene, camera: persFit(c.group, 0, 4, size, size, 24, 1.0) };
    }
    case 'room': {
      dayLights(scene, { shadowSize: 3, keyPos: [-2, 4, 6], key: 1.6, hemi: 1.2, shadowMapSize: 512 });
      const g = room(a as RoomKind, Number(b ?? 0) as Tier);
      scene.add(g);
      return { scene, camera: persFit(g, 18, 14, size, size, 24, 0.9) };
    }
    case 'owner': {
      dayLights(scene, { shadowSize: 2, keyPos: [-3, 6, 6], hemi: 1.4, shadowMapSize: 512 });
      shadowCatcher(scene, 6, 0, 0.3);
      const o = homeowner();
      o.rotation.y = 0.35;
      scene.add(o);
      return { scene, camera: persFit(o, 15, 12, size, size, 26, 0.95) };
    }
    default: {
      dayLights(scene, { shadowSize: 3, keyPos: [-3, 7, 5], key: 2.2, hemi: 1.4, shadowMapSize: 512 });
      shadowCatcher(scene, 8, 0, 0.3);
      const o = item(a as ItemModel);
      o.rotation.y = 0.2;
      scene.add(o);
      return { scene, camera: persFit(o, 25, 28, size, size, 28, 1.05) };
    }
  }
}

function renderIcon(key: string, size: number): string {
  const r = getRenderer(size);
  const { scene, camera } = build(key, size, r);
  r.setClearColor(0x000000, 0);
  r.clear();
  r.render(scene, camera);
  const url = r.domElement.toDataURL('image/png');
  for (const c of [...scene.children]) disposeObject(c);
  return url;
}

function pump() {
  if (pumping) return;
  pumping = true;
  const next = () => {
    const job = queue.shift();
    if (!job) {
      pumping = false;
      return;
    }
    const id = `${job.key}@${job.size}`;
    if (!urls.has(id)) {
      try {
        urls.set(id, renderIcon(job.key, job.size));
      } catch (err) {
        console.error('icon render failed', job.key, err);
        urls.set(id, '');
      }
      for (const l of listeners.get(id) ?? []) l();
    }
    // One icon per frame keeps the main thread responsive.
    requestAnimationFrame(next);
  };
  requestAnimationFrame(next);
}

export const iconCache = {
  /** Data URL if already rendered; otherwise queues it and returns undefined. */
  get(key: string, size = 128): string | undefined {
    const id = `${key}@${size}`;
    const u = urls.get(id);
    if (u !== undefined) return u;
    if (!queue.some((j) => j.key === key && j.size === size)) queue.push({ key, size });
    pump();
    return undefined;
  },
  subscribe(key: string, size: number, fn: Listener): () => void {
    const id = `${key}@${size}`;
    let set = listeners.get(id);
    if (!set) listeners.set(id, (set = new Set()));
    set.add(fn);
    return () => set.delete(fn);
  },
  /** Queue icons ahead of time. */
  preload(keys: string[], size = 128): void {
    for (const k of keys) iconCache.get(k, size);
  },
};
