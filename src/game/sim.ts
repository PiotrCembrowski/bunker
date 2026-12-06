/**
 * Headless bot for balance checks: plays a whole run through `step`, the way
 * a reasonable player would (dig toward the best loot, sell finds, upgrade
 * tools, follow the "Build next" hint, keep the generator fuelled, take cheap
 * event options). `tapsPerSecond` is how fast the player digs while the clock
 * runs; shopping and building happen while the clock is paused.
 */
import { CLOCK, FINDS, GRID, OIL, PUMP, TOOLS, type FindId } from './config';
import { suggestNext, survival, verdict, builtCount, type VerdictId } from './bunker';
import { eventChoices } from './events';
import { canDig, getTile, tileIndex } from './grid';
import { goldBuyPrice, nextTool } from './economy';
import { minutesLeft, newGame } from './state';
import { step } from './step';
import type { Action, GameState } from './types';

export interface SimOpts {
  tapsPerSecond: number;
  /** Seconds of real time per tick (smaller is more precise, slower). */
  tickSeconds?: number;
  /**
   * Plan for the drilling rig: save for every tool in order (keeping the rig's
   * gold), and only build rooms once the rig is bought or the end is close.
   */
  goForRig?: boolean;
}

export interface SimResult {
  seed: number;
  rating: number;
  verdict: VerdictId;
  /** Day the sirens went off. */
  days: number;
  /** Real seconds of active (clock-running) play. */
  activeSeconds: number;
  depth: number;
  rooms: number;
  tools: string;
  cashEarned: number;
  goldFound: number;
  derricks: number;
  /** Day each rating threshold (30, 60, 85, 100) was first reached, or 0. */
  ratingDays: [number, number, number, number];
  /** Depth at the end of days 5, 10, 20. */
  depthAt: [number, number, number];
  /** Day the last diggable tile above bedrock was dug, or 0. */
  dugOutDay: number;
  /** Day the drilling rig was bought, or 0. */
  rigDay: number;
}

/** In-game days until midnight (the radio moves it, so it isn't just 30 − day). */
const daysLeft = (s: GameState) => minutesLeft(s) / CLOCK.minutesPerDay;

function act(s: GameState, a: Action): GameState {
  return step(s, a).state;
}

/** Deepest reachable tile the tool can break, nearest the shaft. */
function pickTarget(s: GameState): { x: number; y: number } | null {
  let best: { x: number; y: number; score: number } | null = null;
  const rig = TOOLS.find((t) => t.id === s.tools.equipped)!.breaksBedrock;
  for (let y = 0; y < GRID.rows; y++) {
    if (y >= 50 && !rig) break;
    for (let x = 0; x < GRID.cols; x++) {
      const t = getTile(s, x, y)!;
      if (t.state === 'flooded' && s.tools.pump) {
        const score = y * 10 - Math.abs(x - GRID.shaftCol) + 5;
        if (!best || score > best.score) best = { x, y, score };
        continue;
      }
      if (t.state !== 'solid' || !canDig(s, x, y)) continue;
      const score = y * 10 - Math.abs(x - GRID.shaftCol);
      if (!best || score > best.score) best = { x, y, score };
    }
  }
  return best;
}

/** The next tile takes a dozen taps or more with the tool in hand. */
function slowDigging(s: GameState): boolean {
  const t = pickTarget(s);
  if (!t) return false;
  const tool = TOOLS.find((x) => x.id === s.tools.equipped)!;
  return getTile(s, t.x, t.y)!.hp / tool.damage >= 12;
}

/** Saving up for the rig: buy the next tool, selling spare gold (above what the rig needs) to get there. */
function saveForTools(s: GameState): GameState {
  const tool = nextTool(s)!;
  if (s.cash >= tool.price && s.gold >= tool.goldPrice) return act(s, { type: 'buyTool', tool: tool.id });
  const keep = TOOLS.find((t) => t.id === 'rig')!.goldPrice;
  // Short of gold but not of cash: Mo sells it, at a markup.
  const missing = tool.goldPrice - s.gold;
  if (missing > 0 && s.cash >= tool.price + missing * goldBuyPrice(s)) return act(s, { type: 'buyGold', amount: missing });
  const spare = s.gold - keep;
  if (spare > 0 && s.cash + spare * s.market.gold >= tool.price) {
    return act(s, { type: 'sellGold', amount: Math.min(spare, Math.ceil((tool.price - s.cash) / s.market.gold)) });
  }
  return s;
}

/** Everything a player does with the clock stopped: sell, buy, build. */
function shop(s: GameState, o: SimOpts): GameState {
  // Sell every find (keep gold: the fancy rooms and the rig want it).
  for (const id of Object.keys(s.bag) as FindId[]) if ((s.bag[id] ?? 0) > 0 && !FINDS[id].gold) s = act(s, { type: 'sell', find: id, count: s.bag[id] });

  for (let guard = 0; guard < 40; guard++) {
    const before = s;
    // Flooded tiles in the way: buy the pump.
    if (!s.tools.pump && s.cash >= PUMP.price && s.tiles.some((t) => t.state === 'flooded')) s = act(s, { type: 'buyPump' });
    // Tools first while they are cheap relative to income.
    const tool = nextTool(s);
    if (o.goForRig && tool && daysLeft(s) > 4) {
      s = saveForTools(s);
      if (s.rooms.generator && s.oil < OIL.generatorBurn && s.cash >= s.market.oil * 2) s = act(s, { type: 'buyOil' });
      if (s === before) break;
      continue;
    }
    const sug = suggestNext(s);
    const toolFirst = tool && (tool.tier <= 3 || (sug && !sug.affordable));
    // Save for the next tool early on, or once the digging gets slow, rather than buy cheap rooms;
    // in the last ten days, spend.
    const saving = tool && tool.goldPrice === 0 && s.cash < tool.price && daysLeft(s) > 10 && (s.day <= 8 || slowDigging(s));
    if (tool && toolFirst && s.cash >= tool.price && s.gold >= tool.goldPrice) s = act(s, { type: 'buyTool', tool: tool.id });
    else if (sug?.affordable && !saving) s = act(s, { type: 'build', room: sug.room });
    else if (tool && s.cash >= tool.price && s.gold >= tool.goldPrice) s = act(s, { type: 'buyTool', tool: tool.id });
    // Gold to cash when it is the only thing between us and a cash-only build.
    else if (sug && sug.rule.gold === 0 && s.gold > 0 && s.cash + s.gold * s.market.gold >= sug.rule.cash) {
      const need = Math.ceil((sug.rule.cash - s.cash) / s.market.gold);
      s = act(s, { type: 'sellGold', amount: Math.min(s.gold, need) });
    }
    // Generator: keep a barrel for tomorrow morning.
    if (s.rooms.generator && s.oil < OIL.generatorBurn && s.cash >= s.market.oil * 2) s = act(s, { type: 'buyOil' });
    // Derricks on oil pockets once we're comfortable.
    const oil = s.tiles.findIndex((t, i) => t.state === 'oil' && !s.derricks.some((d) => tileIndex(d.x, d.y) === i));
    if (oil >= 0 && s.cash >= OIL.derrickPrice * 2) s = act(s, { type: 'buildDerrick', x: oil % GRID.cols, y: Math.floor(oil / GRID.cols) });
    if (s === before) break;
  }
  return s;
}

function answerEvent(s: GameState, o: SimOpts): GameState {
  const [a] = eventChoices(s);
  const e = s.event!;
  // Cheap good options are taken; selling gold on a spike only when rich in it
  // (and never the rig's gold while saving for it).
  const keep = o.goForRig && !s.tools.owned.includes('rig') ? 60 : 20;
  const takeFirst = a.enabled && (e.id !== 'goldSpike' || s.gold > keep);
  return act(s, { type: 'resolveEvent', choice: takeFirst ? 0 : 1 });
}

export function simulateRun(seed: number, o: SimOpts): SimResult {
  const dt = o.tickSeconds ?? 0.5;
  let s = newGame(seed);
  let active = 0;
  let taps = 0;
  const ratingDays: [number, number, number, number] = [0, 0, 0, 0];
  const depthAt: [number, number, number] = [0, 0, 0];
  let dugOutDay = 0;
  let rigDay = 0;
  const limit = CLOCK.secondsPerDay * (CLOCK.days + 10);
  while (s.phase === 'playing' && active < limit) {
    if (s.event) {
      s = answerEvent(s, o);
      continue;
    }
    taps += o.tapsPerSecond * dt;
    let broke = false;
    while (taps >= 1) {
      taps -= 1;
      const target = pickTarget(s);
      if (!target) break;
      const dug = s.stats.tilesDug;
      s = act(s, { type: 'dig', x: target.x, y: target.y });
      if (s.stats.tilesDug !== dug) broke = true;
    }
    if (broke || active % 30 < dt) s = shop(s, o);
    if (!rigDay && s.tools.owned.includes('rig')) rigDay = s.day;
    const day = s.day;
    s = act(s, { type: 'tick', dt });
    active += dt;
    const r = survival(s);
    [30, 60, 85, 100].forEach((th, i) => {
      if (!ratingDays[i] && r >= th) ratingDays[i] = s.day;
    });
    if (s.day !== day) [5, 10, 20].forEach((d, i) => d === day && (depthAt[i] = s.maxDepth));
    if (!dugOutDay && !pickTarget(s)) dugOutDay = s.day;
  }
  const rating = survival(s);
  return {
    seed,
    rating,
    verdict: verdict(rating),
    days: s.day,
    activeSeconds: active,
    depth: s.maxDepth,
    rooms: builtCount(s),
    tools: s.tools.equipped,
    cashEarned: s.stats.cashEarned,
    goldFound: s.stats.goldFound,
    derricks: s.derricks.length,
    ratingDays,
    depthAt,
    dugOutDay,
    rigDay,
  };
}
