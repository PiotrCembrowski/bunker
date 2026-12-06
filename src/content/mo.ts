import type { Market } from '../game/types';

/** Mo's speech bubble in the pawn shop. */

const pct = (share: number) => `${Math.round(Math.abs(share) * 100)}%`;

export function moGreeting(m: Market, bagEmpty: boolean): string {
  if (bagEmpty) return 'Nothing to sell? Then stop leaning on my counter. Go dig.';
  if (m.goldChange >= 0.03) return `Gold’s up ${pct(m.goldChange)} today. Don’t tell the neighbours.`;
  if (m.goldChange <= -0.03) return `Gold’s down ${pct(m.goldChange)}. Sell now, cry later. Or keep it. Your call.`;
  if (m.finds >= 1.08) return 'I’m in a generous mood today. Don’t get used to it.';
  if (m.finds <= 0.92) return 'Slow day. Junk’s cheap. Everything’s junk, really.';
  return 'Cash for your junk since 1957. Let’s see what you dragged in.';
}

const SALE_LINES = ['Pleasure doing business.', 'It’s worth less than you think. Here’s the money anyway.', 'Into the back it goes.', 'Sold. No refunds, no regrets.'];

export function moAfterSale(cash: number, n: number): string {
  if (cash >= 2000) return 'That’s a lot of money for buried junk. I mean treasure. Treasure.';
  return SALE_LINES[n % SALE_LINES.length]!;
}

export const MO_BOUGHT_OIL = 'One barrel of independence. Keep it away from candles.';
export const MO_SOLD_GOLD = 'Gold, fresh from my sock drawer. The markup is for emotional damage.';
