import { useEffect, type RefObject } from 'react';

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Dialog focus handling: moves focus into `root` (to `initial` if given) on
 * mount, returns it to the previously focused element on unmount, and, when
 * `trap` is set, keeps Tab / Shift+Tab inside the dialog. Escape calls `onEscape`.
 */
export function useDialogFocus(
  root: RefObject<HTMLElement | null>,
  o: { initial?: RefObject<HTMLElement | null>; trap?: boolean; onEscape?: () => void },
) {
  const { initial, trap = true, onEscape } = o;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = root.current;
    (initial?.current ?? el?.querySelector<HTMLElement>(FOCUSABLE) ?? el)?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (!el) return;
      if (e.key === 'Escape' && onEscape) {
        e.preventDefault();
        onEscape();
        return;
      }
      if (!trap || e.key !== 'Tab') return;
      const items = [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((n) => n.offsetParent !== null);
      if (!items.length) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (e.shiftKey && (document.activeElement === first || !el.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !el.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (prev?.isConnected) prev.focus({ preventScroll: true });
    };
    // Mount/unmount only; onEscape is read fresh via closure on each mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
