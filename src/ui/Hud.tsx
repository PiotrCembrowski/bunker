import type { ReactNode } from 'react';
import { useGame } from '../store/gameStore';
import { clockText, minutesLeft } from '../game/state';
import { survival } from '../game/bunker';
import { Icon3D } from './Icon3D';
import { CurrencyChip, SurvivalBar } from './primitives';
import { money } from './format';
import { useUi } from '../store/uiStore';

function useHudValues() {
  const s = useGame((g) => g.state);
  const minutes = minutesLeft(s);
  return {
    minutes,
    clock: clockText(minutes),
    day: s.day,
    cash: money(s.cash),
    gold: String(s.gold),
    oil: String(s.oil),
    survival: survival(s),
  };
}

/** The clock doubles as the pause button. */
function PauseButton({ v, className = '', children }: { v: { clock: string; day: number }; className?: string; children: ReactNode }) {
  const setMenu = useUi((u) => u.setMenu);
  return (
    <button
      type="button"
      aria-label={`Pause. Doomsday Clock: ${v.clock} to midnight, day ${v.day}.`}
      className={`-m-1 flex items-center rounded-[14px] p-1 text-left ${className}`}
      onClick={() => setMenu('pause')}
    >
      {children}
    </button>
  );
}

/** Clock key quantised to half minutes so the 3D icon is reused. */
const clockIcon = (m: number) => `clock:${Math.ceil(m * 2) / 2}`;

/** Mobile HUD: 112 px dark slate bar. */
export function HudMobile() {
  const v = useHudValues();
  return (
    <header className="hud-bar relative z-20 flex h-[112px] shrink-0 flex-col justify-center gap-2 px-3 pt-[env(safe-area-inset-top)]">
      <div className="flex items-center gap-2">
        <PauseButton v={v} className="gap-2">
          <Icon3D icon={clockIcon(v.minutes)} px={42} style={{ filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.5))' }} />
          <span className="flex min-w-0 flex-col leading-none">
            <span className="display tnum text-[22px] text-coral" style={{ textShadow: '0 2px 0 #5E2116' }}>
              {v.clock}
            </span>
            <span className="mt-1 whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.06em] text-mint">To midnight · Day {v.day}</span>
          </span>
        </PauseButton>
        <div className="ml-auto flex shrink-0 gap-1.5 pl-1">
          <CurrencyChip compact icon="item:cash" label="Cash" value={v.cash} />
          <CurrencyChip compact icon="item:ingot" label="Gold" value={v.gold} />
          <CurrencyChip compact icon="item:barrel" label="Oil barrels" value={v.oil} />
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-mint">Survival</span>
        <SurvivalBar value={v.survival} className="flex-1" />
        <span className="tnum w-10 text-right text-[16px] font-extrabold">{v.survival}%</span>
      </div>
    </header>
  );
}

/** Desktop header bar (82 px) with the shop buttons. */
export function HudDesktop() {
  const v = useHudValues();
  const setTab = useUi((u) => u.setTab);
  return (
    <header className="hud-bar relative z-20 flex h-[82px] shrink-0 items-center gap-[22px] px-6">
      <p className="title-extrude m-0 whitespace-nowrap text-[34px] leading-none">Last Shelter</p>
      <div className="border-x border-white/15 px-[18px]">
        <PauseButton v={v} className="gap-2">
          <Icon3D icon={clockIcon(v.minutes)} px={60} style={{ filter: 'drop-shadow(0 3px 4px rgba(0,0,0,0.5))' }} />
          <span className="flex flex-col leading-none">
            <span className="display tnum text-[27px] text-coral" style={{ textShadow: '0 2px 0 #5E2116' }}>
              {v.clock}
            </span>
            <span className="mt-1 whitespace-nowrap text-[11px] font-bold uppercase tracking-[0.08em] text-mint">To midnight · Day {v.day}</span>
          </span>
          <span aria-hidden className="ml-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white/25 text-[11px]">
            ❚❚
          </span>
        </PauseButton>
      </div>
      <div className="flex w-[250px] items-center gap-2.5">
        <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-mint">Survival</span>
        <SurvivalBar value={v.survival} className="flex-1" />
        <span className="tnum text-[18px] font-extrabold">{v.survival}%</span>
      </div>
      <div className="ml-auto flex gap-3.5">
        <CurrencyChip icon="item:cash" label="Cash" value={v.cash} />
        <CurrencyChip icon="item:ingot" label="Gold" value={v.gold} />
        <CurrencyChip icon="item:barrel" label="Oil barrels" value={v.oil} />
      </div>
      <nav aria-label="Shops" className="flex gap-2.5">
        <button type="button" className="btn btn-secondary h-12 whitespace-nowrap" onClick={() => setTab('pawn')}>
          Pawn shop
        </button>
        <button type="button" className="btn btn-primary h-12 whitespace-nowrap" onClick={() => setTab('tools')}>
          Tool shed
        </button>
      </nav>
    </header>
  );
}
