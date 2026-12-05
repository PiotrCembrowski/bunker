import type { Effect } from '../game/types';

type Listener = (e: Effect) => void;
const listeners = new Set<Listener>();

/** One-off game events (tile hit, find, …) for the world, UI and sound. */
export const effectBus = {
  on(fn: Listener): () => void {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  emit(effects: readonly Effect[]): void {
    for (const e of effects) for (const fn of listeners) fn(e);
  },
};
