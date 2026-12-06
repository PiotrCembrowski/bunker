import { ECONOMY, FINDS, PUMP, TOOLS, type FindId, type ToolId } from './config';
import { rngFor } from './rng';
import type { DenyReason, Effect, GameState, Market, StepResult } from './types';

const deny = (state: GameState, reason: DenyReason): StepResult => ({ state, effects: [{ type: 'denied', reason }] });

/** Mo's offer for one find today. */
export const findPrice = (s: Pick<GameState, 'market'>, find: FindId) => Math.round(FINDS[find].value * s.market.finds);

/** Value of everything "Sell everything" would sell: all finds plus all gold (not oil). */
export function bagValue(s: Pick<GameState, 'bag' | 'gold' | 'market'>): { cash: number; finds: number } {
  let cash = s.gold * s.market.gold;
  let finds = 0;
  for (const [id, n] of Object.entries(s.bag) as [FindId, number][]) {
    cash += findPrice(s, id) * n;
    finds += n;
  }
  return { cash: Math.round(cash), finds };
}

function earn(s: GameState, cash: number, e: Omit<Extract<Effect, { type: 'sold' }>, 'type' | 'cash'>): StepResult {
  return {
    state: { ...s, cash: s.cash + cash, stats: { ...s.stats, cashEarned: s.stats.cashEarned + cash } },
    effects: [{ type: 'sold', cash, ...e }],
  };
}

export function sellFind(state: GameState, find: FindId, count = 1): StepResult {
  const have = state.bag[find] ?? 0;
  const n = Math.min(have, Math.max(1, Math.floor(count)));
  if (!n) return deny(state, 'nothing');
  const bag = { ...state.bag };
  if (have - n > 0) bag[find] = have - n;
  else delete bag[find];
  return earn({ ...state, bag }, findPrice(state, find) * n, { finds: n, gold: 0, oil: 0 });
}

export function sellGold(state: GameState, amount = state.gold): StepResult {
  const n = Math.min(state.gold, Math.max(0, Math.floor(amount)));
  if (!n) return deny(state, 'nothing');
  return earn({ ...state, gold: state.gold - n }, Math.round(n * state.market.gold), { finds: 0, gold: n, oil: 0 });
}

export function sellOil(state: GameState, amount = state.oil): StepResult {
  const n = Math.min(state.oil, Math.max(0, Math.floor(amount)));
  if (!n) return deny(state, 'nothing');
  return earn({ ...state, oil: state.oil - n }, Math.round(n * state.market.oil), { finds: 0, gold: 0, oil: n });
}

/** Every find and all gold. Oil is kept: the generator needs it. */
export function sellAll(state: GameState): StepResult {
  const { cash, finds } = bagValue(state);
  if (!finds && !state.gold) return deny(state, 'nothing');
  return earn({ ...state, bag: {}, gold: 0 }, cash, { finds, gold: state.gold, oil: 0 });
}

/** What Mo charges for one gold bar today. */
export const goldBuyPrice = (s: Pick<GameState, 'market'>) => Math.round(s.market.gold * ECONOMY.goldBuyMarkup);

export function buyGold(state: GameState, amount = 1): StepResult {
  const n = Math.max(1, Math.floor(amount));
  const cost = goldBuyPrice(state) * n;
  if (state.cash < cost) return deny(state, 'cash');
  return {
    state: { ...state, cash: state.cash - cost, gold: state.gold + n },
    effects: [{ type: 'bought', item: 'gold', cost, goldCost: 0 }],
  };
}

export function buyOil(state: GameState, amount = 1): StepResult {
  const n = Math.max(1, Math.floor(amount));
  const cost = Math.round(n * state.market.oil);
  if (state.cash < cost) return deny(state, 'cash');
  return {
    state: { ...state, cash: state.cash - cost, oil: state.oil + n },
    effects: [{ type: 'bought', item: 'oil', cost, goldCost: 0 }],
  };
}

/** The next tool you can buy (tools are bought in order), or null when you own them all. */
export function nextTool(s: Pick<GameState, 'tools'>) {
  return TOOLS.find((t) => !s.tools.owned.includes(t.id)) ?? null;
}

export type ToolStatus = 'equipped' | 'owned' | 'buyable' | 'locked';

export function toolStatus(s: Pick<GameState, 'tools'>, id: ToolId): ToolStatus {
  if (s.tools.equipped === id) return 'equipped';
  if (s.tools.owned.includes(id)) return 'owned';
  return nextTool(s)?.id === id ? 'buyable' : 'locked';
}

export function buyTool(state: GameState, id: ToolId): StepResult {
  const t = TOOLS.find((x) => x.id === id);
  if (!t) return deny(state, 'order');
  if (state.tools.owned.includes(id)) return deny(state, 'owned');
  if (nextTool(state)?.id !== id) return deny(state, 'order');
  if (state.cash < t.price) return deny(state, 'cash');
  if (state.gold < t.goldPrice) return deny(state, 'gold');
  return {
    state: {
      ...state,
      cash: state.cash - t.price,
      gold: state.gold - t.goldPrice,
      tools: { ...state.tools, owned: [...state.tools.owned, id], equipped: id },
    },
    effects: [{ type: 'bought', item: 'tool', tool: id, cost: t.price, goldCost: t.goldPrice }],
  };
}

export function equipTool(state: GameState, id: ToolId): StepResult {
  if (!state.tools.owned.includes(id)) return deny(state, 'notOwned');
  if (state.tools.equipped === id) return { state, effects: [] };
  return { state: { ...state, tools: { ...state.tools, equipped: id } }, effects: [{ type: 'equipped', tool: id }] };
}

export function buyPump(state: GameState): StepResult {
  if (state.tools.pump) return deny(state, 'owned');
  if (state.cash < PUMP.price) return deny(state, 'cash');
  return {
    state: { ...state, cash: state.cash - PUMP.price, tools: { ...state.tools, pump: true } },
    effects: [{ type: 'bought', item: 'pump', cost: PUMP.price, goldCost: 0 }],
  };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/**
 * Tomorrow's market: gold and oil drift ±10%, Mo's mood (find multiplier)
 * drifts a little. Deterministic per seed and day. Called by the day loop.
 */
export function rollMarket(m: Market, seed: number, day: number): Market {
  const r = rngFor(seed, day, 0x3a4c);
  const drift = (k: number) => (r() * 2 - 1) * k;
  const gold = Math.round(clamp(m.gold * (1 + drift(ECONOMY.drift)), ECONOMY.goldPrice * ECONOMY.priceMin, ECONOMY.goldPrice * ECONOMY.priceMax));
  const oil = Math.round(clamp(m.oil * (1 + drift(ECONOMY.drift)), ECONOMY.oilPrice * ECONOMY.priceMin, ECONOMY.oilPrice * ECONOMY.priceMax));
  const finds = Math.round(clamp(m.finds * (1 + drift(ECONOMY.findsDrift)), ECONOMY.findsMin, ECONOMY.findsMax) * 100) / 100;
  return {
    gold,
    oil,
    finds,
    goldChange: gold / m.gold - 1,
    oilChange: oil / m.oil - 1,
    findsChange: finds / m.finds - 1,
  };
}
