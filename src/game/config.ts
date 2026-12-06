/**
 * Every tunable number in the game. Pure data: no three.js, no React.
 * Later milestones add the event section.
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
  /** Tile HP when it doesn't follow the hardness curve. */
  hp?: number;
}

/**
 * Rock and deep rock hold a find in 45% of tiles: a whole map (median ~$115k
 * with its gold) then pays for every tool, the rig included, with room left
 * for a bunker. At 30% it held ~$77k, less than the tools alone ($91.8k).
 */
export const LAYER_RULES: readonly LayerRule[] = [
  { id: 'topsoil', from: 0, to: 3, hardness: 1, findChance: 0.3, waterChance: 0, rigOnly: false },
  { id: 'clay', from: 3, to: 10, hardness: 2, findChance: 0.3, waterChance: 0.12, rigOnly: false },
  { id: 'rock', from: 10, to: 25, hardness: 4, findChance: 0.45, waterChance: 0, rigOnly: false },
  { id: 'deepRock', from: 25, to: 50, hardness: 6, findChance: 0.45, waterChance: 0, rigOnly: false },
  // Only the rig (10 damage) gets through: 10 taps a tile rather than the curve's 40.
  { id: 'bedrock', from: 50, to: Infinity, hardness: 10, findChance: 0.12, waterChance: 0, rigOnly: true, hp: 100 },
];

/**
 * Tile hit points: 4 × hardness² (topsoil 4, clay 16, rock 64, deep 144,
 * bedrock 400). The brief's default was 4 × hardness, but then every run was
 * dug out and at 100% within a week; squaring it makes each layer down a real
 * step and each tool upgrade matter (see sim.test.ts for the balance table).
 * Mutable only so a balance sweep can try values; the game never changes it.
 */
export const HP = { perHardness: 4, exponent: 2 };

export const tileHp = (hardness: number) => Math.round(HP.perHardness * hardness ** HP.exponent);

/** A layer's tile HP: its own value, or the hardness curve. */
export const layerHp = (layer: Pick<LayerRule, 'hardness' | 'hp'>) => layer.hp ?? tileHp(layer.hardness);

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
  /**
   * Mo sells gold too, at today's price plus this markup: gold in the ground
   * runs out, and without it the rig (40 gold) could be out of reach for good.
   */
  goldBuyMarkup: 1.25,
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

/* ---------------------------------------------------------------- Bunker */

export type RoomId =
  | 'airlock'
  | 'bunks'
  | 'food'
  | 'water'
  | 'generator'
  | 'air'
  | 'medical'
  | 'workshop'
  | 'comms'
  | 'arcade'
  | 'cinema'
  | 'toilet';

/** Built tier: 1 Makeshift, 2 Solid, 3 High-tech. */
export type RoomTier = 1 | 2 | 3;

export interface TierRule {
  cash: number;
  gold: number;
  /** Survival rating points (percent) this room gives at this tier. */
  survival: number;
}

export interface RoomRule {
  id: RoomId;
  /** Tiers 1–3: the first entry is the build cost. */
  tiers: readonly [TierRule, TierRule, TierRule];
  /** Metres of depth reached before it can be built. */
  needsDepth?: number;
  /** Paid for in gold; shown with a gold bar. */
  luxury?: boolean;
}

const t = (cash: number, gold: number, survival: number): TierRule => ({ cash, gold, survival });

/**
 * The 12 slots in grid order. Tier 2 ≈ 2× the build cost; tier 3 ≈ 5.7× the
 * tier 2 cost plus gold (bunks: $600 → $1,200 → $6,800 + 4 gold).
 *
 * Survival points (balance pass): the brief's example values (bunks 4/8/14,
 * air 12 at tier 1) reached 100% with only ~$17k of rooms, so they are scaled
 * to the verdicts: every room at tier 1 ≈ "Getting by", every room at tier 2
 * ≈ "Cosy survivor", and "Bunker royalty" takes high-tech rooms. Air is still
 * the best room, then medical; the order of the brief is kept.
 */
export const ROOMS: readonly RoomRule[] = [
  { id: 'airlock', tiers: [t(400, 0, 2), t(800, 0, 4), t(4500, 2, 7)] },
  { id: 'bunks', tiers: [t(600, 0, 2), t(1200, 0, 4), t(6800, 4, 7)] },
  { id: 'food', tiers: [t(900, 0, 4), t(1800, 0, 6), t(10200, 5, 9)] },
  { id: 'water', tiers: [t(1000, 0, 4), t(2000, 0, 6), t(11300, 5, 9)] },
  { id: 'generator', tiers: [t(1500, 0, 3), t(3000, 0, 5), t(17000, 6, 8)] },
  { id: 'air', tiers: [t(1800, 0, 6), t(3600, 0, 8), t(20400, 6, 11)] },
  { id: 'medical', tiers: [t(2400, 0, 5), t(4800, 0, 7), t(27200, 8, 10)] },
  { id: 'workshop', tiers: [t(1500, 0, 3), t(3000, 0, 5), t(17000, 5, 7)] },
  { id: 'comms', tiers: [t(3000, 0, 3), t(6000, 0, 5), t(34000, 8, 8)], needsDepth: 25 },
  { id: 'arcade', tiers: [t(0, 10, 1), t(1500, 5, 2), t(5000, 10, 4)], luxury: true },
  { id: 'cinema', tiers: [t(0, 25, 2), t(3000, 10, 3), t(9000, 20, 5)], luxury: true },
  { id: 'toilet', tiers: [t(0, 50, 2), t(5000, 20, 4), t(15000, 40, 6)], luxury: true },
];

export const BUNKER = {
  /** Must be built before any other room. */
  first: 'airlock' as RoomId,
  /** Survival bonus for digging below this depth (metres). */
  deepBonusDepth: 25,
  deepBonus: 5,
  /** And again for drilling this far into bedrock: the rig's reward. */
  bedrockBonusDepth: 55,
  bedrockBonus: 15,
  /** A generator without fuel counts this share of its survival. */
  unfuelledShare: 0.5,
  maxRating: 100,
} as const;

export const VERDICTS = [
  { min: 85, id: 'royalty' },
  { min: 60, id: 'cosy' },
  { min: 30, id: 'gettingBy' },
  { min: 0, id: 'optimistic' },
] as const;

/* ---------------------------------------------------- Time, oil, events */

export const OIL = {
  /** Building a derrick on an oil pocket. */
  derrickPrice: 8000,
  /** Barrels each derrick pumps per in-game day. */
  perDay: 1,
  /** The generator burns this many barrels a day. */
  generatorBurn: 1,
} as const;

/** Beds by bunk-room tier (index = tier); you take one yourself. */
export const BEDS = [0, 2, 4, 4] as const;

/** Peach stock-ups the pantry holds, by food-room tier (index = tier). */
export const PANTRY = [0, 1, 2, 3] as const;

export type EventId = 'radio' | 'neighbour' | 'caveIn' | 'flood' | 'goldSpike';

export const EVENTS = {
  /** No events on the first day. */
  firstDay: 2,
  /** Chance of an event on any later day (about one a day). */
  chance: 0.85,
  /** Fires somewhere in this share of the day. */
  window: [0.25, 0.6] as const,
  weights: { radio: 3, neighbour: 2, caveIn: 2, flood: 2, goldSpike: 2 } as Record<EventId, number>,
  /** News moves the clock a minute: closer (bad news) or back (good news). */
  radio: {
    clock: 1,
    badNews: 0.55,
    /** The news never pushes the clock further than this from schedule (minutes). */
    offsetRange: [-2, 3] as const,
    peachesCost: 200,
    peachesBonus: 3,
  },
  neighbour: { bonus: 5, gift: 400 },
  caveIn: { tiles: [2, 4] as const, shoreCost: 300 },
  flood: { tiles: [2, 3] as const, bailCost: 150 },
  goldSpike: { rise: 0.2 },
} as const;
