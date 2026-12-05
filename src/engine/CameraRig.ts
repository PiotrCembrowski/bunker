import * as THREE from 'three';
import { CAMERA, viewDir } from './cameras';

export interface RigBounds {
  /** World y range (on the z = 0 plane) the view may cover. */
  top: number;
  bottom: number;
  /** World x range that must stay inside the un-inset area (the grid). */
  left: number;
  right: number;
}

export interface RigViewport {
  width: number;
  height: number;
  /** Pixels per world unit at zoom 1. */
  tilePx: number;
  /** Screen px reserved on the left / right (ruler, layer strip). */
  insetLeft: number;
  insetRight: number;
}

const COS = Math.cos(THREE.MathUtils.degToRad(CAMERA.dig.pitch));

/**
 * The dig camera with feel: eased follow, drag pan, clamped zoom and shake.
 * The rig works in "plane" coordinates: points on the soil's front face
 * (z = 0). A world unit of height there spans cos(pitch) units on screen.
 */
export class CameraRig {
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  private readonly dir = viewDir(CAMERA.dig.yaw, CAMERA.dig.pitch);
  /** Current and target centre of the view on the z = 0 plane. */
  readonly focus = new THREE.Vector2();
  readonly target = new THREE.Vector2();
  zoom = 1;
  targetZoom = 1;
  minZoom = 0.8;
  maxZoom = 1.4;
  private shakeT = 0;
  private shakeAmp = 0;
  private vp: RigViewport = { width: 1, height: 1, tilePx: 44, insetLeft: 0, insetRight: 0 };
  private changed = true;

  constructor(public bounds: RigBounds) {}

  setViewport(vp: RigViewport): void {
    this.vp = vp;
    this.clampTarget();
    this.focus.copy(this.target);
    this.changed = true;
  }

  get viewport(): Readonly<RigViewport> {
    return this.vp;
  }

  /** Pixels per world unit right now. */
  get pxPerUnit(): number {
    return this.vp.tilePx * this.zoom;
  }

  /** World units visible horizontally / vertically (on the plane). */
  get viewWidth(): number {
    return this.vp.width / this.pxPerUnit;
  }

  get viewHeight(): number {
    return this.vp.height / this.pxPerUnit / COS;
  }

  /** Horizontal offset so x = 0 sits in the middle of the un-inset area. */
  private get insetShift(): number {
    return (this.vp.insetRight - this.vp.insetLeft) / 2 / this.pxPerUnit;
  }

  /** Jump (no easing) so `y` is at the given share of the view height from the top. */
  jumpTo(y: number, fromTop = 0.5): void {
    this.lookAtY(y, fromTop);
    this.focus.copy(this.target);
    this.changed = true;
  }

  /** Ease so world y is at `fromTop` (0 top … 1 bottom) of the view. */
  lookAtY(y: number, fromTop = 0.5): void {
    this.target.y = y + (fromTop - 0.5) * this.viewHeight;
    this.clampTarget();
  }

  /** Ease only if `y` is outside the comfortable middle band. */
  keepInView(y: number, band = 0.3): void {
    const half = this.viewHeight / 2;
    const top = this.target.y + half * (1 - band * 2);
    const bottom = this.target.y - half * (1 - band * 2);
    if (y > top) this.target.y += y - top;
    else if (y < bottom) this.target.y += y - bottom;
    this.clampTarget();
  }

  /** Pan by a screen-pixel delta (drag). */
  panPx(dx: number, dy: number): void {
    this.target.x -= dx / this.pxPerUnit;
    this.target.y += dy / this.pxPerUnit / COS;
    this.clampTarget();
    this.focus.copy(this.target);
    this.changed = true;
  }

  /** Zoom by a factor, keeping the given screen point fixed. */
  zoomBy(f: number, sx = this.vp.width / 2, sy = this.vp.height / 2): void {
    const before = this.screenToPlane(sx, sy);
    this.targetZoom = THREE.MathUtils.clamp(this.targetZoom * f, this.minZoom, this.maxZoom);
    this.zoom = this.targetZoom;
    this.clampTarget();
    this.focus.copy(this.target);
    const after = this.screenToPlane(sx, sy);
    this.target.x += before.x - after.x;
    this.target.y += before.y - after.y;
    this.clampTarget();
    this.focus.copy(this.target);
    this.changed = true;
  }

  shake(amount = 0.07, duration = 0.25): void {
    this.shakeAmp = Math.max(this.shakeAmp, amount);
    this.shakeT = Math.max(this.shakeT, duration);
  }

  private clampTarget() {
    const b = this.bounds;
    const hh = this.viewHeight / 2;
    const shift = this.insetShift;
    // Horizontal: the grid is centred in the area between the insets until
    // zoomed in past it; then it pans, but never past the grid's edges.
    const innerHalf = (this.vp.width - this.vp.insetLeft - this.vp.insetRight) / 2 / this.pxPerUnit;
    const lo = b.left + innerHalf;
    const hi = b.right - innerHalf;
    const centre = lo > hi ? (b.left + b.right) / 2 : THREE.MathUtils.clamp(this.target.x - shift, lo, hi);
    this.target.x = centre + shift;
    const minY = b.bottom + hh;
    const maxY = b.top - hh;
    this.target.y = minY > maxY ? (b.top + b.bottom) / 2 : THREE.MathUtils.clamp(this.target.y, minY, maxY);
  }

  /** Advance easing and shake; returns true when the view moved. */
  update(dt: number): boolean {
    const k = 1 - Math.exp(-dt * 7);
    const dx = this.target.x - this.focus.x;
    const dy = this.target.y - this.focus.y;
    let moved = this.changed;
    this.changed = false;
    if (Math.abs(dx) > 1e-4 || Math.abs(dy) > 1e-4) {
      this.focus.x += dx * k;
      this.focus.y += dy * k;
      moved = true;
    }
    let sx = 0;
    let sy = 0;
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      const a = this.shakeAmp * Math.max(0, this.shakeT / 0.25);
      sx = (Math.random() - 0.5) * 2 * a;
      sy = (Math.random() - 0.5) * 2 * a;
      moved = true;
      if (this.shakeT <= 0) this.shakeAmp = 0;
    }
    if (moved) this.apply(sx, sy);
    return moved;
  }

  private apply(sx = 0, sy = 0) {
    const c = this.camera;
    const hw = this.vp.width / this.pxPerUnit / 2;
    const hh = this.vp.height / this.pxPerUnit / 2;
    c.left = -hw;
    c.right = hw;
    c.top = hh;
    c.bottom = -hh;
    const f = new THREE.Vector3(this.focus.x + sx, this.focus.y + sy, 0);
    c.position.copy(f).addScaledVector(this.dir, 100);
    c.lookAt(f);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }

  /** Screen px (relative to the viewport) → point on the z = 0 plane. */
  screenToPlane(sx: number, sy: number): THREE.Vector2 {
    const x = this.focus.x + (sx - this.vp.width / 2) / this.pxPerUnit;
    const y = this.focus.y - (sy - this.vp.height / 2) / this.pxPerUnit / COS;
    return new THREE.Vector2(x, y);
  }

  /** Plane point → screen px (uses the eased, on-screen focus). */
  planeToScreen(x: number, y: number): { x: number; y: number } {
    return {
      x: this.vp.width / 2 + (x - this.focus.x) * this.pxPerUnit,
      y: this.vp.height / 2 - (y - this.focus.y) * this.pxPerUnit * COS,
    };
  }

  /** Visible plane-y range of the on-screen view. */
  visibleY(): { top: number; bottom: number } {
    const hh = this.viewHeight / 2;
    return { top: this.focus.y + hh, bottom: this.focus.y - hh };
  }
}
