import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FINDS, GRID, type Rarity } from '../../game/config';
import { getTile, layerAt, tileView } from '../../game/grid';
import type { GameState } from '../../game/types';
import { LAYERS, brokenBlockParts, cavityParts, layerById, soilBlockParts, type CavityKind } from '../kit/soil';
import { C } from '../kit/palette';
import { mat } from '../kit/materials';
import { Batch, part } from './batch';
import { SIDE_COLS, cellNoise, colX, isDecorCol, rowY } from './space';
import { crackTexture, dashedTexture, starRimTexture, starTexture } from './textures';

export const RARITY_HEX: Record<Rarity, string> = {
  common: '#A79C88',
  rare: '#2E9C93',
  epic: '#E8B530',
  legendary: '#8CFF3F',
};

/** Most rows the window can hold (covers zoomed-out tall phones). */
export const MAX_WINDOW_ROWS = 44;
const TOTAL_COLS = GRID.cols + SIDE_COLS * 2;
const CAP = TOTAL_COLS * MAX_WINDOW_ROWS;
const DECOR_TINT = 0.6;
const PITCH = THREE.MathUtils.degToRad(24);

interface Bump {
  t0: number;
  strength: number;
}

const m4 = new THREE.Matrix4();
const pos = new THREE.Vector3();
const quat = new THREE.Quaternion();
const scl = new THREE.Vector3();
const euler = new THREE.Euler();
const col = new THREE.Color();

function ladderGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const x of [-0.17, 0.17]) parts.push(new THREE.BoxGeometry(0.045, 1.02, 0.045).translate(x, 0, 0));
  for (const y of [-0.33, 0, 0.33]) parts.push(new THREE.BoxGeometry(0.34, 0.04, 0.04).translate(0, y, 0));
  const g = mergeGeometries(parts)!;
  for (const p of parts) p.dispose();
  return g;
}

/**
 * The soil slice: instanced blocks per layer and variant, cracked decals,
 * breaking chunks, dug / flooded / oil cavities, shaft ladders, plus the
 * "can dig" frames and glints. Only rows inside the camera window are filled.
 */
export class SoilView {
  readonly group = new THREE.Group();
  private readonly blocks = new Map<string, Batch>();
  private readonly broken = new Map<string, Batch>();
  private readonly cavities: Record<CavityKind, Batch>;
  private readonly ladders: Batch;
  private readonly cracks: Batch;
  private readonly frames: Batch;
  private readonly glints: Batch;
  private readonly glintRims: Batch;
  private readonly ownGeos: THREE.BufferGeometry[] = [];
  private readonly ownMats: THREE.Material[] = [];
  private readonly bumps = new Map<number, Bump>();
  private glintList: { x: number; y: number; rarity: Rarity; phase: number }[] = [];
  private windowKey = '';
  private dirty = true;
  readonly frameMaterial: THREE.MeshBasicMaterial;

  constructor() {
    this.group.name = 'soil';
    for (const L of LAYERS) {
      for (const v of [0, 1] as const) this.blocks.set(`${L.id}|${v}`, new Batch(soilBlockParts(L, v), CAP).addTo(this.group));
      this.broken.set(L.id, new Batch(brokenBlockParts(L), CAP).addTo(this.group));
    }
    this.cavities = {
      dug: new Batch(cavityParts('dug'), CAP).addTo(this.group),
      water: new Batch(cavityParts('water'), CAP, { castShadow: false }).addTo(this.group),
      oil: new Batch(cavityParts('oil'), CAP).addTo(this.group),
    };
    const lg = this.own(ladderGeometry());
    this.ladders = new Batch([part('ladder', lg, mat(C.woodL), true)], CAP).addTo(this.group);

    const decal = (map: THREE.Texture, o: THREE.MeshBasicMaterialParameters = {}) =>
      this.ownMat(
        new THREE.MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
          toneMapped: false,
          ...o,
        }),
      );
    const quad = (s: number) => this.own(new THREE.PlaneGeometry(s, s));
    this.cracks = new Batch([part('crack', quad(0.84), decal(crackTexture()))], CAP, { receiveShadow: false, renderOrder: 2 }).addTo(
      this.group,
    );
    this.frameMaterial = decal(dashedTexture()) as THREE.MeshBasicMaterial;
    this.frames = new Batch([part('frame', quad(1), this.frameMaterial)], CAP, { receiveShadow: false, renderOrder: 3 }).addTo(
      this.group,
    );
    const glintQuad = quad(0.66);
    const glintMat = decal(starTexture(), { depthTest: false });
    const rimMat = decal(starRimTexture(), { depthTest: false });
    this.glints = new Batch([part('glint', glintQuad, glintMat)], 128, { receiveShadow: false, renderOrder: 10 }).addTo(this.group);
    this.glintRims = new Batch([part('glint-rim', glintQuad, rimMat)], 128, { receiveShadow: false, renderOrder: 11 }).addTo(
      this.group,
    );
  }

  private own<T extends THREE.BufferGeometry>(g: T): T {
    this.ownGeos.push(g);
    return g;
  }

  private ownMat<T extends THREE.Material>(m: T): T {
    this.ownMats.push(m);
    return m;
  }

  /** The game state changed: refill on the next frame. */
  markDirty(): void {
    this.dirty = true;
  }

  /** Squash a tile briefly when it is hit. */
  bump(x: number, y: number, time: number, strength = 1): void {
    this.bumps.set(y * 1000 + x, { t0: time, strength });
    this.dirty = true;
  }

  /** Refill instances for rows [r0, r1] when anything changed. */
  update(game: GameState, r0: number, r1: number, time: number, reducedMotion: boolean): void {
    r0 = Math.max(0, r0);
    r1 = Math.min(GRID.rows - 1, r1, r0 + MAX_WINDOW_ROWS - 1);
    const key = `${r0}:${r1}`;
    for (const [k, b] of this.bumps) if (time - b.t0 > 0.22) this.bumps.delete(k);
    if (key !== this.windowKey || this.dirty || this.bumps.size) {
      this.windowKey = key;
      this.dirty = false;
      this.fill(game, r0, r1, time);
    }
    this.animateOverlays(time, reducedMotion);
  }

  private fill(game: GameState, r0: number, r1: number, time: number) {
    const all = [
      ...this.blocks.values(),
      ...this.broken.values(),
      ...Object.values(this.cavities),
      this.ladders,
      this.cracks,
      this.frames,
    ];
    for (const b of all) b.begin();
    this.glintList = [];

    for (let y = r0; y <= r1; y++) {
      const layer = layerById(layerAt(y).id);
      const cy = rowY(y);
      for (let x = -SIDE_COLS; x < GRID.cols + SIDE_COLS; x++) {
        const cx = colX(x);
        const n = cellNoise(x, y);
        const shade = 1 + (n - 0.5) * 0.07; // ±3.5% lightness
        const variant = (cellNoise(x, y, 1) < 0.5 ? 0 : 1) as 0 | 1;
        const turn = Math.floor(cellNoise(x, y, 2) * 4) * (Math.PI / 2);

        if (isDecorCol(x)) {
          col.setScalar(shade * DECOR_TINT);
          this.blocks.get(`${layer.id}|${variant}`)!.push(this.compose(cx, cy, -0.5, turn, 1), col);
          continue;
        }

        const view = tileView(game, x, y);
        const tile = getTile(game, x, y)!;
        const bump = this.bumps.get(y * 1000 + x);
        let s = 1;
        if (bump) {
          const k = Math.min(1, (time - bump.t0) / 0.22);
          s = 1 - Math.sin(k * Math.PI) * 0.07 * bump.strength;
        }
        col.setScalar(shade);

        switch (view) {
          case 'solid':
          case 'canDig':
          case 'cracked':
            this.blocks.get(`${layer.id}|${variant}`)!.push(this.compose(cx, cy, -0.5, turn, s), col);
            if (view === 'cracked') this.cracks.push(this.compose(cx, cy, 0.03, turn, 1), col.setScalar(1));
            if (view === 'canDig') this.frames.push(this.compose(cx, cy, 0.035, 0, 1));
            break;
          case 'breaking':
            this.broken.get(layer.id)!.push(this.compose(cx, cy, -0.5, cellNoise(x, y, 3) < 0.5 ? 0 : Math.PI, s), col);
            break;
          case 'dug':
          case 'flooded':
          case 'oil': {
            const kind: CavityKind = view === 'dug' ? 'dug' : view === 'flooded' ? 'water' : 'oil';
            this.cavities[kind].push(this.compose(cx, cy, 0, 0, 1));
            const above = y === 0 ? (x === GRID.shaftCol ? 'dug' : 'solid') : getTile(game, x, y - 1)!.state;
            if (view !== 'flooded' && (above === 'dug' || above === 'oil')) this.ladders.push(this.compose(cx, cy, -0.4, 0, 1));
            break;
          }
        }
        if (tile.find && (view === 'canDig' || view === 'cracked' || view === 'breaking'))
          this.glintList.push({ x: cx, y: cy, rarity: FINDS[tile.find].rarity, phase: cellNoise(x, y, 4) * Math.PI * 2 });
      }
    }
    for (const b of all) b.end();
  }

  private compose(x: number, y: number, z: number, rz: number, s: number, rx = 0) {
    pos.set(x, y, z);
    quat.setFromEuler(euler.set(rx, 0, rz));
    scl.setScalar(s);
    return m4.compose(pos, quat, scl);
  }

  private animateOverlays(time: number, reducedMotion: boolean) {
    this.frameMaterial.opacity = reducedMotion ? 0.9 : 0.72 + 0.28 * Math.sin(time * 3.2);
    this.glints.begin();
    this.glintRims.begin();
    for (const g of this.glintList) {
      const tw = reducedMotion ? 1 : 0.82 + 0.22 * Math.max(0, Math.sin(time * 2.6 + g.phase)) ** 3;
      const spin = reducedMotion ? 0 : Math.sin(time * 1.3 + g.phase) * 0.25;
      this.compose(g.x, g.y, 0.25, spin, tw, -PITCH);
      col.set(RARITY_HEX[g.rarity]);
      this.glints.push(m4, col);
      this.glintRims.push(m4);
    }
    this.glints.end();
    this.glintRims.end();
  }

  dispose(): void {
    for (const b of [
      ...this.blocks.values(),
      ...this.broken.values(),
      ...Object.values(this.cavities),
      this.ladders,
      this.cracks,
      this.frames,
      this.glints,
      this.glintRims,
    ])
      b.dispose();
    for (const g of this.ownGeos) g.dispose();
    for (const m of this.ownMats) m.dispose();
    this.group.removeFromParent();
  }
}
