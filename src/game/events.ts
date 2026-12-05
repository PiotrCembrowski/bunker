import { EVENTS, GRID, type EventId } from './config';
import { freeBeds, freeShelves } from './bunker';
import { sellGold } from './economy';
import { layerAt, tileIndex } from './grid';
import { rngFor, weighted } from './rng';
import type { ActiveEvent, Cell, DenyReason, Effect, GameState, StepResult } from './types';

const EVENT_IDS = Object.keys(EVENTS.weights) as EventId[];

function dugTiles(s: GameState): Cell[] {
  const out: Cell[] = [];
  s.tiles.forEach((t, i) => {
    if (t.state === 'dug') out.push({ x: i % GRID.cols, y: Math.floor(i / GRID.cols) });
  });
  return out;
}

function pick<T>(list: T[], n: number, r: () => number): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a.slice(0, n);
}

/** Can this event happen in this state at all? */
function eligible(s: GameState, id: EventId): boolean {
  if (id === s.lastEvent) return false;
  if (id === 'caveIn' || id === 'flood') return dugTiles(s).length >= 2;
  return true;
}

/**
 * Today's event fires: pick one (weighted, never the same twice in a row),
 * apply its immediate effect (the radio moves the clock, gold spikes) and
 * wait for the player's choice.
 */
export function triggerEvent(s: GameState): StepResult {
  const r = rngFor(s.seed, s.day, 0xe7e);
  const options = EVENT_IDS.filter((id) => eligible(s, id)).map((id) => [id, EVENTS.weights[id]] as const);
  if (!options.length) return { state: { ...s, eventAt: null }, effects: [] };
  const id = weighted(options, r());
  let tiles: Cell[] = [];
  let state: GameState = { ...s, eventAt: null };
  if (id === 'caveIn' || id === 'flood') {
    const [lo, hi] = EVENTS[id].tiles;
    const n = lo + Math.floor(r() * (hi - lo + 1));
    let pool = dugTiles(s);
    // Groundwater comes through the clay when it can.
    if (id === 'flood') {
      const clay = pool.filter((c) => layerAt(c.y).id === 'clay');
      if (clay.length >= 2) pool = clay;
    }
    tiles = pick(pool, n, r);
  }
  let shift = 0;
  if (id === 'radio') {
    const [lo, hi] = EVENTS.radio.offsetRange;
    const bad = state.clockOffset >= hi ? false : state.clockOffset <= lo ? true : r() < EVENTS.radio.badNews;
    shift = bad ? EVENTS.radio.clock : -EVENTS.radio.clock;
    state = { ...state, clockOffset: state.clockOffset + shift };
  }
  if (id === 'goldSpike') {
    const gold = Math.round(state.market.gold * (1 + EVENTS.goldSpike.rise));
    state = { ...state, market: { ...state.market, gold, goldChange: (1 + state.market.goldChange) * (1 + EVENTS.goldSpike.rise) - 1 } };
  }
  const event: ActiveEvent = { id, day: s.day, tiles, shift };
  return { state: { ...state, event }, effects: [{ type: 'event', id }] };
}

export interface ChoiceState {
  enabled: boolean;
  /** Why it is disabled. */
  reason?: DenyReason;
}

/** Whether each of the two choices can be taken right now. */
export function eventChoices(s: GameState): [ChoiceState, ChoiceState] {
  const e = s.event;
  const yes: ChoiceState = { enabled: true };
  if (!e) return [{ enabled: false, reason: 'noEvent' }, { enabled: false, reason: 'noEvent' }];
  const need = (ok: boolean, reason: DenyReason): ChoiceState => (ok ? yes : { enabled: false, reason });
  switch (e.id) {
    case 'radio':
      return [freeShelves(s) > 0 ? need(s.cash >= EVENTS.radio.peachesCost, 'cash') : { enabled: false, reason: 'noShelf' }, yes];
    case 'neighbour':
      return [need(freeBeds(s) > 0, 'noBed'), yes];
    case 'caveIn':
      return [need(s.cash >= EVENTS.caveIn.shoreCost, 'cash'), yes];
    case 'flood':
      return [need(s.tools.pump || s.cash >= EVENTS.flood.bailCost, 'cash'), yes];
    case 'goldSpike':
      return [need(s.gold > 0, 'nothing'), yes];
  }
}

const addBonus = (s: GameState, n: number): GameState => ({ ...s, survivalBonus: s.survivalBonus + n });

export function resolveEvent(state: GameState, choice: 0 | 1): StepResult {
  const e = state.event;
  if (!e) return { state, effects: [{ type: 'denied', reason: 'noEvent' }] };
  const c = eventChoices(state)[choice];
  if (!c.enabled) return { state, effects: [{ type: 'denied', reason: c.reason ?? 'nothing' }] };

  let s: GameState = { ...state, event: null, lastEvent: e.id, stats: { ...state.stats, eventsSeen: state.stats.eventsSeen + 1 } };
  const effects: Effect[] = [];
  switch (e.id) {
    case 'radio':
      if (choice === 0) s = addBonus({ ...s, pantry: s.pantry + 1, cash: s.cash - EVENTS.radio.peachesCost }, EVENTS.radio.peachesBonus);
      break;
    case 'neighbour':
      if (choice === 0) s = addBonus({ ...s, guests: s.guests + 1, cash: s.cash + EVENTS.neighbour.gift }, EVENTS.neighbour.bonus);
      break;
    case 'caveIn':
      if (choice === 0) s = { ...s, cash: s.cash - EVENTS.caveIn.shoreCost };
      else {
        const tiles = s.tiles.slice();
        for (const c of e.tiles) {
          const i = tileIndex(c.x, c.y);
          const t = tiles[i]!;
          tiles[i] = { ...t, state: 'solid', hp: t.maxHp, find: null, amount: 0, water: false };
        }
        const buried = s.digger && e.tiles.some((c) => c.x === s.digger!.x && c.y === s.digger!.y);
        s = { ...s, tiles, digger: buried ? null : s.digger };
        effects.push({ type: 'caveIn', tiles: e.tiles });
      }
      break;
    case 'flood':
      if (choice === 0) {
        if (!s.tools.pump) s = { ...s, cash: s.cash - EVENTS.flood.bailCost };
      } else {
        const tiles = s.tiles.slice();
        for (const c of e.tiles) {
          const i = tileIndex(c.x, c.y);
          tiles[i] = { ...tiles[i]!, state: 'flooded' };
        }
        s = { ...s, tiles };
        effects.push({ type: 'flooded', tiles: e.tiles });
      }
      break;
    case 'goldSpike':
      if (choice === 0) {
        const r = sellGold(s);
        s = r.state;
        effects.push(...r.effects);
      }
      break;
  }
  return { state: s, effects: [{ type: 'eventResolved', id: e.id, choice }, ...effects] };
}
