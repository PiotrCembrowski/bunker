import { create } from 'zustand';

/** Player preferences (saved with the game in milestone 6). */
export interface Prefs {
  sound: boolean;
  /** Reduce motion even if the system doesn't ask for it. */
  reduceMotion: boolean;
  set(p: Partial<Omit<Prefs, 'set'>>): void;
}

export const usePrefs = create<Prefs>()((set) => ({
  sound: true,
  reduceMotion: false,
  set: (p) => set(p),
}));

const mq = () => matchMedia('(prefers-reduced-motion: reduce)');

/** System setting or the in-game toggle. */
export const prefersReducedMotion = () => usePrefs.getState().reduceMotion || mq().matches;

/** Call `cb` whenever the effective reduced-motion setting may have changed. */
export function onMotionChange(cb: () => void): () => void {
  const m = mq();
  m.addEventListener('change', cb);
  const off = usePrefs.subscribe((s, p) => s.reduceMotion !== p.reduceMotion && cb());
  return () => {
    m.removeEventListener('change', cb);
    off();
  };
}
