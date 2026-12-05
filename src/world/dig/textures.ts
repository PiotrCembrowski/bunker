import * as THREE from 'three';
import { canvasTexture, roundRectPath } from './space';

let crack: THREE.Texture | null = null;
let dashed: THREE.Texture | null = null;
let solidOutline: THREE.Texture | null = null;
let star: THREE.Texture | null = null;
let starRim: THREE.Texture | null = null;

/** Stage-1 crack decal (the design's crack path on a 38 px grid). */
export function crackTexture(): THREE.Texture {
  return (crack ??= canvasTexture(128, (ctx, s) => {
    const k = s / 38;
    ctx.scale(k, k);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const p = new Path2D('M19 3l-3 9 5 5-5 7 3 11M18 17l-9 3M21 17l10-5');
    ctx.strokeStyle = 'rgba(255,240,210,0.18)';
    ctx.lineWidth = 3.6;
    ctx.translate(0.5, 0.8);
    ctx.stroke(p);
    ctx.translate(-0.5, -0.8);
    ctx.strokeStyle = 'rgba(14,9,6,0.85)';
    ctx.lineWidth = 2.2;
    ctx.stroke(p);
  }));
}

/** "Can dig" frame: cream dashed rounded rect with a soft mustard glow. */
export function dashedTexture(): THREE.Texture {
  return (dashed ??= canvasTexture(128, (ctx, s) => {
    const inset = s * 0.09;
    const r = s * 0.17;
    ctx.save();
    ctx.shadowColor = 'rgba(255,216,102,0.85)';
    ctx.shadowBlur = s * 0.08;
    ctx.strokeStyle = 'rgba(255,216,102,0.45)';
    ctx.lineWidth = s * 0.05;
    roundRectPath(ctx, inset, inset, s - inset * 2, s - inset * 2, r);
    ctx.stroke();
    ctx.restore();
    ctx.setLineDash([s * 0.085, s * 0.055]);
    ctx.strokeStyle = 'rgba(255,248,230,0.95)';
    ctx.lineWidth = s * 0.035;
    roundRectPath(ctx, inset, inset, s - inset * 2, s - inset * 2, r);
    ctx.stroke();
  }));
}

/** Hover / keyboard cursor frame: solid rounded rect, tinted per use. */
export function outlineTexture(): THREE.Texture {
  return (solidOutline ??= canvasTexture(128, (ctx, s) => {
    const inset = s * 0.06;
    const r = s * 0.17;
    ctx.save();
    ctx.shadowColor = 'rgba(255,255,255,0.9)';
    ctx.shadowBlur = s * 0.07;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s * 0.055;
    roundRectPath(ctx, inset, inset, s - inset * 2, s - inset * 2, r);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    roundRectPath(ctx, inset, inset, s - inset * 2, s - inset * 2, r);
    ctx.fill();
  }));
}

const STAR = new Path2D('M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z');

/** Glint sparkle fill + glow, white so instance colour tints it per rarity. */
export function starTexture(): THREE.Texture {
  return (star ??= canvasTexture(128, (ctx, s) => {
    const k = s / 32;
    ctx.scale(k, k);
    ctx.translate(4, 4);
    ctx.shadowColor = 'rgba(255,255,255,1)';
    ctx.shadowBlur = 5 * k;
    ctx.fillStyle = '#ffffff';
    ctx.fill(STAR);
    ctx.shadowBlur = 0;
    ctx.fill(STAR);
  }));
}

/** The glint's cream outline, drawn untinted over the fill. */
export function starRimTexture(): THREE.Texture {
  return (starRim ??= canvasTexture(128, (ctx, s) => {
    const k = s / 32;
    ctx.scale(k, k);
    ctx.translate(4, 4);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(43,36,32,0.55)';
    ctx.lineWidth = 2.6;
    ctx.stroke(STAR);
    ctx.strokeStyle = '#FFF8E6';
    ctx.lineWidth = 1.3;
    ctx.stroke(STAR);
  }));
}
