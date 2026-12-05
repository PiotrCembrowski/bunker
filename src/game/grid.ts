import { FINDS, GRID, HP_PER_HARDNESS, LAYER_RULES, BREAKING_AT, type FindId, type LayerRule } from './config';
import { rngFor, weighted } from './rng';
import type { Cell, GameState, Tile, TileView } from './types';

export const inBounds = (x: number, y: number) => x >= 0 && x < GRID.cols && y >= 0 && y < GRID.rows;
export const tileIndex = (x: number, y: number) => y * GRID.cols + x;

/** Layer rule for a row (1 row = 1 m). Rows past the last layer stay bedrock. */
export function layerAt(row: number): LayerRule {
  for (const l of LAYER_RULES) if (row >= l.from && row < l.to) return l;
  return LAYER_RULES[LAYER_RULES.length - 1]!;
}

const LOOT_BY_LAYER = new Map<string, (readonly [FindId, number])[]>();
for (const [id, f] of Object.entries(FINDS) as [FindId, (typeof FINDS)[FindId]][]) {
  const list = LOOT_BY_LAYER.get(f.layer) ?? [];
  list.push([id, f.weight]);
  LOOT_BY_LAYER.set(f.layer, list);
}

/** Loot table for a layer: [find, weight] pairs. */
export const lootTable = (layer: string) => LOOT_BY_LAYER.get(layer) ?? [];

/** One tile, from the seed and its position only (order independent). */
export function generateTile(seed: number, x: number, y: number): Tile {
  const layer = layerAt(y);
  const rnd = rngFor(seed, x, y, 0x711e);
  const maxHp = layer.hardness * HP_PER_HARDNESS;
  let find: FindId | null = null;
  let amount = 0;
  const table = lootTable(layer.id);
  if (table.length && rnd() < layer.findChance) {
    find = weighted(table, rnd());
    const gold = FINDS[find].gold;
    if (gold) amount = gold[0] + Math.floor(rnd() * (gold[1] - gold[0] + 1));
  } else {
    rnd();
  }
  const water = layer.waterChance > 0 && rnd() < layer.waterChance;
  return { state: 'solid', hp: maxHp, maxHp, find, amount, water };
}

export function generateTiles(seed: number): Tile[] {
  const tiles: Tile[] = [];
  for (let y = 0; y < GRID.rows; y++) for (let x = 0; x < GRID.cols; x++) tiles.push(generateTile(seed, x, y));
  return tiles;
}

export function getTile(s: Pick<GameState, 'tiles'>, x: number, y: number): Tile | undefined {
  return inBounds(x, y) ? s.tiles[tileIndex(x, y)] : undefined;
}

/** Open tiles let you dig next to them: dug ground and oil pockets (not flooded ones). */
export const isOpen = (t: Tile | undefined) => !!t && (t.state === 'dug' || t.state === 'oil');

export const NEIGHBOURS: readonly Cell[] = [
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
];

/** Row 0, or up/down/left/right of an open tile. */
export function isReachable(s: Pick<GameState, 'tiles'>, x: number, y: number): boolean {
  if (!inBounds(x, y)) return false;
  if (y === 0) return true;
  return NEIGHBOURS.some((d) => isOpen(getTile(s, x + d.x, y + d.y)));
}

/** A solid tile you could hit right now (ignoring tool limits). */
export function canDig(s: Pick<GameState, 'tiles'>, x: number, y: number): boolean {
  const t = getTile(s, x, y);
  return !!t && t.state === 'solid' && isReachable(s, x, y);
}

/** Damage stage from HP: 0 intact, 1 cracked, 2 breaking. */
export function damageStage(t: Tile): 0 | 1 | 2 {
  if (t.hp >= t.maxHp) return 0;
  return t.hp <= t.maxHp * BREAKING_AT ? 2 : 1;
}

/** What the world shows for a tile. */
export function tileView(s: Pick<GameState, 'tiles'>, x: number, y: number): TileView {
  const t = getTile(s, x, y);
  if (!t) return 'solid';
  if (t.state !== 'solid') return t.state;
  const stage = damageStage(t);
  if (stage === 2) return 'breaking';
  if (stage === 1) return 'cracked';
  return isReachable(s, x, y) ? 'canDig' : 'solid';
}

/** Depth in metres once row `y` is dug (its bottom edge). */
export const depthOfRow = (y: number) => y + 1;
