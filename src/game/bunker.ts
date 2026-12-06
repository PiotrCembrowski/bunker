import { BEDS, BUNKER, PANTRY, ECONOMY, OIL, ROOMS, VERDICTS, type RoomId, type RoomRule, type RoomTier, type TierRule } from './config';
import type { DenyReason, GameState, StepResult } from './types';

type BunkerView = Pick<GameState, 'rooms' | 'maxDepth' | 'cash' | 'gold' | 'fuel' | 'survivalBonus'>;

export const roomRule = (id: RoomId): RoomRule => ROOMS.find((r) => r.id === id)!;

/** 0 = empty slot, 1–3 = built tier. */
export const roomTier = (s: Pick<GameState, 'rooms'>, id: RoomId): 0 | RoomTier => s.rooms[id] ?? 0;

export const tierRule = (id: RoomId, tier: RoomTier): TierRule => roomRule(id).tiers[tier - 1]!;

export const builtCount = (s: Pick<GameState, 'rooms'>) => Object.keys(s.rooms).length;

/** Why a room can't be built yet regardless of money, or null. */
export function roomLock(s: Pick<GameState, 'rooms' | 'maxDepth'>, id: RoomId): 'airlock' | 'depth' | null {
  if (id !== BUNKER.first && !s.rooms[BUNKER.first]) return 'airlock';
  const r = roomRule(id);
  if (r.needsDepth && s.maxDepth < r.needsDepth && !s.rooms[id]) return 'depth';
  return null;
}

/** The next tier to build or upgrade to, with its cost, or null at max tier. */
export function nextTier(s: Pick<GameState, 'rooms'>, id: RoomId): { tier: RoomTier; rule: TierRule } | null {
  const cur = roomTier(s, id);
  if (cur >= 3) return null;
  const tier = (cur + 1) as RoomTier;
  return { tier, rule: tierRule(id, tier) };
}

export const canPay = (s: Pick<GameState, 'cash' | 'gold'>, r: TierRule) => s.cash >= r.cash && s.gold >= r.gold;

/** Why building / upgrading `id` right now would fail, or null if it would work. */
export function buildBlocker(s: BunkerView, id: RoomId): DenyReason | null {
  const lock = roomLock(s, id);
  if (lock) return lock;
  const next = nextTier(s, id);
  if (!next) return 'maxTier';
  if (s.cash < next.rule.cash) return 'cash';
  if (s.gold < next.rule.gold) return 'gold';
  return null;
}

/** Build an empty room or upgrade a built one by one tier. */
export function build(state: GameState, id: RoomId): StepResult {
  const blocked = buildBlocker(state, id);
  if (blocked) return { state, effects: [{ type: 'denied', reason: blocked }] };
  const { tier, rule } = nextTier(state, id)!;
  return {
    state: { ...state, cash: state.cash - rule.cash, gold: state.gold - rule.gold, rooms: { ...state.rooms, [id]: tier } },
    effects: [{ type: 'built', room: id, tier, cost: rule.cash, goldCost: rule.gold }],
  };
}

/** Whether the generator burned its barrel today. */
export const generatorFuelled = (s: Pick<GameState, 'fuel'>) => s.fuel;

/**
 * Feed an unfuelled generator from the oil stock (after building it, buying
 * or pumping oil). Each new day burns a fresh barrel in `newDay`.
 */
export function refuel(r: StepResult): StepResult {
  const s = r.state;
  if (!s.rooms.generator || s.fuel || s.oil < OIL.generatorBurn) return r;
  return { state: { ...s, oil: s.oil - OIL.generatorBurn, fuel: true }, effects: [...r.effects, { type: 'refuelled' }] };
}

/** Survival points a room gives right now (generator at half without fuel). */
export function roomSurvival(s: Pick<GameState, 'rooms' | 'fuel'>, id: RoomId): number {
  const tier = roomTier(s, id);
  if (!tier) return 0;
  const pts = tierRule(id, tier).survival;
  return id === 'generator' && !generatorFuelled(s) ? pts * BUNKER.unfuelledShare : pts;
}

export interface SurvivalBreakdown {
  rooms: number;
  deep: number;
  events: number;
  /** Capped total, 0–100. */
  total: number;
}

export function survivalBreakdown(s: Pick<GameState, 'rooms' | 'fuel' | 'maxDepth' | 'survivalBonus'>): SurvivalBreakdown {
  const rooms = ROOMS.reduce((sum, r) => sum + roomSurvival(s, r.id), 0);
  const deep = (s.maxDepth >= BUNKER.deepBonusDepth ? BUNKER.deepBonus : 0) + (s.maxDepth >= BUNKER.bedrockBonusDepth ? BUNKER.bedrockBonus : 0);
  const events = s.survivalBonus;
  const total = Math.max(0, Math.min(BUNKER.maxRating, Math.round(rooms + deep + events)));
  return { rooms, deep, events, total };
}

/** The survival rating, 0–100 (%). */
export const survival = (s: Pick<GameState, 'rooms' | 'fuel' | 'maxDepth' | 'survivalBonus'>) => survivalBreakdown(s).total;

export type VerdictId = (typeof VERDICTS)[number]['id'];

export const verdict = (rating: number): VerdictId => VERDICTS.find((v) => rating >= v.min)!.id;

export interface Suggestion {
  room: RoomId;
  tier: RoomTier;
  gain: number;
  rule: TierRule;
  affordable: boolean;
}

/**
 * What to build next: among rooms that aren't locked, the best survival gain
 * per dollar that you can afford now; otherwise the cheapest next step.
 */
export function suggestNext(s: BunkerView): Suggestion | null {
  const options: Suggestion[] = [];
  for (const r of ROOMS) {
    if (roomLock(s, r.id)) continue;
    const next = nextTier(s, r.id);
    if (!next) continue;
    const cur = roomTier(s, r.id);
    const gain = next.rule.survival - (cur ? tierRule(r.id, cur as RoomTier).survival : 0);
    options.push({ room: r.id, tier: next.tier, gain, rule: next.rule, affordable: canPay(s, next.rule) });
  }
  if (!options.length) return null;
  // Gold is scarce: price it at today's start price so luxury rooms compare fairly.
  const price = (o: Suggestion) => o.rule.cash + o.rule.gold * ECONOMY.goldPrice;
  const affordable = options.filter((o) => o.affordable);
  if (affordable.length) return affordable.sort((a, b) => b.gain / Math.max(1, price(b)) - a.gain / Math.max(1, price(a)))[0]!;
  return options.sort((a, b) => price(a) - price(b))[0]!;
}

/** Beds in the bunk room; you take one yourself, guests take the rest. */
export const beds = (s: Pick<GameState, 'rooms'>) => BEDS[roomTier(s, 'bunks')];
export const freeBeds = (s: Pick<GameState, 'rooms' | 'guests'>) => Math.max(0, beds(s) - 1 - s.guests);

/** Pantry shelves (food room) left for another peach stock-up. */
export const freeShelves = (s: Pick<GameState, 'rooms' | 'pantry'>) => Math.max(0, PANTRY[roomTier(s, 'food')] - s.pantry);
