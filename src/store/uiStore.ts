import { create } from 'zustand';
import { BUNKER, FINDS, LAYER_RULES, POPUP_RARITIES, PUMP, type FindId, type LayerId, type Rarity, type RoomId } from '../game/config';
import { tierRule } from '../game/bunker';
import { layerAt } from '../game/grid';
import type { Effect } from '../game/types';
import { FIND_CONTENT, LAYER_HINT, LAYER_NAME } from '../content/finds';
import { TOOL_CONTENT } from '../content/tools';
import { ROOM_CONTENT, TIER_NAME } from '../content/rooms';
import { effectBus } from './effects';
import { useGame } from './gameStore';

const getGameRooms = () => useGame.getState().state.rooms;
import { playSound, soundForEffect } from '../audio/sfx';
import { prefersReducedMotion } from './prefs';

export type Tab = 'dig' | 'bunker' | 'pawn' | 'tools';

export interface Toast {
  id: number;
  /** Small label above the title (defaults to the find's rarity). */
  kicker?: string;
  title: string;
  sub?: string;
  rarity?: Rarity;
  find?: FindId;
}

export interface Status {
  title: string;
  sub: string;
  /** Rarity dot colour key, or a neutral dot. */
  dot: Rarity | 'hint' | 'warn';
}

/** A big find shown in the Treasure popup. */
export interface TreasureModal {
  id: number;
  kind: 'treasure';
  find: FindId;
  rarity: Rarity;
  /** Gold amount for nuggets and veins. */
  gold: number;
}

/** Today's radio event (the game state holds the details). */
export interface EventModal {
  id: number;
  kind: 'event';
}

/** Build a derrick on an oil pocket. */
export interface DerrickModal {
  id: number;
  kind: 'derrick';
  x: number;
  y: number;
}

export type Modal = TreasureModal | EventModal | DerrickModal;
type NewModal = Omit<TreasureModal, 'id'> | Omit<EventModal, 'id'> | Omit<DerrickModal, 'id'>;

export type Screen = 'title' | 'game' | 'end';
export type Menu = 'pause' | 'howto' | 'settings' | null;

export interface UiStore {
  tab: Tab;
  setTab(tab: Tab): void;
  toasts: Toast[];
  pushToast(t: Omit<Toast, 'id'>): void;
  dismissToast(id: number): void;
  status: Status;
  setStatus(s: Status): void;
  /** Queued modals; the first one is showing. Game time pauses while any is open (M5). */
  modals: Modal[];
  openModal(m: NewModal): void;
  closeModal(id: number): void;
  /** The room whose sheet is open (build or upgrade). */
  room: RoomId | null;
  openRoom(id: RoomId): void;
  closeRoom(): void;
  screen: Screen;
  setScreen(s: Screen): void;
  menu: Menu;
  setMenu(m: Menu): void;
}

const params = new URLSearchParams(location.search);
/** `?seed=` or `?play` skips the title screen (shareable seeds, tests). */
const START_SCREEN: Screen = params.has('seed') || params.has('play') ? 'game' : 'title';

let toastId = 0;
let modalId = 0;

export const START_STATUS: Status = {
  title: 'Tap a tile next to the shaft',
  sub: LAYER_HINT.topsoil,
  dot: 'hint',
};

export const useUi = create<UiStore>()((set) => ({
  tab: 'dig',
  setTab: (tab) => set({ tab, room: null }),
  toasts: [],
  pushToast: (t) => {
    const id = ++toastId;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id }] }));
    setTimeout(() => useUi.getState().dismissToast(id), 3200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  status: START_STATUS,
  setStatus: (status) => set({ status }),
  modals: [],
  openModal: (m) => set((s) => ({ modals: [...s.modals, { ...m, id: ++modalId } as Modal] })),
  closeModal: (id) => set((s) => ({ modals: s.modals.filter((m) => m.id !== id) })),
  room: null,
  openRoom: (room) => set({ room }),
  closeRoom: () => set({ room: null }),
  screen: START_SCREEN,
  setScreen: (screen) => set({ screen, menu: null, room: null, modals: [], tab: 'dig' }),
  menu: null,
  setMenu: (menu) => set({ menu }),
}));

/** Anything covering the dig site stops the clock ("time pauses during modals"). */
export function clockPaused(u: UiStore = useUi.getState()): boolean {
  return u.screen !== 'game' || u.tab !== 'dig' || u.room !== null || u.modals.length > 0 || u.menu !== null;
}

const reducedMotion = prefersReducedMotion;
/** The find pops out of the soil first; then the popup opens. */
const POPUP_DELAY = { normal: 700, reduced: 200 };

const money = (n: number) => `$${n.toLocaleString('en-US')}`;

export const builtGain = (room: RoomId, tier: 1 | 2 | 3) => tierRule(room, tier).survival - (tier > 1 ? tierRule(room, (tier - 1) as 1 | 2).survival : 0);
export const builtTitle = (room: RoomId, tier: 1 | 2 | 3) =>
  tier === 1 ? `${ROOM_CONTENT[room].name} built` : `${ROOM_CONTENT[room].short} upgraded to ${TIER_NAME[tier]}`;

/** Status-card text for a game effect (null keeps the current one). */
export function statusForEffect(e: Effect): Status | null {
  switch (e.type) {
    case 'find': {
      const c = FIND_CONTENT[e.find];
      const r = FINDS[e.find];
      if (r.oil) return { title: 'Oil pocket!', sub: 'A derrick could pump this. Rigs and derricks come later.', dot: e.rarity };
      if (e.gold) return { title: `${c.name}: +${e.gold} gold`, sub: c.joke, dot: e.rarity };
      return { title: `Found: ${c.name}`, sub: `${c.joke} Mo pays ${money(e.value)}.`, dot: e.rarity };
    }
    case 'blocked':
      switch (e.reason) {
        case 'needsRig':
          return { title: 'Bedrock is too hard', sub: 'Only the drilling rig gets through bedrock.', dot: 'warn' };
        case 'needsPump':
          return { title: 'This tile is flooded', sub: `A water pump (${money(PUMP.price)} at the Tool shed) drains it.`, dot: 'warn' };
        case 'notAdjacent':
          return { title: 'Too far from the shaft', sub: 'Dig next to a tile you have already dug, or along the top row.', dot: 'warn' };
        default:
          return null;
      }
    case 'tileBroken': {
      if (!e.primary) return null;
      if (e.result === 'flooded') return { title: 'Groundwater!', sub: 'The tile flooded. You need a pump to drain it.', dot: 'warn' };
      const layer = layerAt(e.y).id;
      return { title: `Dug ${e.y + 1} m into the ${LAYER_NAME[layer].toLowerCase()}`, sub: LAYER_HINT[layer], dot: 'hint' };
    }
    case 'drained':
      return { title: 'Pumped dry', sub: 'The water is gone. Back to digging.', dot: 'hint' };
    case 'bought':
      if (e.item === 'tool' && e.tool) return { title: `${TOOL_CONTENT[e.tool].name} in hand`, sub: TOOL_CONTENT[e.tool].blurb, dot: 'hint' };
      if (e.item === 'pump') return { title: 'Water pump bought', sub: 'Tap a flooded tile to pump it dry.', dot: 'hint' };
      return null;
    case 'equipped':
      return { title: `${TOOL_CONTENT[e.tool].name} in hand`, sub: TOOL_CONTENT[e.tool].blurb, dot: 'hint' };
    case 'built':
      return { title: builtTitle(e.room, e.tier), sub: `Survival rating +${builtGain(e.room, e.tier)}%.`, dot: 'hint' };
    case 'refuelled':
      return { title: 'Generator running', sub: 'It burned a barrel. Lights on, full survival points today.', dot: 'hint' };
    case 'derrickBuilt':
      return { title: 'Derrick built', sub: 'It pumps a barrel of oil every morning.', dot: 'epic' };
    case 'newDay': {
      const bits = [
        e.pumped ? `Derricks pumped ${e.pumped} oil.` : '',
        e.burned ? 'The generator burned a barrel.' : getGameRooms().generator ? 'The generator is out of fuel.' : '',
      ];
      return { title: `Day ${e.day}`, sub: bits.filter(Boolean).join(' ') || 'A new morning. The clock ticks on.', dot: 'hint' };
    }
    case 'midnight':
      return { title: 'The sirens are sounding', sub: 'Everybody into the bunker.', dot: 'warn' };
    case 'newDepth': {
      if (e.depth === BUNKER.deepBonusDepth) return { title: `${e.depth} m down`, sub: `Deeper than most basements. Survival rating +${BUNKER.deepBonus}%.`, dot: 'hint' };
      if (e.depth === BUNKER.bedrockBonusDepth) {
        return { title: `${e.depth} m down`, sub: `Through the bedrock. Nobody on the street is this deep. Survival rating +${BUNKER.bedrockBonus}%.`, dot: 'hint' };
      }
      const entered = LAYER_RULES.find((l) => l.from === e.depth - 1);
      if (!entered || entered.id === 'topsoil') return null;
      return { title: `You reached the ${LAYER_NAME[entered.id as LayerId].toLowerCase()}`, sub: LAYER_HINT[entered.id], dot: 'hint' };
    }
    default:
      return null;
  }
}

/** Wire effects to the status card, toasts and sound hooks. Call once. */
export function installUiEffects(): () => void {
  return effectBus.on((e) => {
    const sound = soundForEffect(e);
    if (sound) playSound(sound);
    const ui = useUi.getState();
    const s = statusForEffect(e);
    if (s) ui.setStatus(s);
    if (e.type === 'event') ui.openModal({ kind: 'event' });
    if (e.type === 'midnight') setTimeout(() => useUi.getState().setScreen('end'), reducedMotion() ? 1200 : 3500);
    if (e.type === 'newDay') ui.pushToast({ kicker: 'New day', title: `Day ${e.day}`, sub: e.fuel || !getGameRooms().generator ? undefined : 'No fuel' });
    if (e.type === 'find' && POPUP_RARITIES.includes(e.rarity)) {
      const m = { kind: 'treasure', find: e.find, rarity: e.rarity, gold: e.gold } as const;
      setTimeout(() => useUi.getState().openModal(m), reducedMotion() ? POPUP_DELAY.reduced : POPUP_DELAY.normal);
    } else if (e.type === 'find') {
      const c = FIND_CONTENT[e.find];
      const sub = e.gold ? `+${e.gold} gold` : FINDS[e.find].oil ? 'Needs a derrick' : money(e.value);
      ui.pushToast({ title: c.name, sub, rarity: e.rarity, find: e.find });
    }
  });
}

if (import.meta.env.DEV) (window as unknown as { __ui?: typeof useUi }).__ui = useUi;
