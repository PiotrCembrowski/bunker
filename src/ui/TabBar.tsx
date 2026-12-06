import { useUi, type Tab } from '../store/uiStore';
import { Icon3D } from './Icon3D';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dig', label: 'Dig', icon: 'item:shovel' },
  { id: 'bunker', label: 'Bunker', icon: 'room:airlock:1' },
  { id: 'pawn', label: 'Pawn', icon: 'item:coins' },
  { id: 'tools', label: 'Tools', icon: 'item:pickaxe' },
];

/** Mobile tab bar (84 px): the active tab is a raised mustard pill. */
export function TabBar() {
  const tab = useUi((u) => u.tab);
  const setTab = useUi((u) => u.setTab);
  return (
    <nav aria-label="Main" className="hud-bar relative z-20 shrink-0 border-b-0 border-t-[3px] border-t-pit pb-[env(safe-area-inset-bottom)]">
      <ul className="m-0 grid h-[84px] list-none grid-cols-4 items-center gap-1.5 px-2 py-0">
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <li key={t.id} className="flex justify-center">
              <button
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setTab(t.id)}
                className={`flex h-[62px] w-full max-w-[92px] flex-col items-center justify-center gap-0.5 rounded-[18px] text-[12px] font-extrabold uppercase tracking-[0.04em] ${
                  active ? 'btn-primary border-2' : 'text-cream/85'
                }`}
              >
                <Icon3D icon={t.icon} px={34} style={{ filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.4))', margin: '-2px 0' }} />
                {t.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
