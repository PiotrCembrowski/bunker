import { useRef } from 'react';
import { OIL } from '../game/config';
import { dispatch, useGame } from '../store/gameStore';
import { useUi, type DerrickModal } from '../store/uiStore';
import { Icon3D } from '../ui/Icon3D';
import { money } from '../ui/format';
import { useDialogFocus } from '../ui/useDialogFocus';

function Dialog({ m }: { m: DerrickModal }) {
  const close = useUi((u) => u.closeModal);
  const cash = useGame((g) => g.state.cash);
  const built = useGame((g) => g.state.derricks.some((d) => d.x === m.x && d.y === m.y));
  const count = useGame((g) => g.state.derricks.length);
  const rootRef = useRef<HTMLDivElement>(null);
  const done = () => close(m.id);
  useDialogFocus(rootRef, { onEscape: done });
  const short = OIL.derrickPrice - cash;

  return (
    <div ref={rootRef} data-slot-layer data-slot-dim="0.6" className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(14,20,19,0.6)] p-4">
      <section
        data-slot-opaque
        role="dialog"
        aria-modal="true"
        aria-labelledby="derrick-title"
        className="panel-cream w-full max-w-[350px] animate-pop rounded-[26px] px-5 pb-5 pt-4 motion-reduce:animate-none"
      >
        <div className="flex items-center gap-3">
          <Icon3D icon="item:barrel" px={64} className="well shrink-0 rounded-[16px]" />
          <div>
            <p className="m-0 text-[12px] font-extrabold uppercase tracking-[0.08em] text-muted">
              Oil pocket · {m.y + 1} m down
            </p>
            <h2 id="derrick-title" className="m-0 text-[26px] leading-tight">
              {built ? 'Derrick pumping' : 'Build a derrick?'}
            </h2>
          </div>
        </div>
        <p className="m-0 mt-3 text-[15px] font-medium leading-snug">
          {built
            ? `It nods away happily and pumps ${OIL.perDay} barrel every morning. The generator drinks ${OIL.generatorBurn} a day.`
            : `A nodding pump jack in the yard. It brings up ${OIL.perDay} barrel of oil every morning, which keeps the generator running or sells at Mo’s.`}
        </p>
        {!built && count > 0 && <p className="m-0 mt-2 text-[13px] font-semibold text-muted">You already run {count}. They get along.</p>}
        <div className="mt-4 flex flex-col gap-3">
          {built ? (
            <button type="button" className="btn btn-secondary w-full" onClick={done}>
              Back to digging
            </button>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-primary w-full text-[15px]"
                disabled={short > 0}
                onClick={() => {
                  dispatch({ type: 'buildDerrick', x: m.x, y: m.y });
                  done();
                }}
              >
                Build derrick · <span className="tnum">{money(OIL.derrickPrice)}</span>
              </button>
              {short > 0 && <p className="m-0 -mt-1 text-center text-[13px] font-bold text-red">You need {money(short)} more. Mo buys almost anything.</p>}
              <button type="button" className="btn btn-glass w-full text-ink" style={{ color: '#2B2420', borderColor: '#8A6A43' }} onClick={done}>
                Not now
              </button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

/** Opened by tapping an oil pocket in the dig site. */
export function DerrickDialog() {
  const m = useUi((u) => u.modals[0]);
  if (!m || m.kind !== 'derrick') return null;
  return <Dialog key={m.id} m={m} />;
}
