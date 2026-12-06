import type { EventId, FindId, LayerId, Rarity, RoomId, RoomTier, ToolId } from './config';

export type { EventId, FindId, LayerId, Rarity, RoomId, RoomTier, ToolId };

/** What is stored per tile. Cracked / breaking / can-dig are derived. */
export type StoredTileState = 'solid' | 'dug' | 'flooded' | 'oil';

/** What the world and the UI show per tile. */
export type TileView = 'solid' | 'canDig' | 'cracked' | 'breaking' | 'dug' | 'flooded' | 'oil';

export interface Tile {
  state: StoredTileState;
  hp: number;
  maxHp: number;
  /** Hidden find, cleared once the tile breaks. */
  find: FindId | null;
  /** Gold amount for nuggets and veins. */
  amount: number;
  /** Floods with groundwater when broken. */
  water: boolean;
}

export interface Cell {
  x: number;
  y: number;
}

export interface Market {
  gold: number;
  oil: number;
  /** Change since yesterday, as a share (0.05 = +5%). */
  goldChange: number;
  oilChange: number;
  /** Multiplier on find values at the pawn shop. */
  finds: number;
  findsChange: number;
}

export interface Stats {
  tilesDug: number;
  findsFound: number;
  treasuresFound: number;
  goldFound: number;
  cashEarned: number;
  eventsSeen: number;
  oilPumped: number;
}

/** An event waiting for the player's choice. */
export interface ActiveEvent {
  id: EventId;
  day: number;
  /** Tiles a cave-in would refill or a flood would fill. */
  tiles: Cell[];
  /** Radio: minutes the news moved the clock (+1 closer to midnight, −1 back). */
  shift: number;
}

export interface LastFind {
  find: FindId;
  x: number;
  y: number;
  amount: number;
}

export interface GameState {
  version: 3;
  seed: number;
  day: number;
  /** 0..1 through the current day. */
  dayProgress: number;
  /** Event shifts in minutes (positive = closer to midnight). */
  clockOffset: number;
  cash: number;
  gold: number;
  oil: number;
  market: Market;
  /** Row-major, `GRID.cols` × `GRID.rows`. */
  tiles: Tile[];
  /** Last broken tile: where the homeowner marker stands. */
  digger: Cell | null;
  /** Deepest depth reached in metres (bottom of the deepest dug row). */
  maxDepth: number;
  tools: { owned: ToolId[]; equipped: ToolId; pump: boolean };
  /** Unsold finds by kind. */
  bag: Partial<Record<FindId, number>>;
  lastFind: LastFind | null;
  /** Built rooms and their tier (absent = empty slot). */
  rooms: Partial<Record<RoomId, RoomTier>>;
  /** Survival points from events (food stock and so on). */
  survivalBonus: number;
  /** The generator burned its barrel today. */
  fuel: boolean;
  /** Oil pockets with a derrick on them. */
  derricks: Cell[];
  /** Neighbours you let in (each takes a bed). */
  guests: number;
  /** Peach stock-ups on the pantry shelves (each one counted in survivalBonus). */
  pantry: number;
  /** Today's event fires at this day progress (null: none left today). */
  eventAt: number | null;
  event: ActiveEvent | null;
  lastEvent: EventId | null;
  stats: Stats;
  phase: 'playing' | 'ended';
}

export type BlockedReason = 'notAdjacent' | 'needsRig' | 'needsPump' | 'alreadyDug' | 'outOfBounds';

export type Effect =
  | { type: 'tileHit'; x: number; y: number; layer: LayerId; view: TileView; primary: boolean }
  | { type: 'tileBroken'; x: number; y: number; layer: LayerId; result: StoredTileState; primary: boolean }
  | { type: 'find'; x: number; y: number; find: FindId; rarity: Rarity; value: number; gold: number }
  | { type: 'blocked'; x: number; y: number; reason: BlockedReason }
  | { type: 'drained'; x: number; y: number }
  | { type: 'newDepth'; depth: number; layer: LayerId }
  | { type: 'sold'; cash: number; finds: number; gold: number; oil: number }
  | { type: 'bought'; item: 'tool' | 'pump' | 'oil' | 'gold'; tool?: ToolId; cost: number; goldCost: number }
  | { type: 'equipped'; tool: ToolId }
  | { type: 'built'; room: RoomId; tier: RoomTier; cost: number; goldCost: number }
  | { type: 'newDay'; day: number; pumped: number; burned: number; fuel: boolean }
  | { type: 'refuelled' }
  | { type: 'derrickBuilt'; x: number; y: number }
  | { type: 'event'; id: EventId }
  | { type: 'eventResolved'; id: EventId; choice: 0 | 1 }
  | { type: 'caveIn'; tiles: Cell[] }
  | { type: 'flooded'; tiles: Cell[] }
  | { type: 'midnight' }
  | { type: 'denied'; reason: DenyReason };

export type DenyReason = 'cash' | 'gold' | 'order' | 'owned' | 'notOwned' | 'nothing' | 'airlock' | 'depth' | 'maxTier' | 'notOil' | 'noBed' | 'noShelf' | 'noEvent';

export type Action =
  | { type: 'dig'; x: number; y: number }
  | { type: 'newGame'; seed: number }
  | { type: 'sell'; find: FindId; count?: number }
  | { type: 'sellGold'; amount?: number }
  | { type: 'sellOil'; amount?: number }
  | { type: 'sellAll' }
  | { type: 'buyOil'; amount?: number }
  | { type: 'buyGold'; amount?: number }
  | { type: 'buyTool'; tool: ToolId }
  | { type: 'buyPump' }
  | { type: 'equip'; tool: ToolId }
  /** Build an empty room, or upgrade a built one to its next tier. */
  | { type: 'build'; room: RoomId }
  /** Advance the clock by real seconds of active play. */
  | { type: 'tick'; dt: number }
  | { type: 'buildDerrick'; x: number; y: number }
  | { type: 'resolveEvent'; choice: 0 | 1 }
  | { type: 'devGrant'; cash?: number; gold?: number; tool?: ToolId; pump?: boolean; oil?: number; rooms?: Partial<Record<RoomId, RoomTier>> };

export interface StepResult {
  state: GameState;
  effects: Effect[];
}
