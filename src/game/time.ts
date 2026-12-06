import { CLOCK, EVENTS, OIL } from './config';
import { rollMarket } from './economy';
import { triggerEvent } from './events';
import { inBounds, tileIndex } from './grid';
import { rngFor } from './rng';
import { minutesLeft } from './state';
import type { Effect, GameState, StepResult } from './types';

/** When today's event fires (null: a quiet day). Deterministic per seed and day. */
export function scheduleEvent(seed: number, day: number): number | null {
  if (day < EVENTS.firstDay) return null;
  const r = rngFor(seed, day, 0x5c4e);
  if (r() >= EVENTS.chance) return null;
  const [a, b] = EVENTS.window;
  return a + r() * (b - a);
}

/**
 * A new morning: tomorrow's prices, derricks pump, the generator burns its
 * barrel (or goes without), and today's event is scheduled.
 */
export function newDay(s: GameState): StepResult {
  const day = s.day + 1;
  const pumped = s.derricks.length * OIL.perDay;
  let oil = s.oil + pumped;
  let burned = 0;
  let fuel = false;
  if (s.rooms.generator && oil >= OIL.generatorBurn) {
    oil -= OIL.generatorBurn;
    burned = OIL.generatorBurn;
    fuel = true;
  }
  const state: GameState = {
    ...s,
    day,
    oil,
    fuel,
    market: rollMarket(s.market, s.seed, day),
    eventAt: scheduleEvent(s.seed, day),
    stats: { ...s.stats, oilPumped: s.stats.oilPumped + pumped },
  };
  return { state, effects: [{ type: 'newDay', day, pumped, burned, fuel }] };
}

/**
 * Advance the clock by `dt` real seconds of active play. Days roll over every
 * `CLOCK.secondsPerDay`; today's event stops the clock until it is answered;
 * at 0:00 the run ends.
 */
export function tick(state: GameState, dt: number): StepResult {
  if (state.phase !== 'playing' || state.event || dt <= 0) return { state, effects: [] };
  let s = state;
  let remaining = dt / CLOCK.secondsPerDay;
  const effects: Effect[] = [];
  while (remaining > 0) {
    const target = s.dayProgress + remaining;
    // Day progress at which the clock reads 0:00 (midnight wins over the day rolling over).
    const midnight = (CLOCK.startMinutes - s.clockOffset) / CLOCK.minutesPerDay - (s.day - 1);
    if (midnight <= Math.min(target, 1) && (s.eventAt === null || midnight <= s.eventAt)) {
      s = { ...s, dayProgress: Math.max(s.dayProgress, midnight), phase: 'ended', event: null };
      return { state: s, effects: [...effects, { type: 'midnight' }] };
    }
    if (s.eventAt !== null && target >= s.eventAt) {
      const at = Math.max(s.dayProgress, s.eventAt);
      remaining -= at - s.dayProgress;
      const r = triggerEvent({ ...s, dayProgress: at });
      s = r.state;
      effects.push(...r.effects);
    } else if (target >= 1) {
      remaining -= 1 - s.dayProgress;
      const r = newDay({ ...s, dayProgress: 0 });
      s = r.state;
      effects.push(...r.effects);
    } else {
      s = { ...s, dayProgress: target };
      remaining = 0;
    }
    if (minutesLeft(s) <= 0) return { state: { ...s, phase: 'ended', event: null }, effects: [...effects, { type: 'midnight' }] };
    if (s.event) break;
  }
  return { state: s, effects };
}

/** Put a derrick on an oil pocket: it pumps a barrel every morning. */
export function buildDerrick(s: GameState, x: number, y: number): StepResult {
  if (!inBounds(x, y) || s.tiles[tileIndex(x, y)]!.state !== 'oil') return { state: s, effects: [{ type: 'denied', reason: 'notOil' }] };
  if (s.derricks.some((d) => d.x === x && d.y === y)) return { state: s, effects: [{ type: 'denied', reason: 'owned' }] };
  if (s.cash < OIL.derrickPrice) return { state: s, effects: [{ type: 'denied', reason: 'cash' }] };
  return {
    state: { ...s, cash: s.cash - OIL.derrickPrice, derricks: [...s.derricks, { x, y }] },
    effects: [{ type: 'derrickBuilt', x, y }],
  };
}

/** 0 = day, 0.5 = dusk, 1 = night: dusk creeps in over the last six minutes. */
export function nightBlend(minutes: number): number {
  if (minutes >= 6) return 0;
  return Math.min(0.85, ((6 - minutes) / 6) * 0.85);
}

