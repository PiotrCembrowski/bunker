import { describe, expect, it } from 'vitest';
import {
  FINDS,
  GRID,
  tileHp,
  LAYER_RULES,
  canDig,
  clockText,
  damageStage,
  generateTiles,
  getTile,
  isReachable,
  layerAt,
  minutesLeft,
  newGame,
  step,
  tileIndex,
  tileView,
  digTargets,
  type Effect,
  type FindId,
  type GameState,
  type Tile,
  type ToolId,
} from './index';

const SEED = 12345;

/** A game with every find removed, so tests control loot explicitly. */
function blankGame(seed = SEED): GameState {
  const s = newGame(seed);
  return { ...s, tiles: s.tiles.map((t) => ({ ...t, find: null, amount: 0, water: false })) };
}

function withTile(s: GameState, x: number, y: number, patch: Partial<Tile>): GameState {
  const tiles = s.tiles.slice();
  tiles[tileIndex(x, y)] = { ...tiles[tileIndex(x, y)]!, ...patch };
  return { ...s, tiles };
}

function withTool(s: GameState, tool: ToolId): GameState {
  return step(s, { type: 'devGrant', tool }).state;
}

/** Tap until the tile breaks; returns the final state and all effects. */
function digOut(s: GameState, x: number, y: number) {
  const effects: Effect[] = [];
  for (let i = 0; i < 100; i++) {
    const r = step(s, { type: 'dig', x, y });
    s = r.state;
    effects.push(...r.effects);
    if (r.effects.some((e) => e.type === 'blocked') || getTile(s, x, y)!.state !== 'solid') break;
  }
  return { state: s, effects };
}

/** Open a straight shaft down column x to row `to` (exclusive), ignoring HP. */
function openShaft(s: GameState, x: number, to: number): GameState {
  for (let y = 0; y < to; y++) s = withTile(s, x, y, { state: 'dug', hp: 0 });
  return s;
}

describe('grid', () => {
  it('has 9 columns and ~70 rows with the brief layers by depth', () => {
    expect(GRID.cols).toBe(9);
    expect(GRID.rows).toBe(70);
    expect(layerAt(0).id).toBe('topsoil');
    expect(layerAt(2).id).toBe('topsoil');
    expect(layerAt(3).id).toBe('clay');
    expect(layerAt(9).id).toBe('clay');
    expect(layerAt(10).id).toBe('rock');
    expect(layerAt(24).id).toBe('rock');
    expect(layerAt(25).id).toBe('deepRock');
    expect(layerAt(49).id).toBe('deepRock');
    expect(layerAt(50).id).toBe('bedrock');
    expect(layerAt(69).id).toBe('bedrock');
  });

  it('sets tile HP from hardness (4 × hardness²), except bedrock (10 rig taps)', () => {
    const s = newGame(SEED);
    for (const l of LAYER_RULES) {
      const t = getTile(s, 0, l.from)!;
      expect(t.maxHp).toBe(l.id === 'bedrock' ? 100 : tileHp(l.hardness));
      expect(t.hp).toBe(t.maxHp);
    }
  });

  it('is deterministic per seed and differs between seeds', () => {
    expect(generateTiles(7)).toEqual(generateTiles(7));
    expect(generateTiles(7)).not.toEqual(generateTiles(8));
  });

  it("puts finds in each layer's share of tiles, each from its own layer table", () => {
    const tiles: Record<string, number> = {};
    const finds: Record<string, number> = {};
    for (let seed = 1; seed <= 40; seed++) {
      const s = newGame(seed);
      s.tiles.forEach((t, i) => {
        const layer = layerAt(Math.floor(i / GRID.cols));
        if (t.find) expect(FINDS[t.find].layer).toBe(layer.id);
        tiles[layer.id] = (tiles[layer.id] ?? 0) + 1;
        if (t.find) finds[layer.id] = (finds[layer.id] ?? 0) + 1;
      });
    }
    for (const l of LAYER_RULES) expect((finds[l.id] ?? 0) / tiles[l.id]!).toBeCloseTo(l.findChance, 1);
  });

  it('weights loot toward common finds', () => {
    const counts: Partial<Record<FindId, number>> = {};
    for (let seed = 1; seed <= 60; seed++)
      for (const t of newGame(seed).tiles) if (t.find) counts[t.find] = (counts[t.find] ?? 0) + 1;
    expect(counts.coins!).toBeGreaterThan(counts.jewellery! * 3);
    expect(counts.fossil!).toBeGreaterThan(counts.chest! * 4);
    expect(counts.nugget!).toBeGreaterThan(counts.vein!);
  });

  it('gives nuggets 1–2 gold and veins 3', () => {
    for (let seed = 1; seed <= 20; seed++)
      for (const t of newGame(seed).tiles) {
        if (t.find === 'nugget') expect([1, 2]).toContain(t.amount);
        if (t.find === 'vein') expect(t.amount).toBe(3);
      }
  });

  it('only floods clay tiles', () => {
    for (let seed = 1; seed <= 10; seed++)
      newGame(seed).tiles.forEach((t, i) => {
        if (t.water) expect(layerAt(Math.floor(i / GRID.cols)).id).toBe('clay');
      });
  });
});

describe('reachability', () => {
  it('row 0 is always diggable, deeper rows need an open neighbour', () => {
    const s = blankGame();
    for (let x = 0; x < GRID.cols; x++) expect(canDig(s, x, 0)).toBe(true);
    expect(canDig(s, 4, 1)).toBe(false);
    const opened = withTile(s, 4, 0, { state: 'dug', hp: 0 });
    expect(canDig(opened, 4, 1)).toBe(true);
    expect(canDig(opened, 3, 0)).toBe(true);
    expect(canDig(opened, 3, 1)).toBe(false); // diagonal doesn't count
  });

  it('flooded tiles do not open their neighbours; oil pockets do', () => {
    let s = openShaft(blankGame(), 4, 4);
    s = withTile(s, 4, 4, { state: 'flooded', hp: 0 });
    expect(isReachable(s, 4, 5)).toBe(false);
    s = withTile(s, 4, 4, { state: 'oil', hp: 0 });
    expect(isReachable(s, 4, 5)).toBe(true);
  });

  it('derives tile views', () => {
    let s = blankGame();
    expect(tileView(s, 0, 0)).toBe('canDig');
    expect(tileView(s, 0, 5)).toBe('solid');
    s = withTile(s, 0, 0, { hp: 3 });
    expect(tileView(s, 0, 0)).toBe('cracked');
    s = withTile(s, 0, 0, { hp: 1 });
    expect(tileView(s, 0, 0)).toBe('breaking');
    expect(damageStage(getTile(s, 0, 0)!)).toBe(2);
  });
});

describe('digging', () => {
  it('the shovel breaks topsoil in 2 taps and clay in 8', () => {
    let s = blankGame();
    let r = step(s, { type: 'dig', x: 4, y: 0 });
    expect(r.effects).toEqual([{ type: 'tileHit', x: 4, y: 0, layer: 'topsoil', view: 'cracked', primary: true }]);
    r = step(r.state, { type: 'dig', x: 4, y: 0 });
    expect(r.effects[0]).toMatchObject({ type: 'tileBroken', result: 'dug' });
    expect(getTile(r.state, 4, 0)!.state).toBe('dug');

    s = openShaft(blankGame(), 4, 3);
    const out = digOut(s, 4, 3);
    expect(out.effects.filter((e) => e.type === 'tileHit')).toHaveLength(7); // clay: 16 HP, shovel 2
    expect(out.effects.filter((e) => e.type === 'tileBroken')).toHaveLength(1);
  });

  it('shows cracked, then breaking, on the way down', () => {
    const s = openShaft(blankGame(), 4, 10); // rock: 64 HP, shovel 2; breaking at 40% (25.6 HP)
    const out = digOut(s, 4, 10);
    const views = out.effects.flatMap((e) => (e.type === 'tileHit' ? [e.view] : []));
    expect(views).toHaveLength(31);
    expect(views.slice(0, 19).every((v) => v === 'cracked')).toBe(true);
    expect(views.slice(19).every((v) => v === 'breaking')).toBe(true);
  });

  it('better tools hit harder', () => {
    const s = openShaft(blankGame(), 4, 10);
    const taps = (tool: ToolId) => digOut(withTool(s, tool), 4, 10).effects.length - 1;
    // Rock is 64 HP.
    expect(taps('shovel')).toBe(32);
    expect(taps('pickaxe')).toBe(16);
    expect(taps('jackhammer')).toBe(11);
  });

  it('refuses tiles that are not next to the shaft, and does not change state', () => {
    const s = blankGame();
    const r = step(s, { type: 'dig', x: 4, y: 5 });
    expect(r.state).toBe(s);
    expect(r.effects).toEqual([{ type: 'blocked', x: 4, y: 5, reason: 'notAdjacent' }]);
    expect(step(s, { type: 'dig', x: 99, y: 0 }).effects[0]).toMatchObject({ reason: 'outOfBounds' });
  });

  it('only the drilling rig breaks bedrock', () => {
    let s = openShaft(blankGame(), 4, 50);
    for (const tool of ['shovel', 'pickaxe', 'jackhammer', 'excavator'] as const) {
      const r = step(withTool(s, tool), { type: 'dig', x: 4, y: 50 });
      expect(r.effects).toEqual([{ type: 'blocked', x: 4, y: 50, reason: 'needsRig' }]);
    }
    s = withTool(s, 'rig');
    expect(digOut(s, 4, 50).effects.filter((e) => e.type === 'tileHit')).toHaveLength(9); // 100 HP, 10 a tap
  });

  it('the excavator also hits up to 2 neighbouring tiles', () => {
    const s = withTool(openShaft(blankGame(), 4, 3), 'excavator');
    const r = step(s, { type: 'dig', x: 4, y: 3 });
    const hit = r.effects.filter((e) => e.type === 'tileHit' || e.type === 'tileBroken');
    expect(hit).toHaveLength(3);
    expect(hit.map((e) => [e.x, e.y])).toEqual([
      [4, 3],
      [4, 4],
      [3, 3],
    ]);
    expect(hit[0]).toMatchObject({ primary: true });
    expect(hit[1]).toMatchObject({ primary: false });
    expect(digTargets(s, 4, 3)).toHaveLength(3);
  });

  it('breaking a tile awards its find: items to the bag, gold to the stash', () => {
    let s = withTile(blankGame(), 2, 0, { find: 'jewellery' });
    s = withTile(s, 3, 0, { find: 'coins' });
    let out = digOut(s, 2, 0);
    expect(out.effects.at(-1)).toEqual({ type: 'find', x: 2, y: 0, find: 'jewellery', rarity: 'rare', value: 120, gold: 0 });
    out = digOut(out.state, 3, 0);
    expect(out.state.bag).toEqual({ jewellery: 1, coins: 1 });
    expect(getTile(out.state, 2, 0)!.find).toBeNull();
    expect(out.state.lastFind).toMatchObject({ find: 'coins' });
    expect(out.state.stats.findsFound).toBe(2);

    s = withTool(openShaft(blankGame(), 4, 30), 'jackhammer');
    s = withTile(s, 4, 30, { find: 'vein', amount: 3 });
    out = digOut(s, 4, 30);
    expect(out.state.gold).toBe(3);
    expect(out.state.bag).toEqual({});
    expect(out.state.stats.goldFound).toBe(3);
  });

  it('epic and legendary treasures count as treasures', () => {
    let s = openShaft(blankGame(), 4, 12);
    s = withTile(s, 4, 12, { find: 'chest' });
    expect(digOut(withTool(s, 'jackhammer'), 4, 12).state.stats.treasuresFound).toBe(1);
  });

  it('groundwater floods the tile until it is pumped out', () => {
    let s = withTile(openShaft(blankGame(), 4, 5), 4, 5, { water: true });
    const out = digOut(s, 4, 5);
    expect(out.effects.find((e) => e.type === 'tileBroken')).toMatchObject({ result: 'flooded' });
    s = out.state;
    expect(step(s, { type: 'dig', x: 4, y: 5 }).effects).toEqual([{ type: 'blocked', x: 4, y: 5, reason: 'needsPump' }]);
    expect(canDig(s, 4, 6)).toBe(false);
    s = step(s, { type: 'devGrant', pump: true }).state;
    const r = step(s, { type: 'dig', x: 4, y: 5 });
    expect(r.effects).toEqual([{ type: 'drained', x: 4, y: 5 }]);
    expect(getTile(r.state, 4, 5)!.state).toBe('dug');
    expect(canDig(r.state, 4, 6)).toBe(true);
  });

  it('oil pockets become oil tiles', () => {
    let s = withTool(openShaft(blankGame(), 4, 55), 'rig');
    s = withTile(s, 4, 55, { find: 'oil' });
    const out = digOut(s, 4, 55);
    expect(getTile(out.state, 4, 55)!.state).toBe('oil');
    expect(out.effects.at(-1)).toMatchObject({ type: 'find', find: 'oil' });
    expect(out.state.bag).toEqual({});
  });

  it('tracks depth and the digger', () => {
    const s = openShaft(blankGame(), 4, 3);
    const out = digOut(s, 4, 3);
    expect(out.state.maxDepth).toBe(4);
    expect(out.state.digger).toEqual({ x: 4, y: 3 });
    expect(out.effects).toContainEqual({ type: 'newDepth', depth: 4, layer: 'clay' });
    expect(out.state.stats.tilesDug).toBe(1);
  });

  it('never mutates the previous state', () => {
    const s = blankGame();
    const before = JSON.stringify(s);
    digOut(s, 4, 0);
    expect(JSON.stringify(s)).toBe(before);
  });
});

describe('clock', () => {
  it('starts at 15:00 to midnight and loses half a minute a day', () => {
    const s = newGame(1);
    expect(minutesLeft(s)).toBe(15);
    expect(clockText(minutesLeft(s))).toBe('15:00');
    expect(minutesLeft({ ...s, day: 25 })).toBe(3);
    expect(clockText(2.5)).toBe('2:30');
    expect(minutesLeft({ ...s, day: 31 })).toBe(0);
  });
});
