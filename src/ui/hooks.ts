import { useSyncExternalStore } from 'react';
import { breakpoint } from './tokens';
import { iconCache } from '../engine/iconCache';
import { usePrefs } from '../store/prefs';

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = matchMedia(query);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => matchMedia(query).matches,
  );
}

export const useDesktop = () => useMediaQuery(`(min-width: ${breakpoint.desktop}px) and (min-height: 640px)`);

/** Data URL of a cached 3D icon; re-renders once it has been drawn. */
export function useIcon(key: string, size = 128): string | undefined {
  return useSyncExternalStore(
    (cb) => iconCache.subscribe(key, size, cb),
    () => iconCache.get(key, size),
  );
}

/** System reduced-motion setting, or the in-game toggle. */
export function useReducedMotion(): boolean {
  const system = useMediaQuery('(prefers-reduced-motion: reduce)');
  const pref = usePrefs((p) => p.reduceMotion);
  return system || pref;
}
