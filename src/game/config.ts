/**
 * Every tunable number in the game. Pure data: no three.js, no React.
 * Later milestones add the bunker, rating and event sections.
 */

export type LayerId = 'topsoil' | 'clay' | 'rock' | 'deepRock' | 'bedrock';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
export type ToolId = 'shovel' | 'pickaxe' | 'jackhammer' | 'excavator' | 'rig';
export type FindId =
  | 'coins'
  | 'caps'
  | 'rocket'
  | 'key'
  | 'jewellery'
  | 'pottery'
  | 'helmet'
  | 'watch'
  | 'capsule'
  | 'fossil'
  | 'gem'
  | 'safe'
  | 'chest'
  | 'nugget'
  | 'vein'
  | 'oil';

/** The dig grid: 1 row = 1 m. */
export const GRID = {
  cols: 9,
  rows: 70,
  /** Column under the yard's hole, where the shaft starts. */
  shaftCol: 4,
} as const;

export interface LayerRule {
  id: LayerId;
  /** Depth range in metres (rows), `to` exclusive. */
  from: number;
  to: number;
  hardness: number;
  /** Chance that a tile in this layer holds a find. */
  findChance: number;
  /** Chance that a tile floods with groundwater when broken. */
  waterChance: number;
  /** Only tools with `breaksBedrock` can damage it. */
  rigOnly: boolean;
}

export const LAYER_RULES: readonly LayerRule[] = [
  { id: 'topsoil', from: 0, to: 3, hardness: 1, findChance: 0.3, waterChance: 0, rigOnly: false },
  { id: 'clay', from: 3, to: 10, hardness: 2, findChance: 0.3, waterChance: 0.12, rigOnly: false },
  { id: 'rock', from: 10, to: 25, hardness: 4, findChance: 0.3, waterChance: 0, rigOnly: false },
  { id: 'deepRock', from: 25, to: 50, hardness: 6, findChance: 0.3, waterChance: 0, rigOnly: false },
  { id: 'bedrock', from: 50, to: Infinity, hardness: 10, findChance: 0.12, waterChance: 0, rigOnly: true },
];

/** Tile hit points = hardness × this (shovel: 2 taps in topsoil, 8 in rock). */
export const HP_PER_HARDNESS = 4;

/** A damaged tile shows the 4-chunk "breaking" block at or below this share of its HP. */
export const BREAKING_AT = 0.4;

export interface ToolRule {
  id: ToolId;
  tier: number;
  damage: number;
  price: number;
  goldPrice: number;
  /** Extra neighbouring tiles hit on each tap. */
  spread: number;
  breaksBedrock: boolean;
}

/** Bought in order. */
export const TOOLS: readonly ToolRule[] = [
  { id: 'shovel', tier: 1, damage: 2, price: 0, goldPrice: 0, spread: 0, breaksBedrock: false },
  { id: 'pickaxe', tier: 2, damage: 4, price: 900, goldPrice: 0, spread: 0, breaksBedrock: false },
  { id: 'jackhammer', tier: 3, damage: 6, price: 4500, goldPrice: 0, spread: 0, breaksBedrock: false },
  { id: 'excavator', tier: 4, damage: 6, price: 18000, goldPrice: 0, spread: 2, breaksBedrock: false },
  { id: 'rig', tier: 5, damage: 10, price: 52000, goldPrice: 40, spread: 0, breaksBedrock: true },
];

export const PUMP = { price: 600 } as const;

export interface FindRule {
  layer: LayerId;
  rarity: Rarity;
  /** Pawn-shop base value in dollars (0 for gold and oil). */
  value: number;
  /** Gold added straight to the stash, [min, max] inclusive. */
  gold?: readonly [number, number];
  /** Bedrock oil pocket: the tile becomes an oil pocket instead of an item. */
  oil?: true;
  /** Loot-table weight within its layer. */
  weight: number;
}

/** Loot tables: weighted toward common. */
export const FINDS: Record<FindId, FindRule> = {
  coins: { layer: 'topsoil', rarity: 'common', value: 8, weight: 30 },
  caps: { layer: 'topsoil', rarity: 'common', value: 4, weight: 30 },
  rocket: { layer: 'topsoil', rarity: 'common', value: 18, weight: 16 },
  key: { layer: 'topsoil', rarity: 'common', value: 6, weight: 18 },
  jewellery: { layer: 'topsoil', rarity: 'rare', value: 120, weight: 6 },
  pottery: { layer: 'clay', rarity: 'rare', value: 90, weight: 42 },
  helmet: { layer: 'clay', rarity: 'rare', value: 140, weight: 32 },
  watch: { layer: 'clay', rarity: 'epic', value: 210, weight: 16 },
  capsule: { layer: 'clay', rarity: 'epic', value: 300, weight: 10 },
  fossil: { layer: 'rock', rarity: 'rare', value: 260, weight: 52 },
  gem: { layer: 'rock', rarity: 'epic', value: 480, weight: 25 },
  safe: { layer: 'rock', rarity: 'epic', value: 900, weight: 17 },
  chest: { layer: 'rock', rarity: 'legendary', value: 2500, weight: 6 },
  nugget: { layer: 'deepRock', rarity: 'rare', value: 0, gold: [1, 2], weight: 75 },
  vein: { layer: 'deepRock', rarity: 'epic', value: 0, gold: [3, 3], weight: 25 },
  oil: { layer: 'bedrock', rarity: 'epic', value: 0, oil: true, weight: 1 },
};

/** Rarities that open the Treasure popup instead of a toast (milestone 3). */
export const POPUP_RARITIES: readonly Rarity[] = ['epic', 'legendary'];

export const ECONOMY = {
  startCash: 250,
  goldPrice: 410,
  oilPrice: 95,
  /** Daily random drift of gold and oil, ± this share. */
  drift: 0.1,
  /** Mo's daily mood: finds sell for base value × this, drifting ± findsDrift. */
  findsStart: 1,
  findsDrift: 0.06,
  findsMin: 0.85,
  findsMax: 1.2,
  /** Gold and oil never drift outside these bounds (share of the start price). */
  priceMin: 0.6,
  priceMax: 1.8,
} as const;

export const CLOCK = {
  days: 30,
  /** Minutes to midnight at the start of the run. */
  startMinutes: 15,
  minutesPerDay: 0.5,
  /** Real seconds of active play per in-game day. */
  secondsPerDay: 90,
} as const;
