import { create } from 'zustand';
import { newGame, newSeed, parseSave, serialize, step, type Action, type GameState } from '../game';
import { KEYS, readKey, writeKey } from './storage';
import { effectBus } from './effects';

export interface GameStore {
  state: GameState;
  dispatch(action: Action): void;
}

const params = new URLSearchParams(location.search);

/**
 * `?seed=` always starts that seed fresh; otherwise the saved run continues.
 * `?play` skips the title, so a finished save gives way to a new run there.
 */
function initialState(): GameState {
  const p = params.get('seed');
  if (p && Number.isFinite(Number(p))) return newGame(Number(p));
  const saved = parseSave(readKey(KEYS.save));
  if (saved && !(saved.phase === 'ended' && params.has('play'))) return saved;
  return newGame(newSeed());
}

/**
 * The single game store. Every change goes through the pure `step` reducer;
 * its effects go out on the effect bus after the state is set.
 * The run is saved to localStorage (see `installSaving`).
 */
export const useGame = create<GameStore>()((set, get) => ({
  state: initialState(),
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

const SAVE_DELAY_MS = 1500;

/**
 * Save the run a moment after it changes (the clock ticks four times a
 * second, so writes are batched) and straight away when the page is hidden
 * or closed. Returns an uninstall function.
 */
export function installSaving(): () => void {
  let timer = 0;
  let saved = useGame.getState().state;
  const flush = () => {
    clearTimeout(timer);
    timer = 0;
    const s = useGame.getState().state;
    if (s === saved) return;
    saved = s;
    writeKey(KEYS.save, serialize(s));
  };
  const off = useGame.subscribe(() => {
    if (!timer) timer = window.setTimeout(flush, SAVE_DELAY_MS);
  });
  const onHide = () => document.visibilityState === 'hidden' && flush();
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', flush);
  // A brand-new run is saved too, so Continue survives a reload straight away.
  writeKey(KEYS.save, serialize(saved));
  return () => {
    flush();
    off();
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', flush);
  };
}
