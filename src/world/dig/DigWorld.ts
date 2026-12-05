import * as THREE from 'three';
import { Engine } from '../../engine/Engine';
import { RENDER, createScene } from '../../engine/render';
import { mergeStatic } from '../../engine/mergeStatic';
import { LightRig } from '../../engine/lighting';
import { CameraRig } from '../../engine/CameraRig';
import { CAMERA } from '../../engine/cameras';
import { attachGestures } from '../../engine/input';
import { disposeObject } from '../../engine/dispose';
import { GRID, FINDS } from '../../game/config';
import { inBounds, layerAt, tileIndex, tileView } from '../../game/grid';
import { minutesLeft } from '../../game/state';
import { nightBlend } from '../../game/time';
import type { Effect, GameState } from '../../game/types';
import { FIND_CONTENT } from '../../content/finds';
import { useGame, dispatch } from '../../store/gameStore';
import { effectBus } from '../../store/effects';
import { onMotionChange, prefersReducedMotion } from '../../store/prefs';
import { DESKTOP_YARD, yardLayout, type YardHandles, type YardLayoutOpts } from '../kit/yardLayout';
import { homeowner, type HomeownerParts } from '../kit/characters';
import { pumpJack, type PumpJackParts } from '../kit/yard';
import { layerById } from '../kit/soil';
import { SoilView, MAX_WINDOW_ROWS } from './SoilView';
import { Particles } from './Particles';
import { FindPop } from './FindPop';
import { outlineTexture } from './textures';
import { SIDE_COLS, SOIL_TOP, VIEW_BOTTOM, VIEW_TOP, cellAt, colX, depthY, rowY } from './space';

export type DigLayout = 'mobile' | 'desktop';

export interface DigInsets {
  left: number;
  right: number;
}

/** What the DOM overlay needs each time the view moves. */
export interface DigViewInfo {
  width: number;
  height: number;
  /** Screen y (px from the viewport top) of depth `m` metres. */
  depthToScreen(m: number): number;
  /** Screen x of the grid's left / right edge. */
  gridLeft: number;
  gridRight: number;
  pxPerTile: number;
}

const MOBILE_YARD: YardLayoutOpts = {
  houseX: -3.25,
  houseS: 0.72,
  fenceX: -1.4,
  fenceN: 10,
  shedX: 3.3,
  treeX: 1.6,
  wbX: 2.3,
  bushX: -2.4,
};

const COS = Math.cos(THREE.MathUtils.degToRad(CAMERA.dig.pitch));
const HOVERABLE = new Set(['canDig', 'cracked', 'breaking', 'flooded']);

interface Swing {
  parts: HomeownerParts;
  t: number;
}

/**
 * The dig site: yard + instanced soil slice in one orthographic view, with
 * tap-to-dig, drag/wheel pan, pinch zoom, a keyboard cursor and effects.
 * Reads the game store; never changes game state except by dispatching `dig`.
 */
/** Shadow map refreshes per second while the camera is still. */
const SHADOW_HZ = 20;

export class DigWorld {
  readonly engine: Engine;
  readonly scene: THREE.Scene;
  readonly cam: CameraRig;
  private readonly lights: LightRig;
  private readonly soil = new SoilView();
  private readonly particles = new Particles();
  private readonly pops = new FindPop();
  private readonly marker: THREE.Group;
  private readonly markerParts: HomeownerParts;
  private yard: THREE.Group | null = null;
  private yardHandles: YardHandles | null = null;
  private layout: DigLayout;
  private insets: DigInsets = { left: 0, right: 0 };
  private game: GameState;
  private time = 0;
  private reducedMotion: boolean;
  private readonly hover: THREE.Mesh;
  private readonly cursorMesh: THREE.Mesh;
  private hoverCell: { x: number; y: number } | null = null;
  private cursorCell: { x: number; y: number } | null = null;
  private readonly swings: Swing[] = [];
  private readonly viewCbs = new Set<(v: DigViewInfo) => void>();
  private readonly cleanups: (() => void)[] = [];
  private lastInfo: DigViewInfo | null = null;
  private readonly focus3 = new THREE.Vector3();
  /** Current day→night blend (eases toward the clock's). */
  private night = 0;
  /** Seconds since the shadow map was last drawn. */
  private shadowAge = 0;
  private readonly derricks = new THREE.Group();
  private derrickKey = '';
  /** Called when an oil pocket is tapped (offer a derrick). */
  onOilTap: ((x: number, y: number) => void) | null = null;

  constructor(host: HTMLElement, o: { layout: DigLayout }) {
    this.layout = o.layout;
    const canvas = document.createElement('canvas');
    canvas.className = 'dig-canvas';
    canvas.style.cssText = 'position:absolute;inset:0;display:block;touch-action:none;outline:none;';
    canvas.setAttribute('aria-hidden', 'true');
    host.prepend(canvas);
    this.engine = new Engine({ canvas, sizeTarget: host });
    this.scene = createScene(this.engine.renderer);
    this.scene.name = 'dig';
    // The shadow map is redrawn on our schedule (see SHADOW_HZ), not every frame.
    this.engine.renderer.shadowMap.autoUpdate = false;

    this.reducedMotion = prefersReducedMotion();
    this.cleanups.push(onMotionChange(() => (this.reducedMotion = prefersReducedMotion())));

    // The siren hangs over the yard, by the hole.
    this.lights = new LightRig({ shadowSize: 10, sirenPos: [colX(GRID.shaftCol) - 1.5, SOIL_TOP + 2.2, 1.5] });
    this.scene.add(this.lights.group);
    this.derricks.name = 'derricks';
    this.scene.add(this.derricks);
    this.scene.add(this.soil.group, this.particles.mesh, this.pops.group);

    this.marker = homeowner();
    this.marker.name = 'digger-marker';
    this.marker.scale.setScalar(0.34);
    this.marker.rotation.y = 0.35;
    this.marker.visible = false;
    this.markerParts = this.marker.userData.parts as HomeownerParts;
    this.scene.add(this.marker);

    const outline = (color: string) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(1.04, 1.04),
        new THREE.MeshBasicMaterial({ map: outlineTexture(), color, transparent: true, depthWrite: false, toneMapped: false }),
      );
      m.renderOrder = 5;
      m.visible = false;
      this.scene.add(m);
      return m;
    };
    this.hover = outline('#FFF8E6');
    this.cursorMesh = outline('#FFD866');

    this.cam = new CameraRig({
      top: VIEW_TOP,
      bottom: VIEW_BOTTOM,
      left: colX(0) - 0.6,
      right: colX(GRID.cols - 1) + 0.6,
    });

    this.game = useGame.getState().state;
    this.buildYard();
    this.cleanups.push(
      useGame.subscribe((s) => {
        if (s.state.tiles !== this.game.tiles) this.soil.markDirty();
        this.game = s.state;
        this.updateYardProps();
        this.syncDerricks();
      }),
      effectBus.on((e) => this.onEffect(e)),
      attachGestures(canvas, {
        onTap: (x, y) => this.tap(x, y),
        onDrag: (dx, dy) => this.cam.panPx(dx, dy),
        onZoom: (f, x, y) => this.cam.zoomBy(f, x, y),
        onWheelPan: (dx, dy) => this.cam.panPx(-dx, -dy),
        onHover: (p) => this.setHover(p),
      }),
      this.engine.onResize((w, h) => this.resize(w, h)),
      this.engine.onFrame(({ dt }) => this.frame(dt)),
    );
    // Start with the yard at the top of the view.
    this.cam.jumpTo(VIEW_TOP, 0);
    this.updateYardProps();
    this.syncDerricks();
    this.engine.start();
  }

  // ---------------------------------------------------------------- layout

  setLayout(layout: DigLayout): void {
    if (layout === this.layout) return;
    this.layout = layout;
    this.buildYard();
    this.resize(this.engine.size.width, this.engine.size.height);
  }

  /** Screen px covered by the DOM ruler (left) and layer strip (right). */
  setInsets(insets: DigInsets): void {
    this.insets = insets;
    this.resize(this.engine.size.width, this.engine.size.height);
  }

  private buildYard() {
    if (this.yard) disposeObject(this.yard);
    const total = GRID.cols + SIDE_COLS * 2;
    this.yard = yardLayout(total, colX(GRID.shaftCol), this.layout === 'desktop' ? DESKTOP_YARD : MOBILE_YARD);
    this.yard.traverse((o) => {
      if (o instanceof THREE.Mesh) o.receiveShadow = true;
    });
    this.yardHandles = this.yard.userData.handles as YardHandles;
    this.scene.add(this.yard);
    this.updateYardProps();
  }

  private updateYardProps() {
    const h = this.yardHandles;
    if (!h) return;
    // The dirt pile grows as you dig.
    h.dirt.scale.setScalar(0.85 + Math.min(0.7, Math.sqrt(this.game.stats.tilesDug) * 0.06));
    const d = this.game.digger;
    this.marker.visible = !!d;
    // One homeowner at a time: up in the yard, or down the shaft digging.
    h.homeowner.visible = !d;
    if (d) this.marker.position.set(colX(d.x) + 0.04, rowY(d.y) - 0.31, -0.28);
  }

  private resize(w: number, h: number) {
    const base = this.layout === 'desktop' ? CAMERA.tilePx.desktop : CAMERA.tilePx.mobile;
    const fit = (w - this.insets.left - this.insets.right) / GRID.cols;
    const tilePx = Math.max(24, Math.min(base, fit));
    // Never show more rows than the instance window holds.
    this.cam.minZoom = Math.max(0.8, h / (tilePx * COS * (MAX_WINDOW_ROWS - 3)));
    this.cam.zoom = this.cam.targetZoom = Math.max(this.cam.zoom, this.cam.minZoom);
    this.cam.setViewport({ width: w, height: h, tilePx, insetLeft: this.insets.left, insetRight: this.insets.right });
  }

  // ----------------------------------------------------------------- input

  private tap(sx: number, sy: number) {
    const p = this.cam.screenToPlane(sx, sy);
    const c = cellAt(new THREE.Vector3(p.x, p.y, 0));
    if (!inBounds(c.x, c.y)) return;
    this.cursorCell = null;
    this.digAt(c.x, c.y);
  }

  /** Dig a cell (from a tap, the keyboard or the accessible tile list). */
  digAt(x: number, y: number): void {
    if (this.game.tiles[tileIndex(x, y)]?.state === 'oil' && this.onOilTap) {
      this.onOilTap(x, y);
      return;
    }
    dispatch({ type: 'dig', x, y });
  }

  /** One nodding pump jack per derrick, standing in its oil pocket. */
  private syncDerricks() {
    const key = this.game.derricks.map((d) => `${d.x},${d.y}`).join(';');
    if (key === this.derrickKey) return;
    this.derrickKey = key;
    for (const c of [...this.derricks.children]) disposeObject(c);
    for (const d of this.game.derricks) {
      const j = pumpJack();
      j.scale.setScalar(0.62);
      j.position.set(colX(d.x), rowY(d.y) - 0.47, -0.25);
      j.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = true;
      });
      // Only the beam and crank move: the frame and base become a few meshes.
      const parts = j.userData.parts as PumpJackParts;
      mergeStatic(j, [parts.beam, parts.crank]);
      this.derricks.add(j);
    }
  }

  private setHover(p: { x: number; y: number } | null) {
    if (!p) {
      this.hoverCell = null;
      return;
    }
    const pl = this.cam.screenToPlane(p.x, p.y);
    const c = cellAt(new THREE.Vector3(pl.x, pl.y, 0));
    this.hoverCell = inBounds(c.x, c.y) ? c : null;
  }

  /** Keyboard selection cursor (null hides it). The camera keeps it in view. */
  setCursor(c: { x: number; y: number } | null): void {
    this.cursorCell = c;
    if (c) this.cam.keepInView(rowY(c.y), 0.2);
  }

  get cursor() {
    return this.cursorCell;
  }

  /** Ease the camera to a depth (e.g. the deepest tile). */
  focusRow(y: number): void {
    this.cam.lookAtY(rowY(y), 0.45);
  }

  // --------------------------------------------------------------- effects

  private onEffect(e: Effect) {
    const t = this.time;
    switch (e.type) {
      case 'tileHit': {
        this.soil.bump(e.x, e.y, t, e.primary ? 1 : 0.6);
        const L = layerById(e.layer);
        this.particles.burst(colX(e.x), rowY(e.y), 0.1, L.base, this.reducedMotion ? 3 : 7, 0.7);
        if (e.primary) this.swing();
        break;
      }
      case 'tileBroken': {
        const L = layerById(e.layer);
        this.particles.burst(colX(e.x), rowY(e.y), 0.1, L.base, this.reducedMotion ? 6 : 22, 1);
        this.particles.burst(colX(e.x), rowY(e.y), 0.1, L.speck, this.reducedMotion ? 2 : 6, 1.2);
        if (e.result === 'flooded') this.particles.burst(colX(e.x), rowY(e.y), 0.1, '#7FD1C4', 10, 0.8);
        if (e.primary) {
          this.swing();
          if (!this.reducedMotion) this.cam.shake(0.07);
          this.cam.keepInView(rowY(e.y), 0.28);
        }
        this.soil.markDirty();
        break;
      }
      case 'find':
        if (!FINDS[e.find].oil) this.pops.spawn(FIND_CONTENT[e.find].model, colX(e.x), rowY(e.y));
        break;
      case 'blocked':
        if (inBounds(e.x, e.y)) this.soil.bump(e.x, e.y, t, 0.35);
        break;
      case 'drained':
        this.particles.burst(colX(e.x), rowY(e.y), 0.1, '#7FD1C4', 16, 1);
        this.soil.markDirty();
        break;
      case 'caveIn':
        for (const c of e.tiles) {
          const L = layerById(layerAt(c.y).id);
          this.particles.burst(colX(c.x), rowY(c.y), 0.1, L.base, this.reducedMotion ? 6 : 24, 1.1);
        }
        if (!this.reducedMotion) this.cam.shake(0.16);
        if (e.tiles[0]) this.cam.lookAtY(rowY(e.tiles[0].y), 0.5);
        break;
      case 'flooded':
        for (const c of e.tiles) this.particles.burst(colX(c.x), rowY(c.y), 0.1, '#7FD1C4', this.reducedMotion ? 4 : 16, 0.9);
        if (e.tiles[0]) this.cam.lookAtY(rowY(e.tiles[0].y), 0.5);
        break;
      case 'derrickBuilt':
        this.particles.burst(colX(e.x), rowY(e.y), 0.1, '#E8B530', 18, 1);
        break;
      default:
        break;
    }
  }

  private swing() {
    const who = this.marker.visible ? this.markerParts : (this.yardHandles?.homeowner.userData.parts as HomeownerParts | undefined);
    if (!who) return;
    const existing = this.swings.find((s) => s.parts === who);
    if (existing) existing.t = 0;
    else this.swings.push({ parts: who, t: 0 });
  }

  // ----------------------------------------------------------------- frame

  onView(cb: (v: DigViewInfo) => void): () => void {
    this.viewCbs.add(cb);
    if (this.lastInfo) cb(this.lastInfo);
    return () => this.viewCbs.delete(cb);
  }

  private frame(dt: number) {
    this.time += dt;
    const t = this.time;
    const moved = this.cam.update(dt);
    if (moved) {
      this.focus3.set(this.cam.focus.x, this.cam.focus.y, -2);
      this.lights.setFocus(this.focus3);
      this.publishView();
    }

    const vis = this.cam.visibleY();
    const r0 = Math.floor(SOIL_TOP - vis.top) - 1;
    const r1 = Math.ceil(SOIL_TOP - vis.bottom) + 1;
    this.soil.update(this.game, r0, r1, t, this.reducedMotion);
    this.particles.update(dt);
    const hud = this.cam.screenToPlane(this.cam.viewport.width - 30, 12);
    this.pops.target.set(hud.x, hud.y, 1.5);
    this.pops.update(dt, this.reducedMotion);
    this.animateCharacters(dt, t);
    this.placeOutline(this.hover, this.hoverCell, true);
    this.placeOutline(this.cursorMesh, this.cursorCell, false);
    // Dusk creeps in over the last minutes; midnight is night with sirens.
    const target = this.game.phase === 'ended' ? 1 : nightBlend(minutesLeft(this.game));
    if (Math.abs(target - this.night) > 0.001) {
      this.night += (target - this.night) * Math.min(1, dt * (this.game.phase === 'ended' ? 2.5 : 0.8));
      this.lights.blend(this.night);
      // The presets alone read too bright on the busy dig view: dim the
      // environment and the main lights a little more as night falls.
      this.scene.environmentIntensity = RENDER.worldEnv * (1 - 0.75 * this.night);
      const k = 1 - 0.5 * this.night;
      this.lights.hemi.intensity *= k;
      this.lights.key.intensity *= k;
    }
    for (const j of this.derricks.children) {
      const p = j.userData.parts as PumpJackParts;
      const a = this.reducedMotion ? 0 : t * 2.2;
      p.beam.rotation.z = Math.sin(a) * 0.22;
      p.crank.rotation.z = -a;
    }
    this.lights.update(t, this.reducedMotion);
    // Shadows follow the camera every frame while it moves; otherwise a
    // slower refresh is plenty for bobbing characters and pump jacks, and
    // halves the draw calls of a still frame.
    this.shadowAge += dt;
    if (moved || this.shadowAge >= 1 / SHADOW_HZ) {
      this.engine.renderer.shadowMap.needsUpdate = true;
      this.shadowAge = 0;
    }
    this.engine.renderer.render(this.scene, this.cam.camera);
  }

  private placeOutline(m: THREE.Mesh, c: { x: number; y: number } | null, onlyDiggable: boolean) {
    if (!c || (onlyDiggable && !HOVERABLE.has(tileView(this.game, c.x, c.y)))) {
      m.visible = false;
      return;
    }
    m.visible = true;
    m.position.set(colX(c.x), rowY(c.y), 0.045);
    const pulse = this.reducedMotion ? 1 : 1 + Math.sin(this.time * 6) * 0.015;
    m.scale.setScalar(pulse);
  }

  private animateCharacters(dt: number, t: number) {
    const owner = this.yardHandles?.homeowner.userData.parts as HomeownerParts | undefined;
    const bob = this.reducedMotion ? 0 : Math.sin(t * 2.4) * 0.012;
    if (owner) owner.upper.position.y = bob;
    this.markerParts.upper.position.y = bob;
    for (let i = this.swings.length - 1; i >= 0; i--) {
      const s = this.swings[i]!;
      s.t += dt;
      const k = Math.min(1, s.t / 0.32);
      const a = Math.sin(k * Math.PI);
      if (s.parts.shovel) s.parts.shovel.rotation.x = -a * 0.95;
      s.parts.upper.rotation.x = a * 0.14;
      if (k >= 1) this.swings.splice(i, 1);
    }
  }

  private publishView() {
    const cam = this.cam;
    const vp = cam.viewport;
    const left = cam.planeToScreen(colX(0) - 0.5, 0).x;
    const right = cam.planeToScreen(colX(GRID.cols - 1) + 0.5, 0).x;
    const info: DigViewInfo = {
      width: vp.width,
      height: vp.height,
      depthToScreen: (m) => cam.planeToScreen(0, depthY(m)).y,
      gridLeft: left,
      gridRight: right,
      pxPerTile: cam.pxPerUnit,
    };
    this.lastInfo = info;
    for (const cb of this.viewCbs) cb(info);
  }

  /** Layer of the row at the centre of the view (for the depth gauge). */
  centreLayer() {
    return layerAt(Math.max(0, Math.floor(SOIL_TOP - this.cam.focus.y)));
  }

  /** Pause rendering while something covers the dig site. */
  setActive(active: boolean): void {
    this.engine.setSuspended(!active);
  }

  dispose(): void {
    for (const c of this.cleanups) c();
    this.soil.dispose();
    this.particles.dispose();
    this.pops.dispose();
    if (this.yard) disposeObject(this.yard);
    disposeObject(this.marker);
    for (const m of [this.hover, this.cursorMesh]) {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.engine.dispose();
    this.engine.renderer.forceContextLoss();
    this.engine.canvas.remove();
  }
}
