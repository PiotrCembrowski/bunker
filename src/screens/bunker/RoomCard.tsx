import { useMemo } from 'react';
import type { RoomId, RoomTier } from '../../game/config';
import { canPay, generatorFuelled, nextTier, roomLock, roomRule, roomTier } from '../../game/bunker';
import type { GameState } from '../../game/types';
import { ROOM_CONTENT, TIER_NAME, TIER_NUMERAL } from '../../content/rooms';
import { roomScene } from '../../world/slots/roomScene';
import { Slot3D } from '../../ui/Slot3D';
import { Icon3D } from '../../ui/Icon3D';
import { priceText } from '../../ui/format';
import { useReducedMotion } from '../../ui/hooks';

function TierPips({ tier }: { tier: number }) {
  return (
    <span aria-hidden className="flex gap-[3px]">
      {[1, 2, 3].map((i) => (
        <span key={i} className="h-[9px] w-[9px] rounded-[2px] border-[1.5px] border-ink" style={{ background: i <= tier ? '#2E9C93' : '#FFF8E6' }} />
      ))}
    </span>
  );
}

function BuiltCard({ id, tier, dark, compact, onOpen }: { id: RoomId; tier: RoomTier; dark: boolean; compact: boolean; onOpen(): void }) {
  const reduced = useReducedMotion();
  const c = ROOM_CONTENT[id];
  const factory = useMemo(() => roomScene({ kind: id, level: tier, dark, reducedMotion: reduced }), [id, tier, dark, reduced]);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative flex h-full min-h-0 flex-col overflow-hidden rounded-[16px] border-2 border-ink bg-creamLight text-left transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
      style={{ boxShadow: '0 4px 0 #2B2420, 0 8px 14px rgba(0,0,0,0.35)' }}
    >
      {/* A strip above the 3D window, not over it: slots draw above the page. */}
      {dark && (
        <span
          className={`shrink-0 border-b-2 border-ink bg-red text-center font-extrabold uppercase text-creamLight ${compact ? 'py-px text-[9px] tracking-[0.08em]' : 'py-0.5 text-[11px] tracking-[0.1em]'}`}
          style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(0,0,0,0.12) 0 6px, transparent 6px 12px)' }}
        >
          No fuel
        </span>
      )}
      <Slot3D factory={factory} className="min-h-[44px] w-full flex-1" style={{ background: dark ? '#1B1512' : '#3A281C' }} />
      <span className={`flex shrink-0 items-center gap-1.5 border-t-2 border-ink ${compact ? 'px-2 py-1.5' : 'px-3 py-2'}`}>
        <span className={`min-w-0 flex-1 font-extrabold leading-tight ${compact ? 'text-[12px]' : 'text-[15px]'}`}>{c.short}</span>
        {compact ? (
          <TierPips tier={tier} />
        ) : (
          <span className="shrink-0 text-[12px] font-bold text-muted">
            {TIER_NUMERAL[tier]} · {TIER_NAME[tier]}
          </span>
        )}
        {/* The visible text is the start of the name; this finishes the sentence. */}
        <span className="sr-only">{compact ? `, ${TIER_NAME[tier]} tier` : ''}. Open to upgrade.</span>
      </span>
    </button>
  );
}

function EmptyCard({ s, id, compact, onOpen }: { s: GameState; id: RoomId; compact: boolean; onOpen(): void }) {
  const c = ROOM_CONTENT[id];
  const rule = roomRule(id);
  const lock = roomLock(s, id);
  const next = nextTier(s, id)!;
  const afford = canPay(s, next.rule);
  const price = priceText(next.rule.cash, next.rule.gold);
  const sub = lock === 'depth' ? `Reach ${rule.needsDepth} m` : price;
  const border = rule.luxury ? 'rgba(232,181,48,0.85)' : lock ? 'rgba(255,248,230,0.3)' : 'rgba(255,248,230,0.6)';
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-full min-h-0 flex-col items-center justify-center gap-1 rounded-[16px] px-1.5 text-center text-creamLight transition-colors hover:bg-black/40"
      style={{ border: `2px dashed ${border}`, background: 'rgba(0,0,0,0.3)' }}
    >
      {lock ? (
        <span aria-hidden className={`${compact ? 'text-[16px]' : 'text-[20px]'} opacity-80`}>
          🔒
        </span>
      ) : rule.luxury ? (
        <Icon3D icon="item:ingot" px={compact ? 30 : 40} />
      ) : (
        <span
          aria-hidden
          className={`flex items-center justify-center rounded-full border-2 border-mustardEdge font-extrabold text-ink ${compact ? 'h-6 w-6 text-[16px]' : 'h-8 w-8 text-[20px]'}`}
          style={{ background: 'linear-gradient(180deg,#FFD866,#CC9618)', boxShadow: '0 2px 0 #7A5410' }}
        >
          +
        </span>
      )}
      <span className={`font-extrabold leading-tight ${compact ? 'text-[12px]' : 'text-[15px]'}`}>{c.short}</span>
      <span className={`tnum font-bold leading-tight ${compact ? 'text-[11px]' : 'text-[14px]'}`} style={{ color: lock ? 'rgba(255,248,230,0.6)' : afford ? '#F3D27A' : '#FFB5A3' }}>
        {sub}
      </span>
      <span className="sr-only">
        , empty slot. {lock === 'airlock' ? 'Build the airlock first.' : lock === 'depth' ? `Reach ${rule.needsDepth} metres first.` : afford ? 'Open to build.' : 'Not enough yet.'}
      </span>
    </button>
  );
}

export function RoomCard({ s, id, compact, onOpen }: { s: GameState; id: RoomId; compact: boolean; onOpen(): void }) {
  const tier = roomTier(s, id);
  if (!tier) return <EmptyCard s={s} id={id} compact={compact} onOpen={onOpen} />;
  const dark = id === 'generator' && !generatorFuelled(s);
  return <BuiltCard id={id} tier={tier} dark={dark} compact={compact} onOpen={onOpen} />;
}
