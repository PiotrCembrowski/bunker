import { useEffect, useState } from 'react';
import { ROOMS, type RoomId, type RoomTier } from '../../game/config';
import { builtCount, generatorFuelled, roomTier, suggestNext } from '../../game/bunker';
import { useGame } from '../../store/gameStore';
import { effectBus } from '../../store/effects';
import { builtGain, builtTitle, useUi } from '../../store/uiStore';
import { ROOM_CONTENT, TIER_NAME } from '../../content/rooms';
import { Icon3D } from '../../ui/Icon3D';
import { money } from '../../ui/format';
import { RoomCard } from './RoomCard';

interface Tip {
  title: string;
  sub: string;
  icon: 'hint' | 'fuel' | 'done';
  room?: RoomId;
}

function useTip(): Tip {
  const s = useGame((g) => g.state);
  const [built, setBuilt] = useState<{ room: RoomId; tier: RoomTier } | null>(null);
  useEffect(() => {
    let timer = 0;
    const off = effectBus.on((e) => {
      if (e.type !== 'built') return;
      setBuilt({ room: e.room, tier: e.tier });
      clearTimeout(timer);
      timer = window.setTimeout(() => setBuilt(null), 6000);
    });
    return () => {
      off();
      clearTimeout(timer);
    };
  }, []);
  // Freshly built: celebrate for a few seconds.
  if (built && roomTier(s, built.room) === built.tier)
    return {
      title: builtTitle(built.room, built.tier),
      sub: `Survival rating +${builtGain(built.room, built.tier)}%. ${built.tier < 3 ? 'Tap the room to upgrade it.' : 'It doesn’t get better than this.'}`,
      icon: 'done',
    };
  if (s.rooms.generator && !generatorFuelled(s))
    return {
      title: 'Generator has no fuel',
      sub: `It runs at half power. Buy oil from Mo (${money(s.market.oil)} a barrel), or reach bedrock for your own.`,
      icon: 'fuel',
      room: 'generator',
    };
  const next = suggestNext(s);
  if (!next) return { title: 'Every room is high-tech', sub: 'Smug, but earned. Keep digging for the bragging rights.', icon: 'done' };
  const c = ROOM_CONTENT[next.room];
  const what = next.tier === 1 ? c.name.toLowerCase() : `${c.short.toLowerCase()} to ${TIER_NAME[next.tier]}`;
  const title = `Next: ${next.tier === 1 ? '' : 'upgrade '}${what} (+${next.gain}%)`;
  let sub = 'Tap an empty slot to build. Tap a room to upgrade.';
  if (!next.affordable) {
    const cash = next.rule.cash - s.cash;
    const gold = next.rule.gold - s.gold;
    sub = `${cash > 0 ? `${money(cash)} to go` : `${gold} more gold`}. Sell your finds at Mo’s.`;
  }
  if (!s.rooms.airlock) sub = `Every bunker starts with a front door. ${sub}`;
  return { title, sub, icon: 'hint', room: next.room };
}

/**
 * The bunker as a 3 × 4 card grid: built rooms are live 3D windows, empty
 * slots are dashed frames with their price, luxury slots carry a gold bar.
 */
export function BunkerGrid({ compact }: { compact: boolean }) {
  const s = useGame((g) => g.state);
  const openRoom = useUi((u) => u.openRoom);
  const tip = useTip();
  const count = builtCount(s);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header
        className={`flex shrink-0 items-center gap-3 ${compact ? 'px-3 py-2.5' : 'h-[62px] px-5'}`}
        style={compact ? undefined : { background: 'linear-gradient(180deg,#FFF8E6,#F2E3C0)', borderBottom: '2px solid #8A6A43' }}
      >
        <h2
          className={`m-0 leading-none ${compact ? 'title-extrude text-[30px]' : 'text-[28px]'}`}
          style={compact ? undefined : { textShadow: '0 2px 0 rgba(138,106,67,0.35)' }}
        >
          Your bunker
        </h2>
        <span className={`ml-auto rounded-full text-[13px] font-bold ${compact ? 'bg-ink/80 px-3 py-1 text-creamLight' : 'text-muted'}`}>
          {count} of {ROOMS.length} rooms
        </span>
        {!compact && tip.room && (
          <button type="button" className="btn btn-primary h-10" onClick={() => openRoom(tip.room!)}>
            Build next
          </button>
        )}
      </header>
      <div
        className={`grid min-h-0 flex-1 grid-cols-3 grid-rows-4 ${compact ? 'gap-2 px-2.5 py-2' : 'gap-3 p-4'}`}
        style={{
          background:
            'radial-gradient(rgba(0,0,0,0.18) 1.5px, transparent 1.6px) 0 0 / 14px 14px, linear-gradient(180deg,#8A5534 0%,#6E4129 49.9%,#55535C 50%,#3D3C45 100%)',
        }}
      >
        {ROOMS.map((r) => (
          <RoomCard key={r.id} s={s} id={r.id} compact={compact} onOpen={() => openRoom(r.id)} />
        ))}
      </div>
      <div className={`shrink-0 ${compact ? 'px-2.5 pb-2.5 pt-2' : 'px-4 pb-4 pt-0'}`} style={{ background: '#3D3C45' }}>
        <button
          type="button"
          disabled={!tip.room}
          onClick={() => tip.room && openRoom(tip.room)}
          aria-live="polite"
          className={`panel-cream flex w-full items-center gap-3 rounded-[18px] text-left disabled:cursor-default ${compact ? 'px-3 py-2' : 'px-4 py-2.5'}`}
        >
          {tip.icon === 'fuel' ? (
            <Icon3D icon="item:barrel" px={compact ? 34 : 40} className="shrink-0" />
          ) : (
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-ink text-[17px] font-extrabold"
              style={{ background: tip.icon === 'done' ? '#7FD1C4' : 'linear-gradient(180deg,#FFD866,#E8B530)' }}
            >
              {tip.icon === 'done' ? '✓' : '!'}
            </span>
          )}
          <span className="min-w-0">
            <span className={`block font-extrabold leading-tight ${compact ? 'text-[15px]' : 'text-[16px]'}`}>{tip.title}</span>
            <span className={`block font-medium leading-snug text-muted ${compact ? 'text-[12.5px]' : 'text-[14px]'}`}>{tip.sub}</span>
          </span>
        </button>
      </div>
    </div>
  );
}
