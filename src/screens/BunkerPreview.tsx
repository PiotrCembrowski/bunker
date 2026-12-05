const SLOTS: { name: string; cost: string; luxury?: boolean }[] = [
  { name: 'Airlock', cost: '$400' },
  { name: 'Bunks', cost: '$600' },
  { name: 'Food & garden', cost: '$900' },
  { name: 'Water', cost: '$1,000' },
  { name: 'Generator', cost: '$1,500' },
  { name: 'Air filtration', cost: '$1,800' },
  { name: 'Medical bay', cost: '$2,400' },
  { name: 'Workshop', cost: '$1,500' },
  { name: 'Comms room', cost: 'Reach 25 m' },
  { name: 'Arcade', cost: '10 gold', luxury: true },
  { name: 'Mini cinema', cost: '25 gold', luxury: true },
  { name: 'Gold toilet', cost: '50 gold', luxury: true },
];

/** Desktop right panel until the bunker arrives (milestone 4): the empty plan. */
export function BunkerPreview() {
  return (
    <section aria-label="Your bunker" className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[22px]" style={{ boxShadow: '0 0 0 2px rgba(255,255,255,0.12), 0 14px 30px rgba(0,0,0,0.5)' }}>
      <header className="flex h-[62px] shrink-0 items-center gap-3 px-5" style={{ background: 'linear-gradient(180deg,#FFF8E6,#F2E3C0)', borderBottom: '2px solid #8A6A43' }}>
        <h2 className="m-0 text-[28px] leading-none" style={{ textShadow: '0 2px 0 rgba(138,106,67,0.35)' }}>
          Your bunker
        </h2>
        <span className="ml-auto text-[13px] font-bold text-muted">0 of 12 rooms</span>
        <button type="button" className="btn btn-primary h-10" disabled title="Arrives in milestone 4">
          Build mode
        </button>
      </header>
      <div className="grid flex-1 grid-cols-3 gap-3 overflow-auto p-4" style={{ background: 'linear-gradient(180deg,#5C3D26 0%,#3A281C 100%)' }}>
        {SLOTS.map((s) => (
          <div
            key={s.name}
            className="flex min-h-[110px] flex-col items-center justify-center gap-1 rounded-2xl text-center text-creamLight"
            style={{
              border: `2px dashed ${s.luxury ? 'rgba(232,181,48,0.75)' : 'rgba(255,248,230,0.45)'}`,
              background: 'rgba(0,0,0,0.28)',
            }}
          >
            <span className="text-[14px] font-extrabold">{s.name}</span>
            <span className="text-[13px] font-bold opacity-80">{s.cost}</span>
          </div>
        ))}
      </div>
      <p className="m-0 shrink-0 px-5 py-3 text-[14px] font-semibold text-creamLight" style={{ background: '#241A16' }}>
        Building rooms arrives in milestone 4. Start digging: shallow junk pays for the airlock.
      </p>
    </section>
  );
}
