import { useRef, type ReactNode } from 'react';
import { BUNKER, CLOCK, OIL } from '../game/config';
import { useUi, type Menu } from '../store/uiStore';
import { usePrefs } from '../store/prefs';
import { money } from '../ui/format';
import { useDialogFocus } from '../ui/useDialogFocus';

function Toggle({ label, sub, on, onChange }: { label: string; sub: string; on: boolean; onChange(v: boolean): void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex w-full items-center gap-3 rounded-[18px] border-2 border-tan/50 bg-creamLight/70 px-3.5 py-3 text-left"
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[16px] font-extrabold">{label}</span>
        <span className="text-[13px] font-semibold text-muted">{sub}</span>
      </span>
      <span aria-hidden className={`relative h-8 w-14 shrink-0 rounded-full border-2 border-ink transition-colors ${on ? 'bg-teal' : 'bg-creamDark'}`}>
        <span
          className={`absolute top-0.5 h-6 w-6 rounded-full border-2 border-ink bg-creamLight transition-[left] duration-150 ${on ? 'left-[26px]' : 'left-0.5'}`}
          style={{ boxShadow: '0 2px 0 rgba(0,0,0,0.25)' }}
        />
      </span>
    </button>
  );
}

export function SettingsBody() {
  const p = usePrefs();
  return (
    <div className="flex flex-col gap-2.5">
      <Toggle label="Sound" sub="Clinks, thuds and the occasional siren." on={p.sound} onChange={(sound) => p.set({ sound })} />
      <Toggle
        label="Reduce motion"
        sub="No shaking, spinning or bouncing. The apocalypse stays put."
        on={p.reduceMotion}
        onChange={(reduceMotion) => p.set({ reduceMotion })}
      />
      <p className="m-0 mt-1 text-[12px] font-semibold text-muted">Your system’s reduced-motion setting is always respected.</p>
    </div>
  );
}

const STEPS: { title: string; body: string }[] = [
  {
    title: 'Dig',
    body: `Tap a tile next to the shaft. Better tools dig faster and reach deeper layers. Below ${BUNKER.deepBonusDepth} m your rating gets +${BUNKER.deepBonus}%; bedrock needs the drilling rig, and past ${BUNKER.bedrockBonusDepth} m it's +${BUNKER.bedrockBonus}% more.`,
  },
  { title: 'Sell', body: 'Take your finds to Mo’s pawn shop. Prices move every morning. Keep some gold: the fancy rooms and the rig want it. Mo sells gold too, at a markup.' },
  { title: 'Build', body: 'Start with the airlock, then fill the bunker. Each room and upgrade raises your survival rating.' },
  {
    title: 'Fuel',
    body: `The generator burns ${OIL.generatorBurn} barrel of oil a day. Without fuel it only counts half. Tap an oil pocket to build a derrick (${money(OIL.derrickPrice)}).`,
  },
  {
    title: 'Midnight',
    body: `The clock starts at ${CLOCK.startMinutes} minutes to midnight and creeps closer every day, about ${CLOCK.days} days in all. News on the radio can nudge it. Time stops while you shop or build.`,
  },
];

export function HowToBody() {
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {STEPS.map((s, i) => (
        <li key={s.title} className="flex gap-3 rounded-[18px] border-2 border-tan/40 bg-creamLight/70 px-3 py-2.5">
          <span aria-hidden className="display flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-mustard text-[17px]">
            {i + 1}
          </span>
          <span className="min-w-0">
            <span className="block text-[16px] font-extrabold">{s.title}</span>
            <span className="block text-[14px] font-medium leading-snug text-muted">{s.body}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

const TITLES: Record<Exclude<Menu, null>, string> = { pause: 'Paused', howto: 'How to play', settings: 'Settings' };

/** A cream dialog over the game or the title (pause, how to play, settings). */
export function MenuDialog({ inGame }: { inGame: boolean }) {
  const menu = useUi((u) => u.menu);
  if (!menu) return null;
  return <Dialog key={menu} menu={menu} inGame={inGame} />;
}

function Dialog({ menu, inGame }: { menu: Exclude<Menu, null>; inGame: boolean }) {
  const setMenu = useUi((u) => u.setMenu);
  const setScreen = useUi((u) => u.setScreen);
  const rootRef = useRef<HTMLDivElement>(null);
  // Sub-pages go back to the pause menu in game, or close on the title.
  const back = () => setMenu(inGame && menu !== 'pause' ? 'pause' : null);
  useDialogFocus(rootRef, { onEscape: back });

  let body: ReactNode;
  if (menu === 'pause')
    body = (
      <div className="flex flex-col gap-3">
        <p className="m-0 -mt-1 text-[15px] font-semibold text-muted">The clock is stopped. Midnight is very patient.</p>
        <button type="button" className="btn btn-primary w-full text-[15px]" onClick={() => setMenu(null)}>
          Resume digging
        </button>
        <button type="button" className="btn btn-secondary w-full" onClick={() => setMenu('howto')}>
          How to play
        </button>
        <button type="button" className="btn btn-secondary w-full" onClick={() => setMenu('settings')}>
          Settings
        </button>
        <button type="button" className="btn btn-glass w-full" style={{ color: '#2B2420', borderColor: '#8A6A43' }} onClick={() => setScreen('title')}>
          Back to title
        </button>
      </div>
    );
  else body = menu === 'howto' ? <HowToBody /> : <SettingsBody />;

  return (
    <div ref={rootRef} data-slot-layer className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[rgba(14,20,19,0.72)] p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-title"
        className="panel-cream relative w-full max-w-[400px] animate-pop rounded-[28px] px-5 pb-5 pt-5 motion-reduce:animate-none"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="menu-title" className="m-0 text-[28px] leading-none">
            {TITLES[menu]}
          </h2>
          {menu !== 'pause' && (
            <button type="button" className="btn btn-glass min-h-[40px] rounded-[14px] px-3 text-[12px]" style={{ color: '#2B2420', borderColor: '#8A6A43' }} onClick={back}>
              {inGame ? 'Back' : 'Close'}
            </button>
          )}
        </div>
        {body}
      </section>
    </div>
  );
}
