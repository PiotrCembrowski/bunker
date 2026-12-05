import { useSyncExternalStore } from 'react';
import { breakpoint } from './tokens';
import { iconCache } from '../engine/iconCache';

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

export const useReducedMotion = () => useMediaQuery('(prefers-reduced-motion: reduce)');
