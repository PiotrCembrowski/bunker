import { useMemo } from 'react';
import { useGame } from '../../store/gameStore';
import { GRID } from '../../game/config';
import { getTile, layerAt, tileView } from '../../game/grid';
import { LAYER_NAME } from '../../content/finds';
import type { TileView } from '../../game/types';

const SHOWN: TileView[] = ['canDig', 'cracked', 'breaking', 'flooded'];
const VIEW_TEXT: Partial<Record<TileView, string>> = { cracked: 'cracked', breaking: 'about to break', flooded: 'flooded' };

/**
 * Keyboard and screen-reader access to the dig: one button per tile you can
 * act on. Visually hidden until a button inside it has focus.
 */
export function TileList({ onDig }: { onDig(x: number, y: number): void }) {
  const tiles = useGame((g) => g.state.tiles);
  const items = useMemo(() => {
    const out: { x: number; y: number; label: string }[] = [];
    const s = { tiles };
    for (let y = 0; y < GRID.rows; y++)
      for (let x = 0; x < GRID.cols; x++) {
        const v = tileView(s, x, y);
        if (!SHOWN.includes(v)) continue;
        const t = getTile(s, x, y)!;
        const bits = [`${v === 'flooded' ? 'Pump' : 'Dig'} ${LAYER_NAME[layerAt(y).id].toLowerCase()}`, `column ${x + 1}`, `${y} m`];
        if (VIEW_TEXT[v]) bits.push(VIEW_TEXT[v]!);
        if (t.find && v !== 'flooded') bits.push('glinting');
        out.push({ x, y, label: bits.join(', ') });
      }
    return out;
  }, [tiles]);

  return (
    <nav aria-label="Diggable tiles" className="sr-only-focusable absolute inset-x-2 bottom-2 z-20 max-h-[45%] overflow-auto rounded-2xl panel-cream p-2">
      <ul className="m-0 grid list-none grid-cols-2 gap-1.5 p-0">
        {items.map((it) => (
          <li key={`${it.x}:${it.y}`}>
            <button type="button" className="w-full rounded-xl bg-white/60 px-2 py-1.5 text-left text-[13px] font-semibold" onClick={() => onDig(it.x, it.y)}>
              {it.label}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
