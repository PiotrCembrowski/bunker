import * as THREE from 'three';
import { GRID } from '../../game/config';

/**
 * Dig-site world space. 1 tile = 1 unit. The soil's front face is the z = 0
 * plane; row 0's top sits under the yard's 0.4-thick ground slab.
 */
export const SOIL_TOP = -0.4;
/** Decorative, non-diggable columns either side of the grid. */
export const SIDE_COLS = 7;
/** x of column 0's centre. */
export const COL0_X = -(GRID.cols - 1) / 2;
/** Highest world y (on the z = 0 plane) the dig camera may show: keeps the yard in frame. */
export const VIEW_TOP = 3.9;
/** Lowest world y the camera may show. */
export const VIEW_BOTTOM = SOIL_TOP - GRID.rows - 0.25;

export const colX = (x: number) => COL0_X + x;
export const rowY = (y: number) => SOIL_TOP - y - 0.5;
/** World y of the top edge of row `y` (= depth y metres). */
export const depthY = (m: number) => SOIL_TOP - m;

export function cellAt(p: THREE.Vector3): { x: number; y: number } {
  return { x: Math.floor(p.x - COL0_X + 0.5), y: Math.floor(SOIL_TOP - p.y) };
}

export const isDecorCol = (x: number) => x < 0 || x >= GRID.cols;

/** Stable per-cell hash in [0, 1) for visual variety (not game logic). */
export function cellNoise(x: number, y: number, salt = 0): number {
  let h = (x + 101) * 374761393 + (y + 37) * 668265263 + salt * 2147483647;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** A canvas-drawn texture (for decals and outlines). */
export function canvasTexture(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
