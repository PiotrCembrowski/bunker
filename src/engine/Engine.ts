import * as THREE from 'three';
import { RENDER, createRenderer } from './render';

export interface FrameInfo {
  /** Seconds since the last frame (clamped to 0.1). */
  dt: number;
  /** Seconds the loop has been running (paused time excluded). */
  time: number;
  /** Canvas size in CSS pixels. */
  width: number;
  height: number;
}

export type FrameCallback = (f: FrameInfo) => void;
export type ResizeCallback = (width: number, height: number, pixelRatio: number) => void;

export interface EngineOpts {
  canvas: HTMLCanvasElement;
  /** Element whose size the canvas follows (defaults to the canvas parent). */
  sizeTarget?: HTMLElement;
  preserveDrawingBuffer?: boolean;
}

/**
 * Owns a renderer and the requestAnimationFrame loop.
 * - Pauses entirely while the tab is hidden.
 * - Follows its container's size.
 * - Adaptive resolution: steps the pixel ratio down (2 → 1.5 → 1.25 → 1) when
 *   frames are slow, and back up when there is headroom.
 */
export class Engine {
  readonly renderer: THREE.WebGLRenderer;
  readonly canvas: HTMLCanvasElement;
  private readonly frameCbs = new Set<FrameCallback>();
  private readonly resizeCbs = new Set<ResizeCallback>();
  private raf = 0;
  private running = false;
  /** Kept stopped by the app (e.g. covered by a full-screen sheet), even when the tab is visible. */
  private suspended = false;
  private last = 0;
  private time = 0;
  private width = 1;
  private height = 1;
  private readonly ro: ResizeObserver;
  private readonly sizeTarget: HTMLElement;
  // Adaptive resolution
  private readonly maxDpr: number;
  private dpr: number;
  private frameAvg = 16;
  private sinceChange = 0;
  adaptive = true;

  constructor(o: EngineOpts) {
    this.canvas = o.canvas;
    this.renderer = createRenderer({ canvas: o.canvas, preserveDrawingBuffer: o.preserveDrawingBuffer });
    this.maxDpr = Math.min(window.devicePixelRatio || 1, RENDER.maxPixelRatio);
    this.dpr = this.maxDpr;
    this.sizeTarget = o.sizeTarget ?? o.canvas.parentElement ?? document.body;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.sizeTarget);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.resize();
  }

  get size() {
    return { width: this.width, height: this.height };
  }

  get pixelRatio() {
    return this.dpr;
  }

  onFrame(cb: FrameCallback): () => void {
    this.frameCbs.add(cb);
    return () => this.frameCbs.delete(cb);
  }

  onResize(cb: ResizeCallback): () => void {
    this.resizeCbs.add(cb);
    cb(this.width, this.height, this.dpr);
    return () => this.resizeCbs.delete(cb);
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Stop the loop until resumed; the canvas keeps its last frame. */
  setSuspended(suspended: boolean): void {
    this.suspended = suspended;
    if (suspended) this.stop();
    else if (!document.hidden) this.start();
  }

  dispose(): void {
    this.stop();
    this.ro.disconnect();
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.frameCbs.clear();
    this.resizeCbs.clear();
    this.renderer.dispose();
  }

  private readonly onVisibility = () => {
    if (document.hidden) this.stop();
    else if (!this.suspended) this.start();
  };

  private resize() {
    const r = this.sizeTarget.getBoundingClientRect();
    this.width = Math.max(1, Math.round(r.width));
    this.height = Math.max(1, Math.round(r.height));
    this.applySize();
  }

  private applySize() {
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    for (const cb of this.resizeCbs) cb(this.width, this.height, this.dpr);
  }

  private readonly tick = (now: number) => {
    if (!this.running) return;
    this.raf = requestAnimationFrame(this.tick);
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(0.1, Math.max(0, raw));
    this.time += dt;
    const info: FrameInfo = { dt, time: this.time, width: this.width, height: this.height };
    for (const cb of this.frameCbs) cb(info);
    this.adapt(raw * 1000);
  };

  private adapt(frameMs: number) {
    if (!this.adaptive || frameMs > 250) return; // ignore stalls (tab switches, breakpoints)
    this.frameAvg += (frameMs - this.frameAvg) * 0.05;
    this.sinceChange += frameMs;
    if (this.sinceChange < 2000) return;
    const steps = [2, 1.5, 1.25, 1].filter((s) => s <= this.maxDpr);
    if (!steps.length) return;
    const i = steps.findIndex((s) => s <= this.dpr);
    if (this.frameAvg > 20 && i < steps.length - 1) this.setDpr(steps[i + 1]!);
    else if (this.frameAvg < 12 && i > 0 && this.sinceChange > 6000) this.setDpr(steps[i - 1]!);
  }

  private setDpr(dpr: number) {
    if (dpr === this.dpr) return;
    this.dpr = dpr;
    this.sinceChange = 0;
    this.applySize();
  }
}

export interface Viewport {
  /** Rect in CSS px relative to the canvas' top-left. */
  x: number;
  y: number;
  width: number;
  height: number;
  scene: THREE.Scene;
  camera: THREE.Camera;
}

/**
 * Render several scenes into rectangles of one canvas (scissor test), for
 * DOM-anchored 3D "slots": room cards, turntables, icon sheets.
 */
export function renderViewports(renderer: THREE.WebGLRenderer, canvasHeight: number, list: Viewport[]): void {
  const prevAutoClear = renderer.autoClear;
  renderer.setScissorTest(true);
  renderer.autoClear = true;
  for (const v of list) {
    const y = canvasHeight - v.y - v.height; // GL origin is bottom-left
    renderer.setViewport(v.x, y, v.width, v.height);
    renderer.setScissor(v.x, y, v.width, v.height);
    renderer.render(v.scene, v.camera);
  }
  renderer.setScissorTest(false);
  renderer.autoClear = prevAutoClear;
  const size = renderer.getSize(new THREE.Vector2());
  renderer.setViewport(0, 0, size.x, size.y);
}
