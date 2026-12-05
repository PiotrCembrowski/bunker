/** Seeded randomness for game rules. Deterministic per seed and position. */

/** 32-bit integer hash of any number of integers (murmur-style mixing). */
export function hash(...n: number[]): number {
  let h = 0x811c9dc5;
  for (const v of n) {
    h = Math.imul(h ^ (v | 0), 0x01000193);
    h ^= h >>> 15;
    h = Math.imul(h, 0x2c1b3c6d);
    h ^= h >>> 12;
  }
  h = Math.imul(h ^ (h >>> 16), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
}

/** Mulberry32: small, fast, good enough for loot. Returns [0, 1). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A generator seeded from the run seed plus a position or purpose. */
export const rngFor = (...n: number[]) => mulberry32(hash(...n));

/** Pick from weighted entries with a [0, 1) roll. */
export function weighted<T>(entries: readonly (readonly [T, number])[], roll: number): T {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = roll * total;
  for (const [v, w] of entries) {
    r -= w;
    if (r < 0) return v;
  }
  return entries[entries.length - 1]![0];
}

export function newSeed(): number {
  return (Math.random() * 0x7fffffff) | 0;
}
