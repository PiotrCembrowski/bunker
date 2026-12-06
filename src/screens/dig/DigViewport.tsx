import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { DigWorld, type DigLayout } from '../../world/dig/DigWorld';
import { GRID } from '../../game/config';
import { getGame, useGame } from '../../store/gameStore';
import { useUi } from '../../store/uiStore';
import { minutesLeft } from '../../game/state';
import { nightBlend } from '../../game/time';
import { DepthRuler } from './DepthRuler';
import { TileList } from './TileList';
import { installDevTools } from './devTools';

/** Blend two #RRGGBB colours. */
function mix(a: string, b: string, t: number): string {
  const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t)).join(',')})`;
}

const INSETS: Record<DigLayout, { left: number; right: number }> = {
  mobile: { left: 44, right: 12 },
  desktop: { left: 64, right: 40 },
};

/**
 * Hosts the dig world's canvas plus its DOM overlays. The world lives as long
 * as this component; arrow keys move a tile cursor and Space / Enter digs.
 */
export function DigViewport({ layout, active = true, className = '' }: { layout: DigLayout; active?: boolean; className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [world, setWorld] = useState<DigWorld | null>(null);
  const insets = INSETS[layout];

  useEffect(() => {
    const host = hostRef.current!;
    const w = new DigWorld(host, { layout });
    w.setInsets(INSETS[layout]);
    w.onOilTap = (x, y) => useUi.getState().openModal({ kind: 'derrick', x, y });
    setWorld(w);
    const removeDev = installDevTools(w);
    if (import.meta.env.DEV) (window as unknown as { __dig?: DigWorld }).__dig = w;
    return () => {
      removeDev();
      w.dispose();
      setWorld(null);
    };
    // The world is created once; layout changes go through setLayout below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    world?.setLayout(layout);
    world?.setInsets(INSETS[layout]);
  }, [world, layout]);

  useEffect(() => world?.setActive(active), [world, active]);
  // Rounded so the clock's ticks don't re-render this every time.
  const night = useGame((g) => Math.round((g.state.phase === 'ended' ? 1 : nightBlend(minutesLeft(g.state))) * 20) / 20);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!world || e.target !== e.currentTarget) return;
    const g = getGame();
    const c = world.cursor ?? g.digger ?? { x: GRID.shaftCol, y: 0 };
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (move) {
      e.preventDefault();
      const x = Math.max(0, Math.min(GRID.cols - 1, c.x + move[0]!));
      const y = Math.max(0, Math.min(GRID.rows - 1, c.y + move[1]!));
      world.setCursor(world.cursor ? { x, y } : c);
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!world.cursor) world.setCursor(c);
      else world.digAt(world.cursor.x, world.cursor.y);
    } else if (e.key === 'Escape') {
      world.setCursor(null);
    }
  };

  return (
    <div
      ref={hostRef}
      tabIndex={0}
      role="application"
      aria-roledescription="dig site"
      aria-label="Dig site. Tap a tile next to the shaft to dig. With a keyboard, use the arrow keys to choose a tile and Space to dig."
      onKeyDown={onKey}
      onFocus={(e) => {
        if (e.target === e.currentTarget && world && !world.cursor) {
          const g = getGame();
          world.setCursor(g.digger ?? { x: GRID.shaftCol, y: 0 });
        }
      }}
      onBlur={(e) => {
        if (e.target === e.currentTarget) world?.setCursor(null);
      }}
      className={`relative overflow-hidden focus-visible:outline-offset-[-3px] ${className}`}
      style={{ background: `linear-gradient(180deg,${mix('#9FD57F', '#22384A', night)} 0%,${mix('#86C46A', '#1A2C3A', night)} 40%,#120D0B 40%)` }}
    >
      {world && <DepthRuler world={world} left={insets.left} right={insets.right} />}
      {world && <TileList onDig={(x, y) => world.digAt(x, y)} />}
    </div>
  );
}
