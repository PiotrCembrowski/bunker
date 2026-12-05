import { useEffect, useRef } from 'react';
import { useUi, type Tab } from '../store/uiStore';
import { Icon3D } from '../ui/Icon3D';

const COPY: Record<Exclude<Tab, 'dig'>, { title: string; icon: string; text: string; milestone: number }> = {
  pawn: {
    title: 'Pawn shop',
    icon: 'item:coins',
    text: 'Mo is still polishing the counter. Selling finds, gold and oil opens in the next milestone. Your finds are safe in your bag.',
    milestone: 3,
  },
  tools: {
    title: 'Tool shed',
    icon: 'item:pickaxe',
    text: 'The shed door is jammed. Pickaxes, jackhammers and the water pump go on sale in the next milestone.',
    milestone: 3,
  },
  bunker: {
    title: 'Your bunker',
    icon: 'room:airlock:1',
    text: 'Planning permission pending. Building rooms arrives two milestones from now.',
    milestone: 4,
  },
};

/** Placeholder sheet for screens that arrive in later milestones. */
export function ComingSoon({ tab }: { tab: Exclude<Tab, 'dig'> }) {
  const setTab = useUi((u) => u.setTab);
  const c = COPY[tab];
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), [tab]);
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(14,20,19,0.72)] p-4"
      onKeyDown={(e) => e.key === 'Escape' && setTab('dig')}
    >
      <section role="dialog" aria-modal="true" aria-labelledby="soon-title" className="panel-cream w-full max-w-[360px] rounded-[22px] p-5 text-center">
        <Icon3D icon={c.icon} px={96} className="mx-auto" />
        <h2 id="soon-title" className="m-0 mt-1 text-[28px]">
          {c.title}
        </h2>
        <p className="mt-2 text-[15px] text-muted">{c.text}</p>
        <p className="mt-1 text-[12px] font-bold uppercase tracking-[0.06em] text-muted">Milestone {c.milestone}</p>
        <button ref={closeRef} type="button" className="btn btn-primary mt-4 w-full" onClick={() => setTab('dig')}>
          Back to digging
        </button>
      </section>
    </div>
  );
}
