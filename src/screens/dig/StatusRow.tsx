import { useGame } from '../../store/gameStore';
import { useUi } from '../../store/uiStore';
import { TOOLS } from '../../game/config';
import { layerAt } from '../../game/grid';
import { TOOL_CONTENT } from '../../content/tools';
import { LAYER_NAME } from '../../content/finds';
import { Icon3D } from '../../ui/Icon3D';
import { RarityDot } from '../../ui/primitives';

/** Status card (tool, last find / hint) and the mustard depth gauge. */
export function StatusRow({ compact }: { compact?: boolean }) {
  const equipped = useGame((g) => g.state.tools.equipped);
  const depth = useGame((g) => g.state.maxDepth);
  const status = useUi((u) => u.status);
  const tier = TOOLS.findIndex((t) => t.id === equipped) + 1;
  const tool = TOOL_CONTENT[equipped];
  const layer = LAYER_NAME[layerAt(Math.max(0, depth - 1)).id];

  return (
    <div className={`flex shrink-0 gap-3 ${compact ? 'px-2.5 py-2' : 'p-3'}`} style={{ background: 'linear-gradient(180deg,#241A16,#120D0B)' }}>
      <div role="status" aria-live="polite" className="panel-cream flex min-w-0 flex-1 flex-col justify-center gap-[3px] rounded-2xl px-3.5 py-1.5">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
          <Icon3D icon={`item:${tool.model}`} px={24} style={{ margin: '-4px 0' }} />
          {tool.name} · Tier {tier} of {TOOLS.length}
        </span>
        <span className={`flex min-w-0 items-center gap-2 font-extrabold ${compact ? 'text-[15px]' : 'text-[17px]'}`}>
          <RarityDot rarity={status.dot} />
          <span className="truncate">{status.title}</span>
        </span>
        <span className={`text-muted ${compact ? 'line-clamp-1 text-[12px]' : 'line-clamp-2 text-[13px]'}`}>{status.sub}</span>
      </div>
      <div
        className={`btn-primary flex shrink-0 flex-col items-center justify-center rounded-2xl ${compact ? 'w-[92px]' : 'w-[120px]'}`}
        aria-label={`Depth ${depth} metres, ${layer}`}
        role="img"
      >
        <span className="text-[11px] font-extrabold uppercase tracking-[0.08em]">Depth</span>
        <span className={`display tnum leading-none ${compact ? 'text-[26px]' : 'text-[32px]'}`}>{depth} m</span>
        <span className="text-[11px] font-bold">{depth ? layer : 'Surface'}</span>
      </div>
    </div>
  );
}
