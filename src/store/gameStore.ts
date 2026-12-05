import { create } from 'zustand';
import { newGame, newSeed, step, type Action, type GameState } from '../game';
import { effectBus } from './effects';

export interface GameStore {
  state: GameState;
  dispatch(action: Action): void;
}

function initialSeed(): number {
  const p = new URLSearchParams(location.search).get('seed');
  return p && Number.isFinite(Number(p)) ? Number(p) : newSeed();
}

/**
 * The single game store. Every change goes through the pure `step` reducer;
 * its effects go out on the effect bus after the state is set.
 * (Saving to localStorage arrives in milestone 6.)
 */
export const useGame = create<GameStore>()((set, get) => ({
  state: newGame(initialSeed()),
  dispatch(action) {
    const prev = get().state;
    const r = step(prev, action);
    if (r.state !== prev) set({ state: r.state });
    effectBus.emit(r.effects);
  },
}));

export const dispatch = (a: Action) => useGame.getState().dispatch(a);
export const getGame = () => useGame.getState().state;

if (import.meta.env.DEV) (window as unknown as { __game?: typeof useGame }).__game = useGame;

/** Throw away the current run and start a fresh one. */
export function startNewRun(seed: number = newSeed()): void {
  useGame.getState().dispatch({ type: 'newGame', seed });
}
