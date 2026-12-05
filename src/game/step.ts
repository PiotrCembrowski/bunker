import { dig } from './dig';
import { newGame } from './state';
import type { Action, GameState, StepResult } from './types';

/** The single entry point for game rules: pure, deterministic. */
export function step(state: GameState, action: Action): StepResult {
  switch (action.type) {
    case 'dig':
      if (state.phase !== 'playing') return { state, effects: [] };
      return dig(state, action.x, action.y);
    case 'newGame':
      return { state: newGame(action.seed), effects: [] };
    case 'devGrant': {
      const tools = { ...state.tools };
      if (action.tool) {
        tools.equipped = action.tool;
        if (!tools.owned.includes(action.tool)) tools.owned = [...tools.owned, action.tool];
      }
      if (action.pump !== undefined) tools.pump = action.pump;
      return {
        state: {
          ...state,
          cash: state.cash + (action.cash ?? 0),
          gold: state.gold + (action.gold ?? 0),
          tools,
        },
        effects: [],
      };
    }
  }
}
