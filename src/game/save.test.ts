import { describe, expect, it } from 'vitest';
import { GRID, MIGRATIONS, SAVE_VERSION, layerAt, newGame, parseSave, serialize, step, tileHp } from '.';

describe('save', () => {
  it('round-trips a game in progress', () => {
    let s = newGame(99);
    s = step(s, { type: 'dig', x: 4, y: 0 }).state;
    s = step(s, { type: 'tick', dt: 30 }).state;
    expect(parseSave(serialize(s))).toEqual(s);
  });

  it('rejects missing, corrupt and future saves', () => {
    expect(parseSave(null)).toBeNull();
    expect(parseSave('{not json')).toBeNull();
    expect(parseSave(JSON.stringify({ v: SAVE_VERSION + 1, state: newGame(1) }))).toBeNull();
    expect(parseSave(JSON.stringify({ v: SAVE_VERSION, state: { ...newGame(1), tiles: [] } }))).toBeNull();
  });

  it('fills fields a save is missing from a fresh game', () => {
    const s = newGame(5) as unknown as Record<string, unknown>;
    delete s.derricks;
    delete s.guests;
    const loaded = parseSave(JSON.stringify({ v: SAVE_VERSION, state: s }))!;
    expect(loaded.derricks).toEqual([]);
    expect(loaded.guests).toBe(0);
  });

  it('v1 saves get the new tile HP, keeping how damaged each tile was, and an empty pantry', () => {
    const fresh = newGame(5);
    const v1 = { ...fresh, tiles: fresh.tiles.map((t, i) => (i === 0 ? { ...t, maxHp: 4, hp: 2 } : i === 40 * GRID.cols ? { ...t, maxHp: 16, hp: 4 } : t)) } as Record<string, unknown>;
    delete v1.pantry;
    const loaded = parseSave(JSON.stringify({ v: 1, state: v1 }))!;
    expect(loaded.pantry).toBe(0);
    expect(loaded.tiles[0]).toMatchObject({ maxHp: 4, hp: 2 });
    expect(loaded.tiles[40 * GRID.cols]).toMatchObject({ maxHp: tileHp(layerAt(40).hardness), hp: Math.round(tileHp(layerAt(40).hardness) / 4) });
  });

  it('v2 saves get 100 HP bedrock and the richer finds on tiles nobody has touched', () => {
    const fresh = newGame(9);
    const bed = 55 * GRID.cols;
    const rock = 12 * GRID.cols;
    // As main had it: bedrock at 4 × 10², no finds in the rock row, one rock tile already chipped.
    const v2tiles = fresh.tiles.map((t, i) => {
      if (Math.floor(i / GRID.cols) === 55) return { ...t, maxHp: 400, hp: i === bed ? 200 : 400 };
      if (Math.floor(i / GRID.cols) === 12) return { ...t, find: null, amount: 0, hp: i === rock ? 10 : t.maxHp };
      return t;
    });
    const loaded = parseSave(JSON.stringify({ v: 2, state: { ...fresh, tiles: v2tiles } }))!;
    expect(loaded.tiles[bed]).toMatchObject({ maxHp: 100, hp: 50 });
    expect(loaded.tiles[bed + 1]).toMatchObject({ maxHp: 100, hp: 100 });
    // The chipped tile keeps what it had; the untouched ones match a new game.
    expect(loaded.tiles[rock]!.find).toBeNull();
    for (let x = 1; x < GRID.cols; x++) expect(loaded.tiles[rock + x]!.find).toBe(fresh.tiles[rock + x]!.find);
  });

  it('runs migrations from older versions', () => {
    MIGRATIONS[0] = (s) => ({ ...s, cash: 1234 });
    const loaded = parseSave(JSON.stringify({ v: 0, state: newGame(5) }))!;
    delete MIGRATIONS[0];
    expect(loaded.cash).toBe(1234);
    expect(loaded.version).toBe(SAVE_VERSION);
  });
});
