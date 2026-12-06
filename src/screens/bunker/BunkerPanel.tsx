import { BunkerGrid } from './BunkerGrid';

/** Desktop right-hand panel beside the dig site. */
export function BunkerPanel() {
  return (
    <section
      aria-label="Your bunker"
      className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[22px]"
      style={{ boxShadow: '0 0 0 2px rgba(255,255,255,0.12), 0 14px 30px rgba(0,0,0,0.5)' }}
    >
      <BunkerGrid compact={false} />
    </section>
  );
}
