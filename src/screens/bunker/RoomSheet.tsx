import { useEffect, useMemo, useRef, useState } from 'react';
import type { RoomId, RoomTier } from '../../game/config';
import { buildBlocker, generatorFuelled, roomLock, roomRule, roomTier, tierRule } from '../../game/bunker';
import { dispatch, useGame } from '../../store/gameStore';
import { effectBus } from '../../store/effects';
import { useUi } from '../../store/uiStore';
import { ROOM_CONTENT, TIER_NAME } from '../../content/rooms';
import { roomScene } from '../../world/slots/roomScene';
import { Slot3D } from '../../ui/Slot3D';
import { Icon3D } from '../../ui/Icon3D';
import { money, priceText } from '../../ui/format';
import { useReducedMotion } from '../../ui/hooks';
import { useDialogFocus } from '../../ui/useDialogFocus';

const TIERS: RoomTier[] = [1, 2, 3];

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-col rounded-[14px] border-2 border-ink bg-creamLight px-2.5 py-1.5" style={{ boxShadow: '0 3px 0 #2B2420' }}>
      <span className="truncate text-[10px] font-bold uppercase tracking-[0.08em] text-muted">{label}</span>
      <span className="display truncate text-[22px] leading-tight">{value}</span>
    </div>
  );
}

function Sheet({ id, desktop }: { id: RoomId; desktop: boolean }) {
  const s = useGame((g) => g.state);
  const close = useUi((u) => u.closeRoom);
  const reduced = useReducedMotion();
  const owned = roomTier(s, id);
  const [view, setView] = useState<RoomTier>(Math.min(3, owned + 1) as RoomTier);
  const [intro, setIntro] = useState<'zoom' | 'pop'>('zoom');
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(rootRef, { initial: closeRef, onEscape: close });

  // After building, show off the new tier.
  useEffect(
    () =>
      effectBus.on((e) => {
        if (e.type === 'built' && e.room === id) {
          setIntro('pop');
          setView(e.tier);
        }
      }),
    [id],
  );

  const c = ROOM_CONTENT[id];
  const rule = roomRule(id);
  const dark = id === 'generator' && !generatorFuelled(s) && owned > 0 && view <= owned;
  const factory = useMemo(() => roomScene({ kind: id, level: view, dark, intro, reducedMotion: reduced }), [id, view, dark, intro, reduced]);
  const viewRule = tierRule(id, view);

  const subline = owned ? `${c.kind} · Tier ${owned} ${TIER_NAME[owned as RoomTier]}` : `${c.kind} · Empty slot`;
  const previewLabel = view <= owned ? (view === owned ? 'Built' : `Tier ${view}`) : `Preview: ${TIER_NAME[view]}`;

  // The call to action for the tier on view.
  let cta: { text: string; enabled: boolean };
  if (view <= owned) cta = { text: owned === 3 ? 'Fully upgraded' : view === owned ? `${TIER_NAME[view]} · built` : 'Already better than this', enabled: false };
  else if (view > owned + 1) cta = { text: `${owned ? 'Upgrade' : 'Build'} to ${TIER_NAME[(owned + 1) as RoomTier]} first`, enabled: false };
  else {
    const blocked = buildBlocker(s, id);
    const verb = owned ? 'Upgrade' : 'Build';
    const price = priceText(viewRule.cash, viewRule.gold);
    const lock = roomLock(s, id);
    if (lock === 'airlock') cta = { text: 'Build the airlock first', enabled: false };
    else if (lock === 'depth') cta = { text: `Reach ${rule.needsDepth} m first`, enabled: false };
    else if (blocked === 'cash') cta = { text: `${verb} · need ${money(viewRule.cash - s.cash)} more`, enabled: false };
    else if (blocked === 'gold') cta = { text: `${verb} · need ${viewRule.gold - s.gold} more gold`, enabled: false };
    else cta = { text: `${verb} · ${price}`, enabled: true };
  }

  const pickTier = (t: RoomTier) => {
    if (t === view) return;
    setIntro('pop');
    setView(t);
  };

  const body = (
    <section
      data-slot-opaque
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-title"
      className={
        desktop
          ? 'panel-cream flex max-h-[calc(100vh-48px)] w-[560px] animate-pop flex-col overflow-y-auto rounded-[26px] px-5 pb-5 pt-4'
          : 'flex h-full animate-sheet-up flex-col overflow-y-auto rounded-t-[26px] border-t-2 border-tan bg-gradient-to-b from-creamLight to-creamDark px-4 pb-4 pt-2'
      }
      style={desktop ? undefined : { boxShadow: '0 -10px 24px rgba(0,0,0,0.4)' }}
    >
      {!desktop && <span aria-hidden className="mx-auto mb-2 block h-1.5 w-12 shrink-0 rounded-full bg-tanUnder" />}
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="room-title" className="m-0 text-[30px] leading-tight">
            {c.name}
          </h2>
          <p className="m-0 text-[14px] font-bold text-muted">{subline}</p>
        </div>
        <button ref={closeRef} type="button" aria-label="Close" className="btn btn-glass h-11 w-11 shrink-0 rounded-[14px] p-0 text-[20px] text-ink" style={{ background: 'rgba(43,36,32,0.08)', borderColor: 'rgba(43,36,32,0.2)' }} onClick={close}>
          <span aria-hidden>✕</span>
        </button>
      </div>

      <div className="relative mt-4 shrink-0 rounded-[20px] border-2 border-ink bg-[#3A281C] px-1.5 pb-1.5 pt-4" style={{ boxShadow: '0 4px 0 #2B2420' }}>
        <span className="absolute -top-3.5 left-3 z-10 rounded-full border-2 border-ink bg-ink px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-creamLight">
          {previewLabel}
        </span>
        <Slot3D
          factory={factory}
          label={`${c.name}, ${TIER_NAME[view]} tier`}
          className={`w-full rounded-[14px] ${desktop ? 'h-[236px]' : 'h-[178px]'}`}
          style={{ background: dark ? '#1B1512' : '#5C3D26' }}
        />
      </div>

      <div role="radiogroup" aria-label="Tier" className="mt-4 grid shrink-0 grid-cols-3 gap-2">
        {TIERS.map((t) => {
          const r = tierRule(id, t);
          const on = t === view;
          const status = t <= owned ? 'Owned' : priceText(r.cash, r.gold);
          return (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => pickTier(t)}
              className="flex min-h-[76px] flex-col items-start rounded-[16px] border-2 border-ink px-2.5 py-2 text-left transition-transform active:translate-y-0.5"
              style={{
                background: on ? 'linear-gradient(180deg,#FFD866,#E8B530)' : '#FFF8E6',
                boxShadow: on ? '0 4px 0 #7A5410' : '0 3px 0 #2B2420',
              }}
            >
              <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-muted" style={on ? { color: '#5E4410' } : undefined}>
                Tier {t}
              </span>
              <span className="text-[15px] font-extrabold leading-tight">{TIER_NAME[t]}</span>
              <span className="tnum mt-auto text-[12px] font-bold leading-tight">{status}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid shrink-0 grid-cols-3 gap-2">
        <Stat label={c.stat.label} value={c.stat.values[view - 1]!} />
        <Stat label="Survival" value={`+${viewRule.survival}%`} />
        <Stat label="Comfort" value={c.comfort[view - 1]!} />
      </div>
      <p className="m-0 mt-3 text-[15px] font-medium leading-snug">{c.blurbs[view - 1]}</p>
      {id === 'generator' && owned > 0 && !generatorFuelled(s) && (
        <p className="m-0 mt-2 flex items-center gap-2 rounded-[14px] bg-red/10 px-2.5 py-1.5 text-[13px] font-bold text-red">
          <Icon3D icon="item:barrel" px={28} />
          No fuel: it counts half. Burns 1 oil a day; Mo sells barrels.
        </p>
      )}
      {rule.luxury && owned === 0 && <p className="m-0 mt-2 text-[13px] font-bold text-muted">Luxury rooms are paid for in gold bars.</p>}

      <div className="mt-auto pt-4">
        <button type="button" className="btn btn-cta w-full text-[15px]" disabled={!cta.enabled} onClick={() => dispatch({ type: 'build', room: id })}>
          <span className="tnum">{cta.text}</span>
        </button>
      </div>
    </section>
  );

  if (desktop)
    return (
      <div
        ref={rootRef}
        data-slot-layer
        data-slot-dim="0.72"
        className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(14,20,19,0.72)] p-6"
        onPointerDown={(e) => e.target === e.currentTarget && close()}
      >
        {body}
      </div>
    );
  return (
    <div ref={rootRef} data-slot-layer className="absolute inset-0 z-40 bg-[rgba(14,20,19,0.5)] pt-3">
      {body}
    </div>
  );
}

/** Build / upgrade sheet for one room, with a live preview of each tier. */
export function RoomSheet({ desktop }: { desktop: boolean }) {
  const room = useUi((u) => u.room);
  if (!room) return null;
  return <Sheet key={room} id={room} desktop={desktop} />;
}
