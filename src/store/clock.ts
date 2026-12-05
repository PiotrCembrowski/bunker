import { dispatch, getGame } from './gameStore';
import { clockPaused } from './uiStore';

/**
 * Drives the game clock: dispatches `tick` four times a second with the real
 * time since the last tick, but only while the dig site is in view, no dialog
 * is open and the tab is visible. Long gaps (sleep, background) are dropped.
 */
const TICK_MS = 250;
const MAX_STEP_S = 0.5;

export const clockControl = {
  /** Dev speed-up. */
  speed: 1,
};

export function startClock(): () => void {
  let last = performance.now();
  const id = window.setInterval(() => {
    const now = performance.now();
    const dt = Math.min(MAX_STEP_S, (now - last) / 1000);
    last = now;
    if (document.hidden || clockPaused() || getGame().phase !== 'playing') return;
    dispatch({ type: 'tick', dt: dt * clockControl.speed });
  }, TICK_MS);
  return () => clearInterval(id);
}
