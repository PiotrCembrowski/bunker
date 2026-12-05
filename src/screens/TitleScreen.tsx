import { useState } from 'react';
import { minutesLeft } from '../game/state';
import { startNewRun, useGame } from '../store/gameStore';
import { START_STATUS, useUi } from '../store/uiStore';
import { useDesktop } from '../ui/hooks';
import { Diorama } from './Diorama';
import { MenuDialog } from './Menus';

const SUNBURST = 'repeating-conic-gradient(from 0deg at 50% 52%,#F3D27A 0deg 9deg,#E8B530 9deg 18deg)';

function Logo({ className = '' }: { className?: string }) {
  return (
    <h1
      className={`m-0 leading-[0.86] text-ink ${className}`}
      style={{ textShadow: '0 2px 0 #E06B52, 0 4px 0 #B4432F, 0 6px 0 #96351F, 0 10px 14px rgba(43,36,32,0.25)' }}
    >
      Last
      <br />
      Shelter
    </h1>
  );
}

/** Mustard sunburst, the slowly turning backyard diorama, logo and the menu. */
export function TitleScreen() {
  const s = useGame((g) => g.state);
  const setScreen = useUi((u) => u.setScreen);
  const setMenu = useUi((u) => u.setMenu);
  const minutes = minutesLeft(s);
  const desktop = useDesktop();
  const diorama = (
    <Diorama
      mode="title"
      minutes={minutes}
      label="A backyard cut away like a cake: a house, a shed, a shaft with a ladder and a lit bunker room underneath. A Doomsday Clock hangs in the sky."
      className={desktop ? 'h-[min(78vh,680px)] min-w-0 flex-1' : '-mx-6 my-2 h-[clamp(260px,46vh,380px)]'}
    />
  );
  const inProgress = s.phase === 'playing' && (s.day > 1 || s.stats.tilesDug > 0);

  const [confirm, setConfirm] = useState(false);
  const start = () => {
    // A run in progress asks once before it is thrown away.
    if (inProgress && !confirm) {
      setConfirm(true);
      return;
    }
    startNewRun();
    useUi.setState({ status: START_STATUS, toasts: [] });
    setScreen('game');
  };

  return (
    <div className="relative h-full overflow-y-auto bg-mustard" style={{ background: `${SUNBURST}` }}>
      <div aria-hidden className="pointer-events-none fixed inset-0" style={{ background: 'radial-gradient(circle at 50% 50%, transparent 30%, rgba(204,150,24,0.55) 100%)' }} />
      <main className="relative mx-auto flex min-h-full max-w-[1100px] flex-col px-6 pb-6 pt-[max(20px,env(safe-area-inset-top))] desk:flex-row desk:items-center desk:gap-10 desk:px-12">
        <div className="flex flex-col desk:w-[440px] desk:shrink-0">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-ink px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.1em] text-creamLight">Civil defence notice № 7</span>
            {inProgress && <span className="text-[13px] font-extrabold text-ink desk:hidden">Day {s.day}</span>}
          </div>
          <Logo className="mt-4 text-[clamp(68px,20vw,104px)] desk:text-[112px]" />
          <p className="m-0 mt-4 max-w-[340px] text-[17px] font-semibold leading-snug text-ink">Dig deep. Build fast. Midnight is coming whether you’re ready or not.</p>
          {!desktop && diorama}
          <nav aria-label="Main menu" className="mt-2 flex flex-col gap-3.5 desk:mt-8">
            <button type="button" className="btn btn-cta min-h-[64px] w-full rounded-[22px] text-[18px]" onClick={start}>
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
                <path d="M4 20l9-9M14 4l6 6M11 7l6 6M13 11l-2-2" />
              </svg>
              {!inProgress ? 'Start digging' : confirm ? `Yes, abandon day ${s.day}` : 'New run'}
            </button>
            {inProgress && (
              <button
                type="button"
                className="panel-cream flex min-h-[60px] w-full items-center justify-between rounded-[20px] px-5 text-left"
                onClick={() => setScreen('game')}
              >
                <span className="text-[18px] font-extrabold">Continue</span>
                <span className="tnum text-[14px] font-bold text-muted">
                  Day {s.day} · {s.maxDepth} m deep
                </span>
              </button>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button type="button" className="btn min-h-[52px] rounded-[18px] border-2 border-ink bg-transparent text-[15px] normal-case tracking-normal text-ink" onClick={() => setMenu('howto')}>
                How to play
              </button>
              <button type="button" className="btn min-h-[52px] rounded-[18px] border-2 border-ink bg-transparent text-[15px] normal-case tracking-normal text-ink" onClick={() => setMenu('settings')}>
                Settings
              </button>
            </div>
          </nav>
          <p className="m-0 mt-5 text-center text-[12px] font-extrabold uppercase tracking-[0.08em] text-ink">
            {Math.ceil(minutes)} minutes to midnight · Stay calm · Keep digging
          </p>
        </div>
        {desktop && diorama}
      </main>
      <MenuDialog inGame={false} />
    </div>
  );
}
