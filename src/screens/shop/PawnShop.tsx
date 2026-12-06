import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FINDS, type FindId } from '../../game/config';
import { bagValue, findPrice, goldBuyPrice } from '../../game/economy';
import { dispatch, useGame } from '../../store/gameStore';
import { effectBus } from '../../store/effects';
import { FIND_CONTENT, LAYER_NAME, RARITY_LABEL } from '../../content/finds';
import { MO_BOUGHT_OIL, MO_SOLD_GOLD, moAfterSale, moGreeting } from '../../content/mo';
import { moScene } from '../../world/slots/moScene';
import { Slot3D } from '../../ui/Slot3D';
import { Icon3D } from '../../ui/Icon3D';
import { RarityDot } from '../../ui/primitives';
import { money, plural } from '../../ui/format';
import { useReducedMotion } from '../../ui/hooks';
import { ShopFrame } from './ShopFrame';

const RARITY_ORDER = { legendary: 0, epic: 1, rare: 2, common: 3 } as const;

function Change({ share }: { share: number }) {
  const p = Math.round(share * 100);
  if (p === 0) return <span className="text-[12px] font-bold text-cream/70">steady</span>;
  const up = p > 0;
  return (
    <span className={`tnum text-[12px] font-extrabold ${up ? 'text-turquoise' : 'text-coral'}`}>
      <span aria-hidden>{up ? '▲' : '▼'}</span>
      <span className="sr-only">{up ? 'up' : 'down'}</span> {Math.abs(p)}%
    </span>
  );
}

function Row({ icon, title, sub, action }: { icon: string; title: string; sub: ReactNode; action: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-[18px] border-2 border-tan/40 bg-creamLight/70 py-2 pl-2 pr-2.5" style={{ boxShadow: '0 2px 0 rgba(138,106,67,0.25)' }}>
      <Icon3D icon={icon} px={52} className="well shrink-0 rounded-[14px]" />
      <div className="min-w-0 flex-1">
        <p className="m-0 truncate text-[16px] font-extrabold leading-tight">{title}</p>
        <p className="m-0 mt-0.5 flex items-center gap-1.5 text-[13px] font-semibold text-muted">{sub}</p>
      </div>
      {action}
    </li>
  );
}

/** Mo's Pawn & Bait: sell finds, gold and oil at today's prices; buy oil. */
export function PawnShop({ desktop, onClose }: { desktop: boolean; onClose(): void }) {
  const s = useGame((g) => g.state);
  const reduced = useReducedMotion();
  const sales = useRef(0);
  const [line, setLine] = useState<string | null>(null);

  const finds = useMemo(
    () =>
      (Object.entries(s.bag) as [FindId, number][])
        .filter(([id, n]) => n > 0 && !FINDS[id].gold && !FINDS[id].oil)
        .sort(([a], [b]) => RARITY_ORDER[FINDS[a].rarity] - RARITY_ORDER[FINDS[b].rarity] || FINDS[b].value - FINDS[a].value),
    [s.bag],
  );
  const total = bagValue(s);
  const bagEmpty = !finds.length && !s.gold && !s.oil;

  useEffect(
    () =>
      effectBus.on((e) => {
        if (e.type === 'sold') {
          setLine(moAfterSale(e.cash, sales.current++));
        } else if (e.type === 'bought' && e.item === 'oil') {
          setLine(MO_BOUGHT_OIL);
        } else if (e.type === 'bought' && e.item === 'gold') {
          setLine(MO_SOLD_GOLD);
        }
      }),
    [],
  );

  const moFactory = useMemo(() => moScene({ reducedMotion: reduced }), [reduced]);
  const canBuyOil = s.cash >= s.market.oil;

  const header = (
    <>
      <div className="mt-2 flex items-end gap-2">
        <Slot3D factory={moFactory} label="Mo, the pawnbroker, behind his counter" className="h-[132px] w-[146px] shrink-0" />
        <p
          aria-live="polite"
          className="panel-cream relative mb-3 min-h-[60px] flex-1 rounded-[18px] px-3.5 py-2.5 text-[15px] font-semibold leading-snug"
        >
          <span aria-hidden className="absolute -left-[9px] bottom-4 h-4 w-4 rotate-45 border-b-2 border-l-2 border-tan bg-creamLight" />
          {line ?? moGreeting(s.market, bagEmpty)}
        </p>
      </div>
      <div className="panel-dark mt-1 flex items-center gap-3 rounded-[18px] px-3 py-2" aria-label="Market today" role="group">
        <span className="hidden text-[11px] font-bold uppercase leading-tight tracking-[0.08em] text-mint sm:block">
          Market
          <br />
          today
        </span>
        <div className="flex items-center gap-1.5">
          <Icon3D icon="item:ingot" px={30} />
          <div className="flex flex-col leading-none">
            <span className="tnum text-[16px] font-extrabold">
              {money(s.market.gold)}
              <span className="sr-only"> per gold bar</span>
            </span>
            <Change share={s.market.goldChange} />
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Icon3D icon="item:barrel" px={30} />
          <div className="flex flex-col leading-none">
            <span className="tnum text-[16px] font-extrabold">
              {money(s.market.oil)}
              <span className="sr-only"> per oil barrel</span>
            </span>
            <Change share={s.market.oilChange} />
          </div>
        </div>
        <button
          type="button"
          className="btn btn-secondary ml-auto min-h-[38px] rounded-[14px] px-3 text-[12px]"
          disabled={!canBuyOil}
          onClick={() => dispatch({ type: 'buyOil' })}
        >
          Buy oil
        </button>
      </div>
    </>
  );

  const footer = (
    <button
      type="button"
      className="btn btn-cta w-full text-[15px]"
      disabled={!total.finds && !s.gold}
      onClick={() => dispatch({ type: 'sellAll' })}
    >
      Sell everything · <span className="tnum">{money(total.cash)}</span>
    </button>
  );

  return (
    <ShopFrame id="pawn" title="Mo’s Pawn & Bait" subtitle="Cash for your junk since 1957" header={header} footer={footer} desktop={desktop} onClose={onClose}>
      <h3 className="m-0 mb-2 flex items-baseline justify-between text-[20px]">
        Your finds
        <span className="font-ui text-[13px] font-bold text-muted">
          {plural(total.finds, 'item')}
          {s.market.finds !== 1 && (
            <>
              {' · '}Mo pays {s.market.finds > 1 ? '+' : '−'}
              {Math.round(Math.abs(s.market.finds - 1) * 100)}%
            </>
          )}
        </span>
      </h3>
      {bagEmpty && (
        <div className="well flex flex-col items-center rounded-[18px] px-4 py-6 text-center">
          <Icon3D icon="item:shovel" px={64} />
          <p className="m-0 mt-1 text-[16px] font-extrabold">Your bag is empty</p>
          <p className="m-0 mt-1 text-[14px] text-muted">Dig something up. Mo buys almost anything.</p>
        </div>
      )}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {finds.map(([id, n]) => {
          const f = FINDS[id];
          const c = FIND_CONTENT[id];
          const price = findPrice(s, id);
          return (
            <Row
              key={id}
              icon={`item:${c.model}`}
              title={`${c.name}${n > 1 ? ` ×${n}` : ''}`}
              sub={
                <>
                  <RarityDot rarity={f.rarity} size={10} />
                  {RARITY_LABEL[f.rarity]} · {LAYER_NAME[f.layer]}
                </>
              }
              action={
                <button
                  type="button"
                  className="btn btn-primary min-h-[42px] shrink-0 rounded-[14px] px-3 text-[14px]"
                  onClick={() => dispatch({ type: 'sell', find: id })}
                >
                  <span className="sr-only">Sell one {c.name} for </span>
                  <span className="tnum">{money(price)}</span>
                </button>
              }
            />
          );
        })}
        <Row
          icon="item:ingot"
          title={s.gold ? `Gold ×${s.gold}` : 'Gold'}
          sub={
            <>
              Mo pays {money(s.market.gold)}, asks {money(goldBuyPrice(s))}
            </>
          }
          action={
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                className="btn btn-secondary min-h-[42px] rounded-[14px] px-2.5 text-[13px]"
                disabled={s.cash < goldBuyPrice(s)}
                onClick={() => dispatch({ type: 'buyGold', amount: 1 })}
              >
                Buy<span className="sr-only"> 1 gold for {money(goldBuyPrice(s))}</span>
              </button>
              {s.gold > 0 && (
                <button
                  type="button"
                  className="btn btn-primary min-h-[42px] rounded-[14px] px-2.5 text-[13px]"
                  onClick={() => dispatch({ type: 'sellGold', amount: 1 })}
                >
                  Sell<span className="sr-only"> 1 gold for {money(s.market.gold)}</span>
                </button>
              )}
              {s.gold > 1 && (
                <button
                  type="button"
                  className="btn btn-primary min-h-[42px] rounded-[14px] px-2.5 text-[13px]"
                  onClick={() => dispatch({ type: 'sellGold' })}
                >
                  <span className="sr-only">Sell </span>All
                  <span className="sr-only">
                    {' '}
                    {s.gold} gold for {money(s.gold * s.market.gold)}
                  </span>
                </button>
              )}
            </div>
          }
        />
        {s.oil > 0 && (
          <Row
            icon="item:barrel"
            title={`Oil barrels ×${s.oil}`}
            sub={<>Generator fuel. Not in “Sell everything”.</>}
            action={
              <button
                type="button"
                className="btn btn-primary min-h-[42px] shrink-0 rounded-[14px] px-3 text-[14px]"
                onClick={() => dispatch({ type: 'sellOil', amount: 1 })}
              >
                <span className="sr-only">Sell one oil barrel for </span>
                <span className="tnum">{money(s.market.oil)}</span>
              </button>
            }
          />
        )}
      </ul>
      {(total.finds > 0 || s.gold > 0) && (
        <p className="m-0 mt-3 text-center text-[12px] font-semibold text-muted">“Sell everything” sells your finds and gold. Oil stays in the shed.</p>
      )}
    </ShopFrame>
  );
}
