import { describe, expect, it } from 'vitest';
import {
  ECONOMY,
  FINDS,
  PUMP,
  TOOLS,
  bagValue,
  findPrice,
  goldBuyPrice,
  newGame,
  nextTool,
  rollMarket,
  step,
  toolStatus,
  type Action,
  type GameState,
} from './index';

const SEED = 777;
const run = (s: GameState, ...actions: Action[]) => {
  let state = s;
  const effects = [];
  for (const a of actions) {
    const r = step(state, a);
    state = r.state;
    effects.push(...r.effects);
  }
  return { state, effects };
};
const rich = (s = newGame(SEED)) => run(s, { type: 'devGrant', cash: 200_000, gold: 100 }).state;

describe('selling', () => {
  it('sells one find at base value × market modifier', () => {
    let s = newGame(SEED);
    s = { ...s, bag: { coins: 3 }, market: { ...s.market, finds: 1.1 } };
    const { state, effects } = run(s, { type: 'sell', find: 'coins' });
    expect(state.bag.coins).toBe(2);
    expect(state.cash).toBe(s.cash + Math.round(FINDS.coins.value * 1.1));
    expect(state.stats.cashEarned).toBe(Math.round(FINDS.coins.value * 1.1));
    expect(effects[0]).toMatchObject({ type: 'sold', finds: 1 });
  });

  it('removes the bag entry when the last one is sold, and denies empty sells', () => {
    let s = newGame(SEED);
    s = { ...s, bag: { gem: 1 } };
    const a = run(s, { type: 'sell', find: 'gem' });
    expect('gem' in a.state.bag).toBe(false);
    const b = run(a.state, { type: 'sell', find: 'gem' });
    expect(b.state).toBe(a.state);
    expect(b.effects).toEqual([{ type: 'denied', reason: 'nothing' }]);
  });

  it('sells several at once, capped at what you hold', () => {
    const s = { ...newGame(SEED), bag: { caps: 2 } };
    const { state, effects } = run(s, { type: 'sell', find: 'caps', count: 9 });
    expect(state.bag.caps).toBeUndefined();
    expect(effects[0]).toMatchObject({ finds: 2, cash: findPrice(s, 'caps') * 2 });
  });

  it('sells gold and oil at today’s prices', () => {
    const s = { ...newGame(SEED), gold: 3, oil: 2 };
    const g = run(s, { type: 'sellGold', amount: 2 });
    expect(g.state.gold).toBe(1);
    expect(g.state.cash).toBe(s.cash + 2 * ECONOMY.goldPrice);
    const o = run(s, { type: 'sellOil' });
    expect(o.state.oil).toBe(0);
    expect(o.state.cash).toBe(s.cash + 2 * ECONOMY.oilPrice);
  });

  it('sell everything sells finds and gold but keeps oil', () => {
    const s = { ...newGame(SEED), bag: { coins: 2, fossil: 1 }, gold: 2, oil: 4 };
    const expected = bagValue(s);
    expect(expected.finds).toBe(3);
    const { state, effects } = run(s, { type: 'sellAll' });
    expect(state.cash).toBe(s.cash + expected.cash);
    expect(state.bag).toEqual({});
    expect(state.gold).toBe(0);
    expect(state.oil).toBe(4);
    expect(effects[0]).toMatchObject({ type: 'sold', finds: 3, gold: 2 });
    expect(run(state, { type: 'sellAll' }).effects[0]).toMatchObject({ type: 'denied', reason: 'nothing' });
  });
});

describe('buying', () => {
  it('buys oil at market price when you can afford it', () => {
    const s = newGame(SEED);
    const { state } = run(s, { type: 'buyOil', amount: 2 });
    expect(state.oil).toBe(2);
    expect(state.cash).toBe(s.cash - 2 * ECONOMY.oilPrice);
    const broke = { ...s, cash: 10 };
    expect(run(broke, { type: 'buyOil' }).effects[0]).toMatchObject({ type: 'denied', reason: 'cash' });
  });

  it('Mo sells gold at a markup on today’s price', () => {
    const s = newGame(SEED);
    const price = Math.round(ECONOMY.goldPrice * ECONOMY.goldBuyMarkup);
    expect(goldBuyPrice(s)).toBe(price);
    const rich = { ...s, cash: 10_000 };
    const { state, effects } = run(rich, { type: 'buyGold', amount: 3 });
    expect(state.gold).toBe(3);
    expect(state.cash).toBe(10_000 - 3 * price);
    expect(effects[0]).toMatchObject({ type: 'bought', item: 'gold', cost: 3 * price });
    // Buying and selling straight back loses money.
    expect(run(state, { type: 'sellGold' }).state.cash).toBeLessThan(10_000);
    expect(run({ ...s, cash: price - 1 }, { type: 'buyGold' }).effects[0]).toMatchObject({ type: 'denied', reason: 'cash' });
  });

  it('tools are bought in order and auto-equip', () => {
    let s = rich();
    expect(nextTool(s)?.id).toBe('pickaxe');
    expect(toolStatus(s, 'shovel')).toBe('equipped');
    expect(toolStatus(s, 'pickaxe')).toBe('buyable');
    expect(toolStatus(s, 'jackhammer')).toBe('locked');
    expect(run(s, { type: 'buyTool', tool: 'jackhammer' }).effects[0]).toMatchObject({ reason: 'order' });

    const cash = s.cash;
    s = run(s, { type: 'buyTool', tool: 'pickaxe' }).state;
    expect(s.tools.equipped).toBe('pickaxe');
    expect(s.cash).toBe(cash - 900);
    expect(toolStatus(s, 'shovel')).toBe('owned');
    expect(run(s, { type: 'buyTool', tool: 'pickaxe' }).effects[0]).toMatchObject({ reason: 'owned' });
  });

  it('the rig also costs gold', () => {
    let s = rich();
    s = run(s, ...(['pickaxe', 'jackhammer', 'excavator'] as const).map((tool) => ({ type: 'buyTool', tool }) as Action)).state;
    expect(s.tools.owned).toEqual(['shovel', 'pickaxe', 'jackhammer', 'excavator']);
    const poor = { ...s, gold: 39 };
    expect(run(poor, { type: 'buyTool', tool: 'rig' }).effects[0]).toMatchObject({ reason: 'gold' });
    const { state, effects } = run(s, { type: 'buyTool', tool: 'rig' });
    const rig = TOOLS.find((t) => t.id === 'rig')!;
    expect(state.gold).toBe(s.gold - rig.goldPrice);
    expect(state.cash).toBe(s.cash - rig.price);
    expect(effects[0]).toMatchObject({ type: 'bought', tool: 'rig', goldCost: 40 });
    expect(nextTool(state)).toBeNull();
  });

  it('denies a tool you cannot afford', () => {
    const s = newGame(SEED);
    expect(run(s, { type: 'buyTool', tool: 'pickaxe' }).effects[0]).toMatchObject({ reason: 'cash' });
  });

  it('equips only owned tools', () => {
    let s = rich();
    expect(run(s, { type: 'equip', tool: 'pickaxe' }).effects[0]).toMatchObject({ reason: 'notOwned' });
    s = run(s, { type: 'buyTool', tool: 'pickaxe' }, { type: 'equip', tool: 'shovel' }).state;
    expect(s.tools.equipped).toBe('shovel');
  });

  it('buys the pump once', () => {
    const s = rich();
    const a = run(s, { type: 'buyPump' });
    expect(a.state.tools.pump).toBe(true);
    expect(a.state.cash).toBe(s.cash - PUMP.price);
    expect(run(a.state, { type: 'buyPump' }).effects[0]).toMatchObject({ reason: 'owned' });
  });
});

describe('market', () => {
  it('drifts at most ±10% a day and is deterministic', () => {
    const m0 = newGame(SEED).market;
    let m = m0;
    for (let day = 2; day <= 30; day++) {
      const next = rollMarket(m, SEED, day);
      expect(Math.abs(next.gold / m.gold - 1)).toBeLessThanOrEqual(0.1 + 0.005);
      expect(Math.abs(next.oil / m.oil - 1)).toBeLessThanOrEqual(0.1 + 0.02);
      expect(next.finds).toBeGreaterThanOrEqual(ECONOMY.findsMin);
      expect(next.finds).toBeLessThanOrEqual(ECONOMY.findsMax);
      expect(next.gold).toBeGreaterThanOrEqual(ECONOMY.goldPrice * ECONOMY.priceMin);
      expect(next.gold).toBeLessThanOrEqual(ECONOMY.goldPrice * ECONOMY.priceMax);
      expect(rollMarket(m, SEED, day)).toEqual(next);
      m = next;
    }
    expect(m).not.toEqual(m0);
  });
});
