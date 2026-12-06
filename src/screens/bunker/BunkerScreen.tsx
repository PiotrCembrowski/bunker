import { BunkerGrid } from './BunkerGrid';

/** Mobile Bunker tab: the card grid over the (paused) dig site. */
export function BunkerScreen() {
  return (
    <section data-slot-layer aria-label="Your bunker" className="absolute inset-0 z-30 flex flex-col" style={{ background: '#5C3D26' }}>
      <div
        aria-hidden
        className="h-3 shrink-0"
        style={{ background: 'linear-gradient(180deg,#7CC35A,#4E8F3A)', borderBottom: '3px solid #2F5B24' }}
      />
      <div className="min-h-0 flex-1">
        <BunkerGrid compact />
      </div>
    </section>
  );
}
