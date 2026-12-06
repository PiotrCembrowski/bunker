import { describe, expect, it } from 'vitest';
import {
  CLOCK,
  EVENTS,
  GRID,
  OIL,
  ROOMS,
  eventChoices,
  minutesLeft,
  newGame,
  scheduleEvent,
  step,
  survival,
  tileIndex,
  triggerEvent,
  type Action,
  type EventId,
  type GameState,
} from './index';

const SEED = 31337;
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
/** A run with today's events switched off, for clock tests. */
const quiet = (s = newGame(SEED)): GameState => ({ ...s, eventAt: null });
const DAY = CLOCK.secondsPerDay;

function withDug(s: GameState, cells: [number, number][]): GameState {
  const tiles = s.tiles.slice();
  for (const [x, y] of cells) tiles[tileIndex(x, y)] = { ...tiles[tileIndex(x, y)]!, state: 'dug' };
  return { ...s, tiles };
}

/** Force a specific event, as if it fired today. */
function withEvent(s: GameState, id: EventId): GameState {
  for (let day = 2; day < 400; day++) {
    const r = triggerEvent({ ...s, day, lastEvent: null });
    if (r.state.event?.id === id) return { ...r.state, day: s.day };
  }
  throw new Error(`no seed day gives ${id}`);
}

describe('clock', () => {
  it('a day lasts 90 seconds and moves the clock half a minute', () => {
    let s = quiet();
    expect(minutesLeft(s)).toBe(15);
    s = run(s, { type: 'tick', dt: DAY / 2 }).state;
    expect(s.day).toBe(1);
    expect(minutesLeft(s)).toBeCloseTo(14.75);
    const r = run({ ...s, eventAt: null }, { type: 'tick', dt: DAY / 2 });
    expect(r.state.day).toBe(2);
    expect(r.effects.find((e) => e.type === 'newDay')).toBeTruthy();
  });

  it('rolls the market each morning', () => {
    const s = run(quiet(), { type: 'tick', dt: DAY }).state;
    expect(s.market).not.toEqual(newGame(SEED).market);
  });

  it('ends at midnight after 30 days', () => {
    let s = quiet();
    let ended = false;
    for (let i = 0; i < (CLOCK.days + 20) * 4 && !ended; i++) {
      // Answer any event with the free choice so time keeps moving.
      if (s.event) s = run(s, { type: 'resolveEvent', choice: 1 }).state;
      const r = run(s, { type: 'tick', dt: DAY / 4 });
      s = r.state;
      ended = r.effects.some((e) => e.type === 'midnight');
    }
    expect(ended).toBe(true);
    expect(s.phase).toBe('ended');
    expect(s.day).toBeLessThanOrEqual(CLOCK.days + 3);
    expect(s.day).toBeGreaterThan(CLOCK.days - 6);
    expect(minutesLeft(s)).toBeLessThanOrEqual(0);
    expect(run(s, { type: 'tick', dt: 10 }).state).toBe(s);
  });

  it('schedules about one event a day, never on day 1, deterministically', () => {
    expect(scheduleEvent(SEED, 1)).toBeNull();
    let n = 0;
    for (let d = 2; d < 102; d++) {
      const at = scheduleEvent(SEED, d);
      expect(at).toBe(scheduleEvent(SEED, d));
      if (at !== null) {
        n++;
        expect(at).toBeGreaterThanOrEqual(EVENTS.window[0]);
        expect(at).toBeLessThanOrEqual(EVENTS.window[1]);
      }
    }
    expect(n).toBeGreaterThan(70);
  });

  it('an event stops the clock until answered, and never repeats twice in a row', () => {
    let s: GameState = { ...newGame(SEED), day: 5, dayProgress: 0, eventAt: 0.3 };
    s = withDug(s, [[4, 0], [4, 1], [4, 2]]);
    const r = run(s, { type: 'tick', dt: DAY });
    expect(r.state.event).not.toBeNull();
    expect(r.state.dayProgress).toBeCloseTo(0.3);
    expect(run(r.state, { type: 'tick', dt: 30 }).state).toBe(r.state);
    const id = r.state.event!.id;
    const after = run(r.state, { type: 'resolveEvent', choice: 1 }).state;
    expect(after.lastEvent).toBe(id);
    for (let day = 2; day < 60; day++) expect(triggerEvent({ ...after, day }).state.event?.id).not.toBe(id);
  });
});

describe('oil and the generator', () => {
  it('the generator burns a barrel each morning, or runs at half without', () => {
    let s = run({ ...quiet(), cash: 10_000 }, { type: 'build', room: 'airlock' }, { type: 'build', room: 'generator' }).state;
    expect(s.fuel).toBe(false);
    const half = survival(s);
    s = run(s, { type: 'buyOil', amount: 2 }).state;
    // Buying oil refuels straight away.
    expect(s.fuel).toBe(true);
    expect(s.oil).toBe(1);
    const pts = (id: string) => ROOMS.find((r) => r.id === id)!.tiers[0].survival;
    expect(half).toBe(Math.round(pts('airlock') + pts('generator') / 2));
    expect(survival(s)).toBe(pts('airlock') + pts('generator'));
    s = run({ ...s, eventAt: null }, { type: 'tick', dt: DAY }).state;
    expect(s.oil).toBe(0);
    expect(s.fuel).toBe(true);
    s = run({ ...s, eventAt: null }, { type: 'tick', dt: DAY }).state;
    expect(s.fuel).toBe(false);
  });

  it('derricks only go on oil pockets, cost $8,000 and pump every morning', () => {
    let s = { ...quiet(), cash: 20_000 };
    expect(run(s, { type: 'buildDerrick', x: 0, y: 0 }).effects[0]).toMatchObject({ reason: 'notOil' });
    const i = tileIndex(2, GRID.rows - 2);
    const tiles = s.tiles.slice();
    tiles[i] = { ...tiles[i]!, state: 'oil' };
    s = { ...s, tiles };
    s = run(s, { type: 'buildDerrick', x: 2, y: GRID.rows - 2 }).state;
    expect(s.cash).toBe(20_000 - OIL.derrickPrice);
    expect(run(s, { type: 'buildDerrick', x: 2, y: GRID.rows - 2 }).effects[0]).toMatchObject({ reason: 'owned' });
    s = run({ ...s, eventAt: null }, { type: 'tick', dt: DAY }).state;
    expect(s.oil).toBe(1);
    expect(s.stats.oilPumped).toBe(1);
  });
});

describe('events', () => {
  const base = () => withDug({ ...newGame(SEED), cash: 1000, gold: 3 }, [[4, 0], [4, 1], [4, 2], [4, 3], [4, 4]]);

  it('radio: the clock jumps a minute; peaches cost $200 for +3%', () => {
    const s = withEvent(base(), 'radio');
    expect(Math.abs(s.event!.shift)).toBe(EVENTS.radio.clock);
    expect(s.clockOffset).toBe(s.event!.shift);
    // Tins need pantry shelves: one per food-room tier.
    expect(eventChoices(s)[0]).toEqual({ enabled: false, reason: 'noShelf' });
    const stocked = { ...s, rooms: { ...s.rooms, airlock: 1 as const, food: 1 as const } };
    const r = run(stocked, { type: 'resolveEvent', choice: 0 }).state;
    expect(r.cash).toBe(s.cash - 200);
    expect(r.survivalBonus).toBe(3);
    expect(r.pantry).toBe(1);
    expect(eventChoices({ ...stocked, cash: 10 })[0]).toEqual({ enabled: false, reason: 'cash' });
    expect(eventChoices({ ...r, event: s.event })[0]).toEqual({ enabled: false, reason: 'noShelf' });
    expect(eventChoices({ ...r, event: s.event, rooms: { ...r.rooms, food: 2 } })[0].enabled).toBe(true);
  });

  it('neighbour: needs a free bed; gives +5% and a gift', () => {
    const s = withEvent(base(), 'neighbour');
    expect(eventChoices(s)[0].enabled).toBe(false);
    const withBunks = { ...s, rooms: { airlock: 1 as const, bunks: 1 as const } };
    const r = run(withBunks, { type: 'resolveEvent', choice: 0 }).state;
    expect(r.guests).toBe(1);
    expect(r.survivalBonus).toBe(5);
    expect(r.cash).toBe(s.cash + EVENTS.neighbour.gift);
  });

  it('cave-in: pay $300, or 2–4 dug tiles fill back in', () => {
    const s = withEvent(base(), 'caveIn');
    const n = s.event!.tiles.length;
    expect(n).toBeGreaterThanOrEqual(2);
    expect(n).toBeLessThanOrEqual(4);
    const shored = run(s, { type: 'resolveEvent', choice: 0 }).state;
    expect(shored.cash).toBe(s.cash - 300);
    const fell = run(s, { type: 'resolveEvent', choice: 1 });
    for (const c of s.event!.tiles) expect(fell.state.tiles[tileIndex(c.x, c.y)]!.state).toBe('solid');
    expect(fell.effects.some((e) => e.type === 'caveIn')).toBe(true);
  });

  it('flood: bail for $150 (free with a pump), or tiles flood', () => {
    const s = withEvent(base(), 'flood');
    expect(run(s, { type: 'resolveEvent', choice: 0 }).state.cash).toBe(s.cash - 150);
    const pumped = { ...s, tools: { ...s.tools, pump: true } };
    expect(run(pumped, { type: 'resolveEvent', choice: 0 }).state.cash).toBe(s.cash);
    const wet = run(s, { type: 'resolveEvent', choice: 1 }).state;
    for (const c of s.event!.tiles) expect(wet.tiles[tileIndex(c.x, c.y)]!.state).toBe('flooded');
  });

  it('gold spike: +20% today; sell now or hold', () => {
    const b = base();
    const s = withEvent(b, 'goldSpike');
    expect(s.market.gold).toBe(Math.round(b.market.gold * 1.2));
    const sold = run(s, { type: 'resolveEvent', choice: 0 }).state;
    expect(sold.gold).toBe(0);
    expect(sold.cash).toBe(s.cash + 3 * s.market.gold);
  });
});

describe('midnight on the last day', () => {
  it('ends on day 30 rather than rolling over to day 31', () => {
    let s: GameState = { ...newGame(7), day: 30, dayProgress: 0.98, eventAt: null };
    const r = step(s, { type: 'tick', dt: 10 });
    s = r.state;
    expect(s.phase).toBe('ended');
    expect(s.day).toBe(30);
    expect(r.effects.some((e) => e.type === 'newDay')).toBe(false);
  });
});
