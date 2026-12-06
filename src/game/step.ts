import { build, refuel } from './bunker';
import { resolveEvent } from './events';
import { buildDerrick, tick } from './time';
import { dig } from './dig';
import { buyGold, buyOil, buyPump, buyTool, equipTool, sellAll, sellFind, sellGold, sellOil } from './economy';
import { newGame } from './state';
import type { Action, GameState, StepResult } from './types';

/** The single entry point for game rules: pure, deterministic. */
export function step(state: GameState, action: Action): StepResult {
  switch (action.type) {
    case 'dig':
      if (state.phase !== 'playing') return { state, effects: [] };
      return dig(state, action.x, action.y);
    case 'sell':
      return sellFind(state, action.find, action.count);
    case 'sellGold':
      return sellGold(state, action.amount);
    case 'sellOil':
      return sellOil(state, action.amount);
    case 'sellAll':
      return sellAll(state);
    case 'buyOil':
      return refuel(buyOil(state, action.amount));
    case 'buyGold':
      return buyGold(state, action.amount);
    case 'buyTool':
      return buyTool(state, action.tool);
    case 'buyPump':
      return buyPump(state);
    case 'equip':
      return equipTool(state, action.tool);
    case 'build':
      return refuel(build(state, action.room));
    case 'tick':
      return tick(state, action.dt);
    case 'buildDerrick':
      return buildDerrick(state, action.x, action.y);
    case 'resolveEvent':
      return resolveEvent(state, action.choice);
    case 'newGame':
      return { state: newGame(action.seed), effects: [] };
    case 'devGrant': {
      const tools = { ...state.tools };
      if (action.tool) {
        tools.equipped = action.tool;
        if (!tools.owned.includes(action.tool)) tools.owned = [...tools.owned, action.tool];
      }
      if (action.pump !== undefined) tools.pump = action.pump;
      return refuel({
        state: {
          ...state,
          cash: state.cash + (action.cash ?? 0),
          gold: state.gold + (action.gold ?? 0),
          oil: state.oil + (action.oil ?? 0),
          rooms: action.rooms ? { ...state.rooms, ...action.rooms } : state.rooms,
          tools,
        },
        effects: [],
      });
    }
  }
}
