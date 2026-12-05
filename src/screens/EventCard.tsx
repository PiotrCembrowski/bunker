import { useMemo, useRef, useState } from 'react';
import { eventChoices } from '../game/events';
import { clockText, minutesLeft } from '../game/state';
import { dispatch, getGame, useGame } from '../store/gameStore';
import { useUi, type EventModal } from '../store/uiStore';
import { choiceDenied, eventCopy } from '../content/events';
import { propScene } from '../world/slots/propScene';
import { Slot3D } from '../ui/Slot3D';
import { useReducedMotion } from '../ui/hooks';
import { useDialogFocus } from '../ui/useDialogFocus';

function Waves({ side }: { side: 'left' | 'right' }) {
  return (
    <span aria-hidden className={`pointer-events-none absolute top-1/2 flex -translate-y-1/2 gap-1 ${side === 'left' ? 'left-0 flex-row-reverse' : 'right-0'}`}>
      {[0, 1].map((i) => (
        <span
          key={i}
          className="block w-3 animate-pulse rounded-full border-radioactive motion-reduce:animate-none"
          style={{
            borderWidth: side === 'left' ? '0 0 0 3px' : '0 3px 0 0',
            height: 26 + i * 14,
            animationDelay: `${i * 300}ms`,
            filter: 'drop-shadow(0 0 4px #8CFF3F)',
          }}
        />
      ))}
    </span>
  );
}

function Card({ m }: { m: EventModal }) {
  const close = useUi((u) => u.closeModal);
  const reduced = useReducedMotion();
  const live = useGame((g) => g.state);
  // Keep the event after it resolves so the outcome can still show it.
  const [event] = useState(() => getGame().event);
  const [chosen, setChosen] = useState<0 | 1 | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const done = () => close(m.id);
  useDialogFocus(rootRef, { initial: firstRef, onEscape: chosen === null ? undefined : done });

  const copy = useMemo(
    () => (event ? eventCopy(event, { gold: live.gold, goldValue: live.gold * live.market.gold, pump: live.tools.pump }) : null),
    // Copy is fixed once the card opens (selling gold changes the numbers).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [event],
  );
  const factory = useMemo(() => propScene({ prop: copy?.prop ?? 'radio', reducedMotion: reduced }), [copy?.prop, reduced]);
  if (!event || !copy) return null;

  const states = chosen === null ? eventChoices(live) : null;
  const choose = (c: 0 | 1) => {
    dispatch({ type: 'resolveEvent', choice: c });
    if (getGame().event === null) {
      setChosen(c);
      requestAnimationFrame(() => backRef.current?.focus());
    }
  };

  return (
    <div ref={rootRef} data-slot-layer data-slot-dim="0.72" className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[rgba(14,20,19,0.72)] p-4">
      <section
        data-slot-opaque
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-title"
        aria-describedby="event-quote"
        className="relative w-full max-w-[380px] animate-pop rounded-[28px] border-[3px] border-creamLight/90 px-5 pb-5 pt-4 text-creamLight motion-reduce:animate-none"
        style={{ background: 'linear-gradient(180deg,#22302D,#141B19)', boxShadow: '0 0 0 2px #0B100F, 0 18px 40px rgba(0,0,0,0.6)' }}
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-creamLight/80 bg-red px-3 py-1 text-[12px] font-extrabold uppercase tracking-[0.08em]">
            <span aria-hidden className="h-2 w-2 animate-pulse rounded-full bg-creamLight motion-reduce:animate-none" />
            {copy.badge}
          </span>
          <span className="tnum text-[12px] font-bold uppercase tracking-[0.08em] text-mint">
            Day {event.day} · {clockText(minutesLeft(live))} left
          </span>
        </div>

        <div className="relative mt-2 h-[128px]">
          <Slot3D factory={factory} label={copy.prop === 'radio' ? 'A valve radio with a glowing green dial' : `A ${copy.prop}`} className="absolute inset-y-0 left-8 right-8" />
          {copy.prop === 'radio' && (
            <>
              <Waves side="left" />
              <Waves side="right" />
            </>
          )}
        </div>

        <p className="m-0 mt-2 text-[12px] font-extrabold uppercase tracking-[0.08em] text-radioactive">{copy.kicker}</p>
        <h2 id="event-title" className="m-0 mt-1 text-[28px] leading-[1.05]">
          {chosen === null ? copy.title : 'Right then.'}
        </h2>

        {chosen === null ? (
          <>
            <blockquote id="event-quote" className="panel-cream m-0 mt-3 rounded-[18px] px-4 py-3 text-[15px] font-semibold leading-snug">
              {copy.quote}
            </blockquote>
            <ul className="m-0 mt-3 flex list-none flex-wrap gap-1.5 p-0" aria-label="Effects">
              {copy.chips.map((c) => (
                <li
                  key={c.text}
                  className={`rounded-[10px] border-2 px-2.5 py-1 text-[13px] font-bold ${c.tone === 'bad' ? 'border-creamLight/40 bg-red text-creamLight' : 'border-turquoise/80 bg-tealDeep/40 text-mint'}`}
                >
                  {c.text}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-col gap-3">
              {copy.choices.map((c, i) => {
                const st = states![i]!;
                const first = i === 0;
                return (
                  <button
                    key={c.label}
                    ref={first ? firstRef : undefined}
                    type="button"
                    disabled={!st.enabled}
                    onClick={() => choose(i as 0 | 1)}
                    className={`btn ${first ? 'btn-primary' : 'btn-glass'} min-h-[64px] w-full justify-between gap-3 px-4 text-left normal-case tracking-normal`}
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[17px] font-extrabold leading-tight">{c.label}</span>
                      <span className={`text-[13px] font-semibold leading-snug ${first ? 'opacity-80' : 'text-mint'}`}>
                        {st.enabled ? c.sub : choiceDenied(event.id, st.reason)}
                      </span>
                    </span>
                    {c.amount && <span className="tnum shrink-0 text-[18px] font-extrabold">{c.amount}</span>}
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <p id="event-quote" aria-live="polite" className="panel-cream m-0 mt-3 rounded-[18px] px-4 py-3 text-[16px] font-semibold leading-snug">
              {copy.outcomes[chosen]}
            </p>
            <p className="m-0 mt-2 text-[13px] font-semibold text-mint">You chose: {copy.choices[chosen].label}.</p>
            <button ref={backRef} type="button" className="btn btn-secondary mt-4 w-full text-[15px]" onClick={done}>
              Back to digging
            </button>
          </>
        )}
      </section>
    </div>
  );
}

/** Today's event, when it is the front modal. */
export function EventCard() {
  const m = useUi((u) => u.modals[0]);
  if (!m || m.kind !== 'event') return null;
  return <Card key={m.id} m={m} />;
}
