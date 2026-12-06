import { usePrefs } from '../store/prefs';
import type { Effect } from '../game/types';

export type SoundId = 'dig' | 'crack' | 'break' | 'find' | 'sell' | 'buy' | 'equip' | 'build' | 'radio' | 'rumble' | 'morning' | 'siren' | 'blocked' | 'splash';

/** Sound hooks: no-op for now. Swap the body for real audio later. */
export function playSound(id: SoundId): void {
  if (!usePrefs.getState().sound) return;
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('sfxlog')) console.debug('[sfx]', id);
}

/** Map game effects to sounds. */
export function soundForEffect(e: Effect): SoundId | null {
  switch (e.type) {
    case 'tileHit':
      return e.primary ? (e.view === 'breaking' ? 'crack' : 'dig') : null;
    case 'tileBroken':
      return e.primary ? (e.result === 'flooded' ? 'splash' : 'break') : null;
    case 'find':
      return 'find';
    case 'blocked':
      return 'blocked';
    case 'drained':
      return 'splash';
    case 'sold':
      return 'sell';
    case 'bought':
      return 'buy';
    case 'equipped':
      return 'equip';
    case 'built':
    case 'derrickBuilt':
      return 'build';
    case 'event':
      return 'radio';
    case 'caveIn':
      return 'rumble';
    case 'flooded':
      return 'splash';
    case 'newDay':
      return 'morning';
    case 'midnight':
      return 'siren';
    case 'denied':
      return 'blocked';
    default:
      return null;
  }
}
