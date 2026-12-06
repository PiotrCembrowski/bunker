import { describe, expect, it } from 'vitest';
import { BUNKER, ECONOMY, FINDS, GRID, TOOLS } from './config';
import { newGame } from './state';
import { simulateRun, type SimOpts, type SimResult } from './sim';

/** Node's process, typed locally (the app's tsconfig has no Node types). */
const proc = (globalThis as unknown as { process: { env: Record<string, string | undefined>; stdout: { write(s: string): void } } }).process;

/** Set BALANCE=1 to print the full table: BALANCE=1 npx vitest run src/game/sim.test.ts */
const report = !!proc.env.BALANCE;

function batch(taps: number, seeds: number[], o: Partial<SimOpts> = {}): SimResult[] {
  return seeds.map((seed) => simulateRun(seed, { tapsPerSecond: taps, ...o }));
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

function summary(label: number | string, r: SimResult[]): string {
  const min = (k: keyof SimResult) => Math.min(...r.map((x) => x[k] as number));
  const max = (k: keyof SimResult) => Math.max(...r.map((x) => x[k] as number));
  const med = (k: keyof SimResult) => median(r.map((x) => x[k] as number));
  const verdicts = r.reduce<Record<string, number>>((a, x) => ((a[x.verdict] = (a[x.verdict] ?? 0) + 1), a), {});
  return (
    `${label} taps/s: rating ${min('rating')}–${max('rating')} (median ${med('rating')}), days ${min('days')}–${max('days')}, ` +
    `active ${(med('activeSeconds') / 60).toFixed(1)} min, depth ${med('depth')} m, rooms ${med('rooms')}, cash earned $${med('cashEarned')}, ` +
    `gold ${med('goldFound')}, tools ${[...new Set(r.map((x) => x.tools))].join('/')}, derricks ${med('derricks')}, ${JSON.stringify(verdicts)}\n` +
    `    rating 30/60/85/100 on day ${[0, 1, 2, 3].map((i) => median(r.map((x) => x.ratingDays[i] || 99))).join('/')}, ` +
    `depth on day 5/10/20 ${[0, 1, 2].map((i) => median(r.map((x) => x.depthAt[i] ?? 0))).join('/')} m, dug out by day ${median(r.map((x) => x.dugOutDay || 99))}, ` +
    `rig ${r.filter((x) => x.rigDay).length}/${r.length} (median day ${median(r.map((x) => x.rigDay || 99))})`
  );
}

describe('balance (headless bot)', () => {
  it('a full run lasts about 45 minutes and ratings spread across the verdicts', () => {
    const seeds = report ? Array.from({ length: 24 }, (_, i) => 1000 + i * 77) : [11, 22, 33, 44];
    const rates = report ? [1.2, 2, 3, 4.5] : [1.2, 3];
    const out = new Map<number, SimResult[]>();
    for (const taps of rates) out.set(taps, batch(taps, seeds));
    // Vitest swallows console output here; stdout gets through.
    if (report) {
      const plans = [3, 4.5].map((t) => summary(`${t} (going for the rig)`, batch(t, seeds, { goForRig: true })));
      proc.stdout.write('\n' + [...[...out].map(([t, r]) => summary(t, r)), ...plans].join('\n') + '\n\n');
    }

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

  it('every map holds enough above bedrock to buy all five tools, with room to spare', () => {
    const path = TOOLS.reduce((sum, t) => sum + t.price + t.goldPrice * ECONOMY.goldPrice, 0);
    const totals: number[] = [];
    for (let seed = 1; seed <= 150; seed++) {
      let cash = 0;
      let gold = 0;
      newGame(seed * 7919).tiles.forEach((t, i) => {
        if (!t.find || i >= 50 * GRID.cols) return;
        if (FINDS[t.find].gold) gold += t.amount;
        else cash += FINDS[t.find].value;
      });
      expect(gold).toBeGreaterThanOrEqual(TOOLS.at(-1)!.goldPrice * 2);
      totals.push(cash + gold * ECONOMY.goldPrice);
    }
    totals.sort((a, b) => a - b);
    // At start prices: most maps leave $15k+ for rooms after every tool; 9 in 10 leave $5k+.
    expect(totals[Math.floor(totals.length / 2)]).toBeGreaterThan(path + 15_000);
    expect(totals[Math.floor(totals.length / 10)]).toBeGreaterThan(path + 5_000);
  });

  it('a player who saves for it gets the drilling rig and drills through bedrock', () => {
    const runs = batch(3, [11, 22, 33, 44], { goForRig: true });
    const rigged = runs.filter((r) => r.rigDay);
    expect(rigged.length).toBeGreaterThanOrEqual(3);
    for (const r of rigged) expect(r.depth).toBeGreaterThanOrEqual(BUNKER.bedrockBonusDepth);
  }, 300_000);
});
