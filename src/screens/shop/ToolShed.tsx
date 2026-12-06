import type { ReactNode } from 'react';
import { PUMP, TOOLS, type ToolId } from '../../game/config';
import { nextTool, toolStatus, type ToolStatus } from '../../game/economy';
import { dispatch, useGame } from '../../store/gameStore';
import { TOOL_CONTENT } from '../../content/tools';
import { Icon3D } from '../../ui/Icon3D';
import { money } from '../../ui/format';
import { ShopFrame } from './ShopFrame';

function Pips({ n, of = 5 }: { n: number; of?: number }) {
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`Power ${n} of ${of}`}>
      {Array.from({ length: of }, (_, i) => (
        <span
          key={i}
          className="h-2.5 w-4 rounded-full"
          style={
            i < n
              ? { background: 'linear-gradient(180deg,#FFD866,#CC9618)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.6), 0 0 0 1.5px #7A5410' }
              : { background: '#E2D2AE', boxShadow: 'inset 0 1px 2px rgba(90,64,40,0.4)' }
          }
        />
      ))}
    </span>
  );
}

function Card({
  icon,
  name,
  blurb,
  badge,
  pips,
  action,
  note,
  dim,
}: {
  icon: string;
  name: string;
  blurb: string;
  badge?: string;
  pips?: number;
  action: ReactNode;
  note?: string;
  dim?: boolean;
}) {
  return (
    <li
      className={`flex gap-3 rounded-[20px] border-2 p-2.5 ${badge ? 'border-teal bg-mint/60' : 'border-tan/40 bg-creamLight/70'}`}
      style={{ boxShadow: badge ? '0 3px 0 #1A6B65' : '0 2px 0 rgba(138,106,67,0.25)' }}
    >
      <Icon3D icon={icon} px={84} className={`well shrink-0 rounded-[16px] ${dim ? 'opacity-60 grayscale-[0.6]' : ''}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2">
          <h3 className="m-0 truncate text-[19px] leading-tight">{name}</h3>
          {badge && (
            <span className="shrink-0 rounded-full bg-tealDeep px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.08em] text-creamLight" style={{ boxShadow: '0 2px 0 #0C3633' }}>
              {badge}
            </span>
          )}
        </div>
        <p className="m-0 mt-0.5 text-[13px] font-semibold leading-snug text-muted">{blurb}</p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="flex min-w-0 flex-col gap-1">
            {pips !== undefined && <Pips n={pips} />}
            {note && <span className={`text-[12px] font-bold leading-tight ${dim ? 'text-muted' : 'text-red'}`}>{note}</span>}
          </div>
          {action}
        </div>
      </div>
    </li>
  );
}

const btn = 'btn min-h-[40px] shrink-0 rounded-[14px] px-3 text-[13px]';

function ToolAction({ id, status, cash, gold }: { id: ToolId; status: ToolStatus; cash: number; gold: number }) {
  const t = TOOLS.find((x) => x.id === id)!;
  const name = TOOL_CONTENT[id].name;
  const priceText = (
    <span className="tnum">
      {money(t.price)}
      {t.goldPrice > 0 && ` + ${t.goldPrice} gold`}
    </span>
  );
  switch (status) {
    case 'equipped':
      return (
        <button type="button" className={`${btn} btn-secondary`} disabled>
          In hand
        </button>
      );
    case 'owned':
      return (
        <button type="button" className={`${btn} btn-secondary`} onClick={() => dispatch({ type: 'equip', tool: id })}>
          Equip<span className="sr-only"> the {name}</span>
        </button>
      );
    case 'buyable': {
      const ok = cash >= t.price && gold >= t.goldPrice;
      return (
        <button type="button" className={`${btn} btn-primary`} disabled={!ok} onClick={() => dispatch({ type: 'buyTool', tool: id })}>
          Buy {priceText}
          <span className="sr-only">: the {name}</span>
        </button>
      );
    }
    case 'locked':
      return (
        <button type="button" className={btn} disabled>
          <span aria-hidden>🔒</span> {priceText}
          <span className="sr-only">: the {name}, locked until you own the tool before it</span>
        </button>
      );
  }
}

function shortfall(id: ToolId, status: ToolStatus, cash: number, gold: number): string | undefined {
  const t = TOOLS.find((x) => x.id === id)!;
  if (status === 'locked') {
    const prev = TOOLS[TOOLS.indexOf(t) - 1];
    return prev ? `Buy the ${TOOL_CONTENT[prev.id].name.toLowerCase()} first` : undefined;
  }
  if (status !== 'buyable') return undefined;
  if (cash < t.price) return `${money(t.price - cash)} short`;
  if (gold < t.goldPrice) return `${t.goldPrice - gold} gold short · Mo sells gold`;
  return undefined;
}

/** The tool shed: tools are bought in order; the pump is separate. */
export function ToolShed({ desktop, onClose }: { desktop: boolean; onClose(): void }) {
  const s = useGame((g) => g.state);
  const owned = s.tools.owned.length;
  const next = nextTool(s);

  const header = (
    <div className="mt-2 flex items-center gap-2 text-[13px] font-bold">
      <span className="rounded-full bg-tealEdge/50 px-3 py-1 text-creamLight">
        {owned} of {TOOLS.length} owned
      </span>
      {next && <span className="text-mint">Next up: {TOOL_CONTENT[next.id].name}</span>}
    </div>
  );

  return (
    <ShopFrame id="tools" title="Tool shed" subtitle="Better tools dig deeper, faster." header={header} desktop={desktop} onClose={onClose}>
      <ul className={`m-0 grid list-none gap-2.5 p-0 ${desktop ? 'grid-cols-1' : ''}`}>
        {TOOLS.map((t) => {
          const st = toolStatus(s, t.id);
          const c = TOOL_CONTENT[t.id];
          return (
            <Card
              key={t.id}
              icon={`item:${c.model}`}
              name={c.name}
              blurb={c.blurb}
              badge={st === 'equipped' ? 'Equipped' : undefined}
              pips={t.tier}
              dim={st === 'locked'}
              note={shortfall(t.id, st, s.cash, s.gold)}
              action={<ToolAction id={t.id} status={st} cash={s.cash} gold={s.gold} />}
            />
          );
        })}
        <Card
          icon="item:pump"
          name="Water pump"
          blurb="Drains flooded tiles. Clay is full of groundwater."
          badge={s.tools.pump ? 'Owned' : undefined}
          note={!s.tools.pump && s.cash < PUMP.price ? `${money(PUMP.price - s.cash)} short` : undefined}
          action={
            s.tools.pump ? (
              <button type="button" className={`${btn} btn-secondary`} disabled>
                Owned
              </button>
            ) : (
              <button type="button" className={`${btn} btn-primary`} disabled={s.cash < PUMP.price} onClick={() => dispatch({ type: 'buyPump' })}>
                Buy <span className="tnum">{money(PUMP.price)}</span>
                <span className="sr-only">: the water pump</span>
              </button>
            )
          }
        />
      </ul>
    </ShopFrame>
  );
}
