import { useEffect, useRef } from 'react';
import { useUi } from '../store/uiStore';
import { Icon3D } from '../ui/Icon3D';

/** Placeholder sheet for the bunker, which arrives in milestone 4. */
export function ComingSoon() {
  const setTab = useUi((u) => u.setTab);
  const c = {
    title: 'Your bunker',
    icon: 'room:airlock:1',
    text: 'Planning permission pending. Building rooms arrives in the next milestone.',
    milestone: 4,
  };
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => closeRef.current?.focus(), []);
  return (
    <div
      data-slot-layer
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
