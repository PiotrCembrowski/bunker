/**
 * Seeded xorshift32 identical to the reference renderer (lastshelter-models.js),
 * so ported models jitter exactly like the design renders.
 * Module-level state on purpose: builders reseed with `srand` where the reference does.
 */
let seed = 1;

export function srand(s: number): void {
  seed = s >>> 0 || 1;
}

export function rnd(): number {
  seed ^= seed << 13;
  seed ^= seed >>> 17;
  seed ^= seed << 5;
  return ((seed >>> 0) % 100000) / 100000;
}

/** Random float in [a, b). */
export const rr = (a: number, b: number): number => a + (b - a) * rnd();
