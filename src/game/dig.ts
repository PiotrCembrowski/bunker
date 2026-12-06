import { FINDS, POPUP_RARITIES, TOOLS, type ToolRule } from './config';
import { NEIGHBOURS, depthOfRow, getTile, inBounds, isReachable, layerAt, tileIndex, tileView } from './grid';
import type { Effect, GameState, StepResult, Tile } from './types';

export const toolRule = (id: GameState['tools']['equipped']): ToolRule => TOOLS.find((t) => t.id === id) ?? TOOLS[0]!;

/** Whether the equipped tool can damage this row's layer at all. */
export const toolCanBreak = (tool: ToolRule, row: number) => !layerAt(row).rigOnly || tool.breaksBedrock;

/**
 * One tap on (x, y) with the equipped tool. Returns the new state plus effects
 * for the world and UI. Never mutates `state`.
 */
export function dig(state: GameState, x: number, y: number): StepResult {
  const effects: Effect[] = [];
  const t = getTile(state, x, y);
  if (!t) return { state, effects: [{ type: 'blocked', x, y, reason: 'outOfBounds' }] };

  if (t.state === 'flooded') {
    if (!state.tools.pump) return { state, effects: [{ type: 'blocked', x, y, reason: 'needsPump' }] };
    const tiles = state.tiles.slice();
    tiles[tileIndex(x, y)] = { ...t, state: 'dug' };
    return { state: { ...state, tiles }, effects: [{ type: 'drained', x, y }] };
  }
  if (t.state !== 'solid') return { state, effects: [{ type: 'blocked', x, y, reason: 'alreadyDug' }] };
  if (!isReachable(state, x, y)) return { state, effects: [{ type: 'blocked', x, y, reason: 'notAdjacent' }] };

  const tool = toolRule(state.tools.equipped);
  if (!toolCanBreak(tool, y)) return { state, effects: [{ type: 'blocked', x, y, reason: 'needsRig' }] };

  const draft: GameState = {
    ...state,
    tiles: state.tiles.slice(),
    bag: { ...state.bag },
    stats: { ...state.stats },
  };

  const targets = [{ x, y, primary: true }];
  for (const d of NEIGHBOURS) {
    if (targets.length > tool.spread) break;
    const nx = x + d.x;
    const ny = y + d.y;
    const n = getTile(state, nx, ny);
    if (n && n.state === 'solid' && toolCanBreak(tool, ny)) targets.push({ x: nx, y: ny, primary: false });
  }

  for (const target of targets) hit(draft, target.x, target.y, tool.damage, target.primary, effects);
  return { state: draft, effects };
}

function hit(s: GameState, x: number, y: number, damage: number, primary: boolean, effects: Effect[]) {
  const i = tileIndex(x, y);
  const t = s.tiles[i]!;
  const layer = layerAt(y).id;
  const hp = Math.max(0, t.hp - damage);
  if (hp > 0) {
    s.tiles[i] = { ...t, hp };
    effects.push({ type: 'tileHit', x, y, layer, view: tileView(s, x, y), primary });
    return;
  }
  const isOil = t.find === 'oil';
  const result: Tile['state'] = isOil ? 'oil' : t.water ? 'flooded' : 'dug';
  s.tiles[i] = { ...t, hp: 0, state: result, find: null };
  s.stats.tilesDug++;
  if (primary || !s.digger) s.digger = { x, y };
  effects.push({ type: 'tileBroken', x, y, layer, result, primary });

  const depth = depthOfRow(y);
  if (depth > s.maxDepth) {
    s.maxDepth = depth;
    effects.push({ type: 'newDepth', depth, layer });
  }

  if (t.find) {
    const rule = FINDS[t.find];
    const gold = rule.gold ? t.amount : 0;
    s.stats.findsFound++;
    if (POPUP_RARITIES.includes(rule.rarity) && !rule.gold && !rule.oil) s.stats.treasuresFound++;
    if (gold) {
      s.gold += gold;
      s.stats.goldFound += gold;
    } else if (!rule.oil) {
      s.bag[t.find] = (s.bag[t.find] ?? 0) + 1;
    }
    s.lastFind = { find: t.find, x, y, amount: gold };
    effects.push({ type: 'find', x, y, find: t.find, rarity: rule.rarity, value: rule.value, gold });
  }
}

/** Every tile a tap on (x, y) would hit with the equipped tool (for previews). */
export function digTargets(state: GameState, x: number, y: number): { x: number; y: number }[] {
  const tool = toolRule(state.tools.equipped);
  const out = [{ x, y }];
  for (const d of NEIGHBOURS) {
    if (out.length > tool.spread) break;
    const nx = x + d.x;
    const ny = y + d.y;
    if (inBounds(nx, ny) && getTile(state, nx, ny)?.state === 'solid' && toolCanBreak(tool, ny)) out.push({ x: nx, y: ny });
  }
  return out;
}
