import { describe, expect, it } from 'vitest';
import { ROOMS, builtCount, buildBlocker, newGame, roomTier, step, suggestNext, survival, survivalBreakdown, verdict, type Action, type GameState } from './index';

const SEED = 99;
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
const rich = () => ({ ...newGame(SEED), cash: 1_000_000, gold: 1_000 });

describe('building', () => {
  it('the airlock must come first', () => {
    const s = rich();
    expect(buildBlocker(s, 'bunks')).toBe('airlock');
    expect(run(s, { type: 'build', room: 'bunks' }).effects[0]).toMatchObject({ type: 'denied', reason: 'airlock' });
    const { state, effects } = run(s, { type: 'build', room: 'airlock' });
    expect(state.rooms.airlock).toBe(1);
    expect(state.cash).toBe(s.cash - 400);
    expect(effects[0]).toEqual({ type: 'built', room: 'airlock', tier: 1, cost: 400, goldCost: 0 });
    expect(buildBlocker(state, 'bunks')).toBeNull();
  });

  it('upgrades one tier at a time with the brief’s bunk prices, up to tier 3', () => {
    let s = run(rich(), { type: 'build', room: 'airlock' }).state;
    const cash0 = s.cash;
    const gold0 = s.gold;
    s = run(s, { type: 'build', room: 'bunks' }, { type: 'build', room: 'bunks' }, { type: 'build', room: 'bunks' }).state;
    expect(roomTier(s, 'bunks')).toBe(3);
    expect(cash0 - s.cash).toBe(600 + 1200 + 6800);
    expect(gold0 - s.gold).toBe(4);
    expect(run(s, { type: 'build', room: 'bunks' }).effects[0]).toMatchObject({ reason: 'maxTier' });
  });

  it('comms needs 25 m of depth; luxury rooms cost gold', () => {
    let s = run(rich(), { type: 'build', room: 'airlock' }).state;
    expect(buildBlocker(s, 'comms')).toBe('depth');
    s = { ...s, maxDepth: 25 };
    expect(buildBlocker(s, 'comms')).toBeNull();
    const poor = { ...s, gold: 49 };
    expect(buildBlocker(poor, 'toilet')).toBe('gold');
    const { state } = run(s, { type: 'build', room: 'toilet' });
    expect(state.gold).toBe(s.gold - 50);
    expect(state.cash).toBe(s.cash);
  });

  it('denies what you cannot afford', () => {
    const s = { ...newGame(SEED), cash: 399 };
    expect(run(s, { type: 'build', room: 'airlock' }).effects[0]).toMatchObject({ reason: 'cash' });
  });
});

describe('survival rating', () => {
  it('sums rooms per tier, halves an unfuelled generator and adds the deep bonus', () => {
    let s = run(rich(), { type: 'build', room: 'airlock' }, { type: 'build', room: 'bunks' }, { type: 'build', room: 'air' }).state;
    const pts = (id: string) => ROOMS.find((r) => r.id === id)!.tiers[0].survival;
    const base = pts('airlock') + pts('bunks') + pts('air');
    expect(survival(s)).toBe(base);
    s = run(s, { type: 'build', room: 'generator' }).state;
    expect(survival({ ...s, fuel: false })).toBe(base + Math.round(pts('generator') / 2));
    expect(survival({ ...s, fuel: true })).toBe(base + pts('generator'));
    expect(survivalBreakdown({ ...s, fuel: true, maxDepth: 25 }).deep).toBe(5);
    expect(survivalBreakdown({ ...s, fuel: true, maxDepth: 54 }).deep).toBe(5);
    expect(survivalBreakdown({ ...s, fuel: true, maxDepth: 55 }).deep).toBe(20);
  });

  it('caps at 100% with everything high-tech plus guests and peaches', () => {
    const s = rich();
    const rooms = Object.fromEntries(ROOMS.map((r) => [r.id, 3])) as GameState['rooms'];
    const all = survival({ ...s, rooms, fuel: true, maxDepth: 30 });
    // High-tech rooms alone are royalty, but not quite 100%.
    expect(all).toBeGreaterThanOrEqual(85);
    expect(all).toBeLessThan(100);
    expect(survival({ ...s, rooms, fuel: true, maxDepth: 30, survivalBonus: 24 })).toBe(100);
    // Drilling through bedrock gets there too.
    expect(survival({ ...s, rooms, fuel: true, maxDepth: 60 })).toBe(100);
    expect(builtCount({ rooms })).toBe(12);
  });

  it('verdict bands', () => {
    expect(verdict(0)).toBe('optimistic');
    expect(verdict(29)).toBe('optimistic');
    expect(verdict(30)).toBe('gettingBy');
    expect(verdict(59)).toBe('gettingBy');
    expect(verdict(60)).toBe('cosy');
    expect(verdict(84)).toBe('cosy');
    expect(verdict(85)).toBe('royalty');
  });
});

describe('suggestions', () => {
  it('suggests the airlock first, then good value', () => {
    const s = { ...newGame(SEED), cash: 5000 };
    expect(suggestNext(s)?.room).toBe('airlock');
    const t = run(s, { type: 'build', room: 'airlock' }).state;
    const next = suggestNext(t)!;
    expect(next.affordable).toBe(true);
    expect(next.room).not.toBe('airlock');
  });

  it('falls back to the cheapest step when nothing is affordable', () => {
    const s = { ...newGame(SEED), cash: 10 };
    expect(suggestNext(s)).toMatchObject({ room: 'airlock', affordable: false });
  });
});
