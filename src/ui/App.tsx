import { useEffect } from 'react';
import { useUi } from '../store/uiStore';
import { installUiEffects } from '../store/uiStore';
import { iconCache } from '../engine/iconCache';
import { FIND_CONTENT } from '../content/finds';
import { TOOL_CONTENT } from '../content/tools';
import { useDesktop, useReducedMotion } from './hooks';
import { HudDesktop, HudMobile } from './Hud';
import { TabBar } from './TabBar';
import { Toasts } from './Toasts';
import { DigViewport } from '../screens/dig/DigViewport';
import { StatusRow } from '../screens/dig/StatusRow';
import { BunkerPanel } from '../screens/bunker/BunkerPanel';
import { BunkerScreen } from '../screens/bunker/BunkerScreen';
import { RoomSheet } from '../screens/bunker/RoomSheet';
import { PawnShop } from '../screens/shop/PawnShop';
import { ToolShed } from '../screens/shop/ToolShed';
import { TreasurePopup } from '../screens/TreasurePopup';
import { EventCard } from '../screens/EventCard';
import { DerrickDialog } from '../screens/DerrickDialog';
import { MenuDialog } from '../screens/Menus';
import { TitleScreen } from '../screens/TitleScreen';
import { EndScreen } from '../screens/EndScreen';
import { startClock } from '../store/clock';
import { getGame, installSaving } from '../store/gameStore';

/** Icon sizes match Icon3D's rounding (2× px, up to a multiple of 32). */
function preloadIcons() {
  iconCache.preload(['item:cash', 'item:ingot', 'item:barrel', 'clock:15', 'item:shovel', 'item:coins', 'item:pickaxe', 'room:airlock:1']);
  // Shop rows (52 px), market strip (30 px) and tool cards (84 px).
  iconCache.preload([...new Set(Object.values(FIND_CONTENT).map((c) => `item:${c.model}`)), 'item:ingot', 'item:barrel'], 128);
  iconCache.preload(['item:ingot', 'item:barrel'], 64);
  iconCache.preload([...Object.values(TOOL_CONTENT).map((c) => `item:${c.model}`), 'item:pump'], 192);
  iconCache.preload(['item:ingot'], 64);
  iconCache.preload(['item:ingot', 'item:barrel'], 96);
}

export function App() {
  const screen = useUi((u) => u.screen);
  const reduced = useReducedMotion();
  useEffect(() => {
    document.documentElement.toggleAttribute('data-reduce-motion', reduced);
  }, [reduced]);
  useEffect(() => installUiEffects(), []);
  useEffect(startClock, []);
  useEffect(installSaving, []);
  useEffect(preloadIcons, []);
  if (screen === 'title') return <TitleScreen />;
  if (screen === 'end') return <EndScreen />;
  return <Game />;
}

function Modals() {
  return (
    <>
      <TreasurePopup />
      <EventCard />
      <DerrickDialog />
      <MenuDialog inGame />
    </>
  );
}

function Game() {
  const desktop = useDesktop();
  // A run saved mid-event picks the event card back up.
  useEffect(() => {
    const u = useUi.getState();
    if (getGame().event && !u.modals.some((m) => m.kind === 'event')) u.openModal({ kind: 'event' });
  }, []);
  const tab = useUi((u) => u.tab);
  const roomOpen = useUi((u) => u.room !== null);
  const setTab = useUi((u) => u.setTab);
  const back = () => setTab('dig');

  const shop =
    tab === 'pawn' ? <PawnShop desktop={desktop} onClose={back} /> : tab === 'tools' ? <ToolShed desktop={desktop} onClose={back} /> : tab === 'bunker' && !desktop ? <BunkerScreen /> : null;

  if (desktop) {
    return (
      <div className="flex h-full flex-col">
        <HudDesktop />
        <main className="flex min-h-0 flex-1 gap-6 px-6 pb-6 pt-5">
          <section
            aria-label="Dig site"
            className="relative flex w-[700px] shrink-0 flex-col overflow-hidden rounded-[22px]"
            style={{ boxShadow: '0 0 0 2px rgba(255,255,255,0.12), 0 14px 30px rgba(0,0,0,0.5)' }}
          >
            <DigViewport layout="desktop" active={tab !== 'pawn' && tab !== 'tools' && !roomOpen} className="min-h-0 flex-1" />
            <StatusRow />
            <Toasts />
          </section>
          <BunkerPanel />
        </main>
        {shop}
        <RoomSheet desktop />
        <Modals />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full max-w-[600px] flex-col">
      <HudMobile />
      <main className="relative flex min-h-0 flex-1 flex-col">
        <DigViewport layout="mobile" active={tab === 'dig'} className="min-h-0 flex-1" />
        <StatusRow compact />
        <Toasts />
        {shop}
        <RoomSheet desktop={false} />
      </main>
      <TabBar />
      <Modals />
    </div>
  );
}
