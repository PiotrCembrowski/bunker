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
 * - Redraw on demand: the canvas keeps its pixels between frames. A slot is
 *   redrawn when its `update` returns true (it animated), and every visible
 *   slot is redrawn when any of them moves, resizes or appears, so still rooms
 *   cost nothing per frame.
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
  /** Advance animation; return true when the slot needs redrawing this frame. */
  update?(f: SlotFrame): boolean | void;
  /** Extra cleanup; the scene graph is disposed automatically. */
  dispose?(): void;
}

export type SlotFactory = (renderer: THREE.WebGLRenderer) => SlotScene;

interface Slot {
  id: number;
  el: HTMLElement;
  s: SlotScene;
  w: number;
  h: number;
  /** Needs a draw even if nothing moved (new or resized). */
  dirty: boolean;
}

let nextId = 0;
let lastLayout = '';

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
  renderer = createRenderer({ canvas, alpha: true, preserveDrawingBuffer: true });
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

function clipRect(el: HTMLElement, r: DOMRect): Rect {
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

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

interface Layer {
  el: Element;
  /** Backdrop opacity when slots beneath stay visible (dimmed); null hides them. */
  dim: number | null;
  /** Rects of its opaque panels, cleared so slots beneath don't draw over them. */
  opaque: Rect[];
}

interface Visible {
  slot: Slot;
  rect: DOMRect;
  clip: Rect;
  /** 0 = page, n = inside the n-th open layer. */
  depth: number;
}

const dimScene = new THREE.Scene();
const dimCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const dimMat = new THREE.MeshBasicMaterial({ color: '#0E1413', transparent: true, opacity: 0.72, depthTest: false, depthWrite: false, toneMapped: false });
dimScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dimMat));

const scissor = (r: THREE.WebGLRenderer, c: Rect) => r.setScissor(c.x0, ch - c.y1, c.x1 - c.x0, c.y1 - c.y0);

function readLayers(): Layer[] {
  return [...document.querySelectorAll<HTMLElement>('[data-slot-layer]')].map((el) => {
    const d = el.dataset.slotDim;
    return {
      el,
      dim: d === undefined ? null : Number(d) || 0,
      opaque: [...el.querySelectorAll('[data-slot-opaque]')].map((o) => {
        const b = o.getBoundingClientRect();
        return { x0: b.left, y0: b.top, x1: b.right, y1: b.bottom };
      }),
    };
  });
}

function draw(r: THREE.WebGLRenderer, v: Visible) {
  const { slot, rect, clip } = v;
  // Viewport is the whole element (so projection is right); scissor is the visible part.
  r.setViewport(rect.left, ch - rect.bottom, rect.width, rect.height);
  scissor(r, clip);
  r.clear();
  r.render(slot.s.scene, slot.s.camera);
  slot.dirty = false;
}

function frame(now: number) {
  raf = slots.size ? requestAnimationFrame(frame) : 0;
  const r = renderer;
  if (!r) return;
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  time += dt;
  fitCanvas(r);

  const layers = readLayers();
  const top = layers.length;
  // Slots under a hiding layer are skipped entirely.
  let floor = 0;
  layers.forEach((l, i) => {
    if (l.dim === null) floor = i + 1;
  });

  const visible: Visible[] = [];
  for (const slot of slots) {
    if (!slot.el.isConnected) continue;
    let depth = 0;
    for (let i = top - 1; i >= 0; i--)
      if (layers[i]!.el.contains(slot.el)) {
        depth = i + 1;
        break;
      }
    if (depth < floor) continue;
    const rect = slot.el.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) continue;
    const clip = clipRect(slot.el, rect);
    if (clip.x1 - clip.x0 < 1 || clip.y1 - clip.y0 < 1) continue;
    visible.push({ slot, rect, clip, depth });
  }

  if (!visible.length) {
    if (drewLastFrame) {
      r.setScissorTest(false);
      r.clear();
      drewLastFrame = false;
      lastLayout = '';
    }
    return;
  }

  // Advance animations; resized slots and animating ones want a draw.
  let anyCovered = false;
  for (const v of visible) {
    const { slot, rect } = v;
    if (rect.width !== slot.w || rect.height !== slot.h) {
      slot.w = rect.width;
      slot.h = rect.height;
      slot.dirty = true;
      const cam = slot.s.camera;
      if (cam instanceof THREE.PerspectiveCamera) {
        cam.aspect = rect.width / rect.height;
        cam.updateProjectionMatrix();
      }
    }
    // Covered slots are frozen: redrawing one alone would undo its dimming.
    if (v.depth < top) {
      anyCovered = true;
      // New or resized: one update so it can set up its camera.
      if (slot.dirty) slot.s.update?.({ dt: 0, time, width: rect.width, height: rect.height });
      continue;
    }
    if (slot.s.update?.({ dt, time, width: rect.width, height: rect.height }) === true) slot.dirty = true;
  }

  const fmt = (c: Rect) => `${c.x0},${c.y0},${c.x1},${c.y1}`;
  const layout =
    `${cw}x${ch}|${layers.map((l) => `${l.dim}:${l.opaque.map(fmt).join(';')}`).join('/')}|` +
    visible.map((v) => `${v.slot.id}@${v.depth}:${v.rect.left},${v.rect.top},${v.rect.width},${v.rect.height}/${fmt(v.clip)}`).join('|');
  const full = layout !== lastLayout || (anyCovered && visible.some((v) => v.depth < top && v.slot.dirty));
  lastLayout = layout;

  r.setScissorTest(true);
  if (full) {
    r.setScissorTest(false);
    r.clear();
    r.setScissorTest(true);
    visible.sort((a, b) => a.depth - b.depth);
    // Entering layer i: dim what is drawn beneath it, then clear under its panels.
    const enter = (i: number) => {
      const layer = layers[i]!;
      if (layer.dim) {
        dimMat.opacity = layer.dim;
        r.setViewport(0, 0, cw, ch);
        for (const u of visible) {
          if (u.depth > i) break;
          scissor(r, u.clip);
          r.render(dimScene, dimCam);
        }
      }
      for (const o of layer.opaque) {
        scissor(r, { x0: Math.max(0, o.x0), y0: Math.max(0, o.y0), x1: Math.min(cw, o.x1), y1: Math.min(ch, o.y1) });
        r.clear();
      }
    };
    let d = floor;
    for (const v of visible) {
      while (d < v.depth) enter(d++);
      draw(r, v);
    }
    while (d < top) enter(d++);
  } else {
    for (const v of visible) if (v.depth === top && v.slot.dirty) draw(r, v);
  }
  r.setScissorTest(false);
  r.setViewport(0, 0, cw, ch);
  drewLastFrame = true;
}

export const slotRenderer = {
  /** Register a slot anchored to `el`. Returns its removal function. */
  add(el: HTMLElement, factory: SlotFactory): () => void {
    const r = ensureRenderer();
    const slot: Slot = { id: ++nextId, el, s: factory(r), w: 0, h: 0, dirty: true };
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
      lastLayout = '';
    };
  },
  get count() {
    return slots.size;
  },
};

if (import.meta.env.DEV) (window as unknown as { __slots?: typeof slotRenderer }).__slots = slotRenderer;
