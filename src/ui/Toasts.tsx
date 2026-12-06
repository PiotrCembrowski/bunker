import { useUi } from '../store/uiStore';
import { RARITY_LABEL, FIND_CONTENT } from '../content/finds';
import { Icon3D } from './Icon3D';
import { RarityDot } from './primitives';

/** Find toasts, stacked under the HUD. Announced politely to screen readers. */
export function Toasts() {
  const toasts = useUi((u) => u.toasts);
  const dismiss = useUi((u) => u.dismissToast);
  return (
    <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-2 z-30 flex flex-col items-center gap-2 px-3">
      {toasts.map((t) => (
        <button
          type="button"
          key={t.id}
          onClick={() => dismiss(t.id)}
          className="panel-cream pointer-events-auto flex w-full max-w-[340px] animate-toast-in items-center gap-3 rounded-2xl py-1.5 pl-1.5 pr-4 text-left"
        >
          {t.find && <Icon3D icon={`item:${FIND_CONTENT[t.find].model}`} px={44} className="well shrink-0 rounded-xl" />}
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-muted">
              {t.rarity && <RarityDot rarity={t.rarity} size={10} />}
              {t.kicker ?? `${t.rarity ? RARITY_LABEL[t.rarity] : 'Note'} find`}
            </span>
            <span className="truncate text-[16px] font-extrabold">{t.title}</span>
          </span>
          {t.sub && <span className="tnum ml-auto shrink-0 text-[15px] font-extrabold text-tealDeep">{t.sub}</span>}
        </button>
      ))}
    </div>
  );
}
