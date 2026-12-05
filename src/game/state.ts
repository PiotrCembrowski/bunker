import { CLOCK, ECONOMY, TOOLS } from './config';
import { generateTiles } from './grid';
import type { GameState } from './types';

export const SAVE_VERSION = 2 as const;

export function newGame(seed: number): GameState {
  return {
    version: SAVE_VERSION,
    seed,
    day: 1,
    dayProgress: 0,
    clockOffset: 0,
    cash: ECONOMY.startCash,
    gold: 0,
    oil: 0,
    market: { gold: ECONOMY.goldPrice, oil: ECONOMY.oilPrice, goldChange: 0, oilChange: 0, finds: ECONOMY.findsStart, findsChange: 0 },
    tiles: generateTiles(seed),
    digger: null,
    maxDepth: 0,
    tools: { owned: ['shovel'], equipped: 'shovel', pump: false },
    bag: {},
    lastFind: null,
    rooms: {},
    survivalBonus: 0,
    fuel: false,
    derricks: [],
    guests: 0,
    pantry: 0,
    eventAt: null,
    event: null,
    lastEvent: null,
    stats: { tilesDug: 0, findsFound: 0, treasuresFound: 0, goldFound: 0, cashEarned: 0, eventsSeen: 0, oilPumped: 0 },
    phase: 'playing',
  };
}

/** Minutes to midnight: starts at 15, −0.5 per day, shifted by events. */
export function minutesLeft(s: Pick<GameState, 'day' | 'dayProgress' | 'clockOffset'>): number {
  const elapsedDays = s.day - 1 + s.dayProgress;
  return Math.max(0, CLOCK.startMinutes - CLOCK.minutesPerDay * elapsedDays - s.clockOffset);
}

/** "15:00" style clock text. */
export function clockText(minutes: number): string {
  const total = Math.max(0, Math.round(minutes * 60));
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export const toolTier = (s: GameState) => TOOLS.findIndex((t) => t.id === s.tools.equipped) + 1;
