import { useRef, type ReactNode } from 'react';
import { useDialogFocus } from '../../ui/useDialogFocus';

interface Props {
  id: string;
  title: string;
  subtitle: string;
  /** Extra header content under the title (Mo and his speech bubble, counters). */
  header?: ReactNode;
  /** Sticky footer (Sell everything). */
  footer?: ReactNode;
  desktop: boolean;
  onClose(): void;
  children: ReactNode;
}

/**
 * The shell shared by the pawn shop and the tool shed: a teal header, a
 * scrolling cream body and an optional sticky footer. On mobile it fills the
 * area above the tab bar; on desktop it is a modal dialog over the dig site.
 */
export function ShopFrame({ id, title, subtitle, header, footer, desktop, onClose, children }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useDialogFocus(rootRef, { initial: closeRef, trap: desktop, onEscape: onClose });

  const panel = (
    <section
      ref={desktop ? undefined : rootRef}
      data-slot-opaque
      role={desktop ? 'dialog' : 'region'}
      aria-modal={desktop || undefined}
      aria-labelledby={`${id}-title`}
      className={
        desktop
          ? 'panel-cream flex max-h-[min(860px,calc(100vh-48px))] w-[600px] animate-pop flex-col overflow-hidden rounded-[26px]'
          : 'flex h-full flex-col overflow-hidden bg-gradient-to-b from-creamLight to-creamDark'
      }
    >
      <header
        className="relative shrink-0 px-4 pb-3 pt-3 text-creamLight"
        style={{
          background: 'linear-gradient(180deg,#2E9C93 0%,#1A6B65 100%)',
          borderBottom: '3px solid #0C3633',
          boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.25)',
        }}
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 id={`${id}-title`} className="m-0 text-[28px] leading-tight" style={{ textShadow: '0 2px 0 #0C3633' }}>
              {title}
            </h2>
            <p className="m-0 mt-0.5 text-[14px] font-semibold text-mint">{subtitle}</p>
          </div>
          <button ref={closeRef} type="button" aria-label={`Close ${title}`} className="btn btn-glass h-11 w-11 shrink-0 rounded-[14px] p-0 text-[20px]" onClick={onClose}>
            <span aria-hidden>✕</span>
          </button>
        </div>
        {header}
      </header>
      <div data-slot-clip className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
        {children}
      </div>
      {footer && (
        <footer className="shrink-0 border-t-2 border-tanUnder/60 bg-creamDark px-4 pb-4 pt-3" style={{ boxShadow: '0 -6px 12px rgba(90,64,40,0.12)' }}>
          {footer}
        </footer>
      )}
    </section>
  );

  if (desktop)
    return (
      <div
        ref={rootRef}
        data-slot-layer
        data-slot-dim="0.72"
        className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(14,20,19,0.72)] p-6"
        onPointerDown={(e) => e.target === e.currentTarget && onClose()}
      >
        {panel}
      </div>
    );
  return (
    <div data-slot-layer className="absolute inset-0 z-30">
      {panel}
    </div>
  );
}
