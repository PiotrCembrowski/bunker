import { useEffect } from 'react';
import { useUi } from '../store/uiStore';
import { installUiEffects } from '../store/uiStore';
import { iconCache } from '../engine/iconCache';
import { useDesktop } from './hooks';
import { HudDesktop, HudMobile } from './Hud';
import { TabBar } from './TabBar';
import { Toasts } from './Toasts';
import { DigViewport } from '../screens/dig/DigViewport';
import { StatusRow } from '../screens/dig/StatusRow';
import { ComingSoon } from '../screens/ComingSoon';
import { BunkerPreview } from '../screens/BunkerPreview';

export function App() {
  const desktop = useDesktop();
  const tab = useUi((u) => u.tab);

  useEffect(() => installUiEffects(), []);
  useEffect(() => {
    iconCache.preload(['item:cash', 'item:ingot', 'item:barrel', 'clock:15', 'item:shovel', 'item:coins', 'item:pickaxe', 'room:airlock:1']);
  }, []);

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
            <DigViewport layout="desktop" className="min-h-0 flex-1" />
            <StatusRow />
            <Toasts />
          </section>
          <BunkerPreview />
        </main>
        {tab !== 'dig' && <ComingSoon tab={tab} />}
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-full max-w-[600px] flex-col">
      <HudMobile />
      <main className="relative flex min-h-0 flex-1 flex-col">
        <DigViewport layout="mobile" className="min-h-0 flex-1" />
        <StatusRow compact />
        <Toasts />
        {tab !== 'dig' && <ComingSoon tab={tab} />}
      </main>
      <TabBar />
    </div>
  );
}
