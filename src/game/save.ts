import { GRID, layerHp } from './config';
import { generateTile, layerAt } from './grid';
import { SAVE_VERSION, newGame } from './state';
import type { GameState } from './types';

/**
 * Save format: `{ v, state }` as JSON. `MIGRATIONS[n]` turns a version-n save
 * into version n + 1; anything the current version adds is filled in from a
 * fresh game, so a new field never breaks an old save.
 */
type Raw = Record<string, unknown>;

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Every tile to its layer's current HP, keeping how damaged it was. */
function rescaleTiles(s: Raw): Raw {
  if (!Array.isArray(s.tiles)) return s;
  const tiles = (s.tiles as Raw[]).map((t, i) => {
    if (!isNum(t.hp) || !isNum(t.maxHp) || t.maxHp <= 0) return t;
    const maxHp = layerHp(layerAt(Math.floor(i / GRID.cols)));
    return { ...t, maxHp, hp: Math.round((t.hp / t.maxHp) * maxHp) };
  });
  return { ...s, tiles };
}

export const MIGRATIONS: Record<number, (s: Raw) => Raw> = {
  // 2: tile HP went from 4 × hardness to 4 × hardness². (`pantry` is filled in from a fresh game.)
  1: rescaleTiles,
  // 3: bedrock takes 10 rig taps, not 40; rock and deep rock hold more finds, so
  // tiles nobody has touched yet get the new map's find.
  2: (raw) => {
    const s = rescaleTiles(raw);
    if (!isNum(s.seed) || !Array.isArray(s.tiles)) return s;
    const seed = s.seed;
    const tiles = (s.tiles as Raw[]).map((t, i) => {
      if (t.state !== 'solid' || t.hp !== t.maxHp) return t;
      const fresh = generateTile(seed, i % GRID.cols, Math.floor(i / GRID.cols));
      return { ...t, find: fresh.find, amount: fresh.amount };
    });
    return { ...s, tiles };
  },
};

export function serialize(s: GameState): string {
  return JSON.stringify({ v: SAVE_VERSION, state: s });
}

/** Parse a save; null when it is missing, corrupt or from the future. */
export function parseSave(raw: string | null): GameState | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;
  const { state } = data as { state?: unknown };
  let { v } = data as { v?: unknown };
  if (!isNum(v) || v > SAVE_VERSION || !state || typeof state !== 'object') return null;
  let s = state as Raw;
  while (v < SAVE_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) return null;
    s = m(s);
    v++;
  }
  if (!isNum(s.seed) || !isNum(s.day) || !isNum(s.cash) || !Array.isArray(s.tiles) || s.tiles.length !== GRID.cols * GRID.rows) return null;
  if (s.phase !== 'playing' && s.phase !== 'ended') return null;
  const base = newGame(s.seed);
  return {
    ...base,
    ...(s as Partial<GameState>),
    version: SAVE_VERSION,
    market: { ...base.market, ...(s.market as object) },
    tools: { ...base.tools, ...(s.tools as object) },
    stats: { ...base.stats, ...(s.stats as object) },
  };
}
