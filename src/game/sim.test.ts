import { describe, expect, it } from 'vitest';
import { simulateRun, type SimResult } from './sim';

/** Node's process, typed locally (the app's tsconfig has no Node types). */
const proc = (globalThis as unknown as { process: { env: Record<string, string | undefined>; stdout: { write(s: string): void } } }).process;

/** Set BALANCE=1 to print the full table: BALANCE=1 npx vitest run src/game/sim.test.ts */
const report = !!proc.env.BALANCE;

function batch(taps: number, seeds: number[]): SimResult[] {
  return seeds.map((seed) => simulateRun(seed, { tapsPerSecond: taps }));
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

function summary(taps: number, r: SimResult[]): string {
  const min = (k: keyof SimResult) => Math.min(...r.map((x) => x[k] as number));
  const max = (k: keyof SimResult) => Math.max(...r.map((x) => x[k] as number));
  const med = (k: keyof SimResult) => median(r.map((x) => x[k] as number));
  const verdicts = r.reduce<Record<string, number>>((a, x) => ((a[x.verdict] = (a[x.verdict] ?? 0) + 1), a), {});
  return (
    `${taps} taps/s: rating ${min('rating')}–${max('rating')} (median ${med('rating')}), days ${min('days')}–${max('days')}, ` +
    `active ${(med('activeSeconds') / 60).toFixed(1)} min, depth ${med('depth')} m, rooms ${med('rooms')}, cash earned $${med('cashEarned')}, ` +
    `gold ${med('goldFound')}, tools ${[...new Set(r.map((x) => x.tools))].join('/')}, derricks ${med('derricks')}, ${JSON.stringify(verdicts)}\n` +
    `    rating 30/60/85/100 on day ${[0, 1, 2, 3].map((i) => median(r.map((x) => x.ratingDays[i] || 99))).join('/')}, ` +
    `depth on day 5/10/20 ${[0, 1, 2].map((i) => median(r.map((x) => x.depthAt[i] ?? 0))).join('/')} m, dug out by day ${median(r.map((x) => x.dugOutDay || 99))}`
  );
}

describe('balance (headless bot)', () => {
  it('a full run lasts about 45 minutes and ratings spread across the verdicts', () => {
    const seeds = report ? Array.from({ length: 24 }, (_, i) => 1000 + i * 77) : [11, 22, 33, 44];
    const rates = report ? [1.2, 2, 3, 4.5] : [1.2, 3];
    const out = new Map<number, SimResult[]>();
    for (const taps of rates) out.set(taps, batch(taps, seeds));
    // Vitest swallows console output here; stdout gets through.
    if (report) proc.stdout.write('\n' + [...out].map(([t, r]) => summary(t, r)).join('\n') + '\n\n');

    // Runs end on the radio-shifted midnight: 24–34 days of ~90 s.
    for (const r of [...out.values()].flat()) {
      expect(r.days).toBeGreaterThanOrEqual(24);
      expect(r.days).toBeLessThanOrEqual(34);
    }
    // A relaxed player gets by; a keen one lands in cosy territory, but royalty takes work.
    const slow = median(out.get(1.2)!.map((r) => r.rating));
    const keen = median(out.get(3)!.map((r) => r.rating));
    expect(slow).toBeGreaterThanOrEqual(30);
    expect(keen).toBeGreaterThanOrEqual(60);
    expect(keen).toBeLessThan(95);
    // Digging harder pays.
    expect(keen).toBeGreaterThan(slow);
  }, 300_000);
});
