import { create } from 'zustand';
import { KEYS, readKey, writeKey } from './storage';

/** Player preferences, saved on their own key. */
export interface Prefs {
  sound: boolean;
  /** Reduce motion even if the system doesn't ask for it. */
  reduceMotion: boolean;
  set(p: Partial<Omit<Prefs, 'set'>>): void;
}

type Saved = Partial<Pick<Prefs, 'sound' | 'reduceMotion'>>;

function loadPrefs(): Saved {
  try {
    const p = JSON.parse(readKey(KEYS.prefs) ?? '{}') as Saved;
    return { sound: typeof p.sound === 'boolean' ? p.sound : undefined, reduceMotion: typeof p.reduceMotion === 'boolean' ? p.reduceMotion : undefined };
  } catch {
    return {};
  }
}

const saved = loadPrefs();

export const usePrefs = create<Prefs>()((set) => ({
  sound: saved.sound ?? true,
  reduceMotion: saved.reduceMotion ?? false,
  set: (p) => {
    set(p);
    const { sound, reduceMotion } = usePrefs.getState();
    writeKey(KEYS.prefs, JSON.stringify({ sound, reduceMotion }));
  },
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
