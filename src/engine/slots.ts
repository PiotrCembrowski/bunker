import * as THREE from 'three';
import { RENDER, createRenderer } from './render';
import { disposeObject } from './dispose';

/**
 * Live 3D "slots": small scenes drawn into DOM-anchored rectangles of one
 * shared, full-screen overlay canvas (scissor test), so any number of slots
 * cost one WebGL context.
 *
 * - The canvas is fixed above the page with pointer-events off, so slots are
 *   purely visual; the DOM element underneath keeps all interaction.
 * - A slot is clipped to its closest `[data-slot-clip]` ancestor (scrolling lists).
 * - Elements marked `[data-slot-layer]` (dialogs, full-screen sheets) hide every
 *   slot beneath them: only slots inside the topmost layer draw.
 * - The loop only runs while at least one slot is registered.
 */

export interface SlotFrame {
  dt: number;
  time: number;
  /** Slot size in CSS px. */
  width: number;
  height: number;
}

export interface SlotScene {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera;
  update?(f: SlotFrame): void;
  /** Extra cleanup; the scene graph is disposed automatically. */
  dispose?(): void;
}

export type SlotFactory = (renderer: THREE.WebGLRenderer) => SlotScene;

interface Slot {
  el: HTMLElement;
  s: SlotScene;
  w: number;
  h: number;
}

const slots = new Set<Slot>();
let renderer: THREE.WebGLRenderer | null = null;
let canvas: HTMLCanvasElement | null = null;
let raf = 0;
let last = 0;
let time = 0;
let drewLastFrame = false;
let cw = 0;
let ch = 0;

function ensureRenderer(): THREE.WebGLRenderer {
  if (renderer) return renderer;
  canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.dataset.slotCanvas = '';
  Object.assign(canvas.style, {
    position: 'fixed',
    inset: '0',
    width: '100vw',
    height: '100vh',
    pointerEvents: 'none',
    zIndex: '60',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(canvas);
  renderer = createRenderer({ canvas, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, RENDER.maxPixelRatio));
  renderer.autoClear = false;
  return renderer;
}

function fitCanvas(r: THREE.WebGLRenderer) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w !== cw || h !== ch) {
    cw = w;
    ch = h;
    r.setSize(w, h, false);
  }
}

/** The topmost open slot layer, if any (last in document order wins). */
function topLayer(): Element | null {
  const all = document.querySelectorAll('[data-slot-layer]');
  return all.length ? all[all.length - 1]! : null;
}

function clipRect(el: HTMLElement, r: DOMRect): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = Math.max(0, r.left);
  let y0 = Math.max(0, r.top);
  let x1 = Math.min(cw, r.right);
  let y1 = Math.min(ch, r.bottom);
  const clip = el.parentElement?.closest('[data-slot-clip]');
  if (clip) {
    const c = clip.getBoundingClientRect();
    x0 = Math.max(x0, c.left);
    y0 = Math.max(y0, c.top);
    x1 = Math.min(x1, c.right);
    y1 = Math.min(y1, c.bottom);
  }
  return { x0, y0, x1, y1 };
}

function frame(now: number) {
  raf = slots.size ? requestAnimationFrame(frame) : 0;
  const r = renderer;
  if (!r) return;
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  time += dt;
  fitCanvas(r);

  const layer = topLayer();
  const visible: { slot: Slot; rect: DOMRect; clip: ReturnType<typeof clipRect> }[] = [];
  for (const slot of slots) {
    if (!slot.el.isConnected) continue;
    if (layer && !layer.contains(slot.el)) continue;
    const rect = slot.el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;
    const clip = clipRect(slot.el, rect);
    if (clip.x1 - clip.x0 < 1 || clip.y1 - clip.y0 < 1) continue;
    visible.push({ slot, rect, clip });
  }

  if (!visible.length) {
    if (drewLastFrame) {
      r.setScissorTest(false);
      r.clear();
      drewLastFrame = false;
    }
    return;
  }

  r.setScissorTest(false);
  r.clear();
  r.setScissorTest(true);
  for (const { slot, rect, clip } of visible) {
    const w = rect.width;
    const h = rect.height;
    if (w !== slot.w || h !== slot.h) {
      slot.w = w;
      slot.h = h;
      const cam = slot.s.camera;
      if (cam instanceof THREE.PerspectiveCamera) {
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
    }
    slot.s.update?.({ dt, time, width: w, height: h });
    // Viewport is the whole element (so projection is right); scissor is the visible part.
    r.setViewport(rect.left, ch - rect.bottom, w, h);
    r.setScissor(clip.x0, ch - clip.y1, clip.x1 - clip.x0, clip.y1 - clip.y0);
    r.clear(false, true, false);
    r.render(slot.s.scene, slot.s.camera);
  }
  r.setScissorTest(false);
  r.setViewport(0, 0, cw, ch);
  drewLastFrame = true;
}

export const slotRenderer = {
  /** Register a slot anchored to `el`. Returns its removal function. */
  add(el: HTMLElement, factory: SlotFactory): () => void {
    const r = ensureRenderer();
    const slot: Slot = { el, s: factory(r), w: 0, h: 0 };
    slots.add(slot);
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
    return () => {
      if (!slots.delete(slot)) return;
      slot.s.dispose?.();
      for (const c of [...slot.s.scene.children]) disposeObject(c);
      if (!slots.size && renderer) {
        // Leave a clean canvas; the next add restarts the loop.
        renderer.setScissorTest(false);
        renderer.clear();
        drewLastFrame = false;
      }
    };
  },
  get count() {
    return slots.size;
  },
};

if (import.meta.env.DEV) (window as unknown as { __slots?: typeof slotRenderer }).__slots = slotRenderer;
