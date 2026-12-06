import { useEffect, useRef } from 'react';
import { CAMERA } from '../../engine/cameras';
import { GRID, LAYER_RULES } from '../../game/config';
import { layerStrip } from '../../ui/tokens';
import type { DigWorld } from '../../world/dig/DigWorld';

const MARKS = [0, 3, 10, 25, 50];
const COS = Math.cos((CAMERA.dig.pitch * Math.PI) / 180);

/**
 * Depth ruler (left) and layer strip (right), pinned to the soil and kept in
 * sync with the camera by writing styles directly (no React renders per frame).
 */
export function DepthRuler({ world, left, right }: { world: DigWorld; left: number; right: number }) {
  const rulerRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const badgeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(
    () =>
      world.onView((v) => {
        const ground = v.depthToScreen(0);
        const bottom = v.depthToScreen(GRID.rows);
        const top = Math.max(0, ground);
        const meter = v.pxPerTile * COS;
        for (const el of [rulerRef.current, stripRef.current]) {
          if (!el) continue;
          el.style.top = `${top}px`;
          el.style.height = `${Math.max(0, Math.min(v.height, bottom) - top)}px`;
        }
        if (rulerRef.current) {
          rulerRef.current.style.backgroundSize = `100% 100%, 10px ${meter}px`;
          rulerRef.current.style.backgroundPosition = `0 0, right 0 top ${ground - top}px`;
        }
        MARKS.forEach((m, i) => {
          const el = badgeRefs.current[i];
          if (!el) return;
          const y = v.depthToScreen(m);
          el.style.transform = `translateY(${y - top + 3}px)`;
          el.style.visibility = y >= ground - 1 && y < v.height - 8 ? 'visible' : 'hidden';
        });
        LAYER_RULES.forEach((l, i) => {
          const el = barRefs.current[i];
          if (!el) return;
          const a = v.depthToScreen(l.from) - top;
          const b = v.depthToScreen(Math.min(l.to, GRID.rows)) - top;
          el.style.transform = `translateY(${a + 2}px)`;
          el.style.height = `${Math.max(0, b - a - 4)}px`;
        });
      }),
    [world],
  );

  return (
    <>
      <div
        ref={rulerRef}
        aria-hidden
        className="pointer-events-none absolute left-0 overflow-hidden"
        style={{
          width: left,
          backgroundImage:
            'linear-gradient(90deg,rgba(26,19,17,0.96),rgba(36,26,22,0.92)),repeating-linear-gradient(180deg,rgba(255,248,230,0.22) 0 1px,transparent 1px 100%)',
          backgroundRepeat: 'no-repeat, repeat-y',
          boxShadow: 'inset -2px 0 0 rgba(0,0,0,0.35)',
        }}
      >
        {MARKS.map((m, i) => (
          <span
            key={m}
            ref={(el) => void (badgeRefs.current[i] = el)}
            className={`ruler-badge absolute top-0 ${left < 56 ? 'right-1 !px-[5px] !text-[11px]' : 'right-1.5'}`}
          >
            {m} m
          </span>
        ))}
      </div>
      <div
        ref={stripRef}
        aria-hidden
        className="pointer-events-none absolute right-0 overflow-hidden"
        style={{ width: right, background: 'linear-gradient(90deg,rgba(36,26,22,0.95),rgba(26,19,17,0.95))' }}
      >
        {LAYER_RULES.map((l, i) => (
          <div
            key={l.id}
            ref={(el) => void (barRefs.current[i] = el)}
            className="absolute top-0"
            style={{
              left: right > 20 ? 6 : 3,
              right: right > 20 ? 6 : 3,
              borderRadius: right > 20 ? 7 : 4,
              background: `linear-gradient(90deg,${layerStrip[l.id][0]},${layerStrip[l.id][1]})`,
            }}
          />
        ))}
      </div>
    </>
  );
}
