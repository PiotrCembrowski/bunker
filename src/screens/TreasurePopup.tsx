import { useMemo, useRef } from 'react';
import { FINDS } from '../game/config';
import { findPrice } from '../game/economy';
import { dispatch, useGame } from '../store/gameStore';
import { useUi, type TreasureModal } from '../store/uiStore';
import { FIND_CONTENT, RARITY_LABEL } from '../content/finds';
import { turntableScene } from '../world/slots/turntable';
import type { ItemModel } from '../world/kit/items';
import { Slot3D } from '../ui/Slot3D';
import { RarityDot } from '../ui/primitives';
import { money } from '../ui/format';
import { useReducedMotion } from '../ui/hooks';
import { useDialogFocus } from '../ui/useDialogFocus';
import { rarityColour, type Rarity } from '../ui/tokens';

const TIERS: Rarity[] = ['common', 'rare', 'epic', 'legendary'];

function Popup({ m }: { m: TreasureModal }) {
  const close = useUi((u) => u.closeModal);
  const market = useGame((g) => g.state.market);
  const reduced = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const done = () => close(m.id);
  useDialogFocus(rootRef, { initial: keepRef, onEscape: done });

  const c = FIND_CONTENT[m.find];
  const rule = FINDS[m.find];
  const accent = rarityColour[m.rarity];
  const offer = rule.oil ? null : m.gold ? Math.round(m.gold * market.gold) : findPrice({ market }, m.find);
  const factory = useMemo(() => turntableScene({ model: c.model as ItemModel, accent, reducedMotion: reduced }), [c.model, accent, reduced]);

  const sell = () => {
    if (m.gold) dispatch({ type: 'sellGold', amount: m.gold });
    else dispatch({ type: 'sell', find: m.find });
    done();
  };

  return (
    <div ref={rootRef} data-slot-layer data-slot-dim="0.8" className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[rgba(8,12,11,0.8)] p-4">
      {/* Glow and slow-turning rays in the rarity colour (green for legendary). */}
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 h-[150vmax] w-[150vmax] -translate-x-1/2 -translate-y-1/2">
        <div
          className="h-full w-full animate-spin-slow motion-reduce:animate-none"
          style={{
            background: `repeating-conic-gradient(from 0deg, ${accent}33 0deg 9deg, transparent 9deg 22.5deg)`,
            maskImage: 'radial-gradient(circle, black 0%, transparent 42%)',
            WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 42%)',
          }}
        />
      </div>
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 45%, ${accent}55 0%, transparent 45%)` }} />

      <section data-slot-opaque role="dialog" aria-modal="true" aria-labelledby="treasure-title" aria-describedby="treasure-joke" className="panel-cream relative w-full max-w-[370px] animate-pop rounded-[28px] px-5 pb-5 pt-6">
        <p
          className="absolute -top-4 left-1/2 m-0 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-ink px-4 py-1 text-[13px] font-extrabold uppercase tracking-[0.08em] text-ink"
          style={{ background: accent, boxShadow: '0 3px 0 #2B2420, inset 0 2px 0 rgba(255,255,255,0.5)' }}
        >
          {RARITY_LABEL[m.rarity]} find!
        </p>
        <div className="well relative h-[210px] overflow-hidden rounded-[22px]" style={{ background: `radial-gradient(circle at 50% 60%, ${accent}44, transparent 65%), linear-gradient(180deg,#ead9b3,#f6ebcf)` }}>
          <Slot3D factory={factory} label={`${c.name}, on a turntable`} className="absolute inset-0" />
        </div>
        <h2 id="treasure-title" className="m-0 mt-3 text-center text-[28px] leading-tight">
          {c.name}
          {m.gold > 0 && <span className="text-mustardDark"> +{m.gold} gold</span>}
        </h2>
        <p id="treasure-joke" className="m-0 mt-1 text-center text-[15px] font-medium leading-snug text-muted">
          {c.joke}
        </p>

        <ol className="m-0 mt-3 grid list-none grid-cols-4 gap-1.5 p-0" aria-label="Rarity">
          {TIERS.map((r) => {
            const on = r === m.rarity;
            return (
              <li
                key={r}
                aria-current={on || undefined}
                className={`flex flex-col items-center gap-1 rounded-[12px] border-2 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.04em] ${on ? 'bg-creamLight text-ink' : 'border-transparent text-muted opacity-60'}`}
                style={on ? { borderColor: '#2B2420', boxShadow: `0 3px 0 #2B2420, 0 0 0 3px ${accent}` } : undefined}
              >
                <RarityDot rarity={r} size={12} />
                {RARITY_LABEL[r]}
              </li>
            );
          })}
        </ol>

        <div className="mt-4 flex items-center justify-between rounded-[16px] border-2 border-dashed border-tan px-3.5 py-2.5">
          <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-muted">Pawn shop offer</span>
          {offer === null ? (
            <span className="text-[14px] font-extrabold">Needs a derrick</span>
          ) : (
            <span className="display tnum text-[26px] leading-none text-tealDeep">{money(offer)}</span>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {offer !== null && (
            <button type="button" className="btn btn-primary w-full text-[15px]" onClick={sell}>
              Sell now for <span className="tnum">{money(offer)}</span>
            </button>
          )}
          <button ref={keepRef} type="button" className="btn btn-secondary w-full text-[14px]" onClick={done}>
            {offer === null ? 'Nice · back to digging' : 'Keep it · back to digging'}
          </button>
        </div>
      </section>
    </div>
  );
}

/** Epic and legendary finds open this, one at a time. */
export function TreasurePopup() {
  const m = useUi((u) => u.modals[0]);
  if (!m || m.kind !== 'treasure') return null;
  return <Popup key={m.id} m={m} />;
}
