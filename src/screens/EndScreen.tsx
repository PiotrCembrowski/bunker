import { useState } from 'react';
import { ROOMS } from '../game/config';
import { builtCount, survival, verdict } from '../game/bunker';
import { startNewRun, useGame } from '../store/gameStore';
import { START_STATUS, useUi } from '../store/uiStore';
import { VERDICT_CONTENT } from '../content/rooms';
import { SurvivalBar } from '../ui/primitives';
import { money } from '../ui/format';
import { useDesktop } from '../ui/hooks';
import { Diorama } from './Diorama';

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[16px] border-2 border-ink bg-creamLight px-3 py-2" style={{ boxShadow: '0 3px 0 #2B2420' }}>
      <dt className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-muted">{label}</dt>
      <dd className="tnum m-0 mt-0.5 text-[19px] font-extrabold leading-tight">{value}</dd>
    </div>
  );
}

/** "The sirens are sounding": the night diorama, the rating and the verdict. */
export function EndScreen() {
  const s = useGame((g) => g.state);
  const setScreen = useUi((u) => u.setScreen);
  const desktop = useDesktop();
  const [shared, setShared] = useState<string | null>(null);
  const rating = survival(s);
  const v = VERDICT_CONTENT[verdict(rating)];
  const rooms = builtCount(s);
  const toilet = s.rooms.toilet ? 'Installed' : 'Sadly not';

  const again = () => {
    startNewRun();
    useUi.setState({ status: START_STATUS, toasts: [] });
    setScreen('game');
  };

  const share = async () => {
    const text = `Last Shelter: the sirens went off on day ${s.day}. Survival rating ${rating}% (“${v.title}”). ${rooms} of ${ROOMS.length} rooms, ${s.maxDepth} m deep, gold toilet: ${toilet.toLowerCase()}.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: 'Last Shelter', text });
        setShared('Shared. Stay calm.');
      } else {
        await navigator.clipboard.writeText(text);
        setShared('Copied to your clipboard.');
      }
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') setShared('Couldn’t share. Write it on a wall.');
    }
  };

  const diorama = (
    <Diorama
      mode="end"
      label="Night. The house is dark and a siren glows red. Down in the lit bunker the homeowner, the cat and a gold toilet sit tight."
      className={desktop ? 'h-[min(70vh,620px)] min-w-0 flex-1' : '-mx-5 h-[clamp(220px,34vh,320px)]'}
    />
  );

  return (
    <div className="relative h-full overflow-y-auto text-creamLight" style={{ background: 'radial-gradient(circle at 50% 30%,#2A3734,#0E1413 75%)' }}>
      <main className="mx-auto flex min-h-full max-w-[1100px] flex-col px-5 pb-6 pt-[max(20px,env(safe-area-inset-top))] desk:flex-row desk:items-center desk:gap-10 desk:px-12">
        <div className="flex flex-col desk:w-[440px] desk:shrink-0">
          <div className="flex items-center justify-between">
            <span className="tnum rounded-full border-2 border-creamLight/80 bg-red px-3.5 py-1 text-[12px] font-extrabold uppercase tracking-[0.1em]">00:00 · Midnight</span>
            <span className="text-[13px] font-extrabold uppercase tracking-[0.08em] text-mint">Day {s.day}</span>
          </div>
          <h1 className="m-0 mt-4 text-[clamp(40px,11vw,56px)] leading-[0.98] text-cream">The sirens are sounding.</h1>
          <p className="m-0 mt-2 text-[16px] font-semibold text-mint">Hatch sealed. Kettle on. Let’s see how ready you were.</p>
          {!desktop && diorama}

          <section aria-labelledby="rating-label" className="panel-cream relative mt-1 rounded-[26px] px-4 pb-4 pt-4 desk:mt-6">
            <p id="rating-label" className="m-0 text-[12px] font-extrabold uppercase tracking-[0.1em] text-muted">
              Survival rating
            </p>
            <p className="display tnum m-0 text-[64px] leading-none">{rating}%</p>
            <div
              className="absolute -right-2 -top-6 flex h-[112px] w-[112px] rotate-[-12deg] flex-col items-center justify-center rounded-full border-[3px] border-ink bg-mustard text-center text-ink"
              style={{ boxShadow: '0 4px 0 #2B2420, inset 0 0 0 4px #FFD866' }}
            >
              <span className="text-[10px] font-extrabold uppercase tracking-[0.12em]">Verdict</span>
              <span className="display px-2 leading-[1.02]" style={{ fontSize: v.title.length > 9 && !v.title.includes(' ') ? 16 : 19 }}>
                {v.title}
              </span>
            </div>
            <p className="m-0 mb-3 mt-1 pr-24 text-[14px] font-semibold text-muted">{v.line}</p>
            <SurvivalBar value={rating} />
            <dl className="m-0 mt-3 grid grid-cols-2 gap-2.5">
              <Stat label="Deepest dig" value={`${s.maxDepth} m`} />
              <Stat label="Rooms built" value={`${rooms} of ${ROOMS.length}`} />
              <Stat label="Treasures found" value={String(s.stats.treasuresFound)} />
              <Stat label="Gold toilet" value={toilet} />
            </dl>
            <dl className="m-0 mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px] font-semibold text-muted">
              {(
                [
                  ['Days survived', String(s.day)],
                  ['Tiles dug', String(s.stats.tilesDug)],
                  ['Cash earned', money(s.stats.cashEarned)],
                  ['Events weathered', String(s.stats.eventsSeen)],
                ] as const
              ).map(([k, val]) => (
                <div key={k} className="flex justify-between gap-2 border-b border-dashed border-tan/50 py-0.5">
                  <dt>{k}</dt>
                  <dd className="tnum m-0 font-extrabold text-ink">{val}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="mt-5 flex flex-col gap-3">
            <button type="button" className="btn btn-primary min-h-[60px] w-full rounded-[20px] text-[17px]" onClick={again}>
              Dig again
            </button>
            <button type="button" className="btn min-h-[52px] w-full rounded-[18px] border-2 border-creamLight bg-transparent text-[15px] normal-case tracking-normal text-creamLight" onClick={share}>
              Share my bunker
            </button>
            <p aria-live="polite" className="m-0 min-h-[18px] text-center text-[13px] font-semibold text-mint">
              {shared}
            </p>
            <button type="button" className="mx-auto text-[13px] font-bold text-mint underline underline-offset-2" onClick={() => setScreen('title')}>
              Back to title
            </button>
          </div>
        </div>
        {desktop && diorama}
      </main>
    </div>
  );
}
