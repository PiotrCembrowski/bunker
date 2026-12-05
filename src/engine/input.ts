/**
 * Pointer gestures for the world canvas: tap vs drag (8 px / 300 ms), pinch,
 * wheel and hover. Coordinates are CSS px relative to the element.
 */
export interface GestureHandlers {
  onTap?(x: number, y: number, pointerType: string): void;
  onDrag?(dx: number, dy: number): void;
  onDragEnd?(): void;
  /** Pinch or ctrl+wheel: multiply zoom by `factor` around (x, y). */
  onZoom?(factor: number, x: number, y: number): void;
  /** Plain wheel: pan by a pixel delta. */
  onWheelPan?(dx: number, dy: number): void;
  /** Mouse hover; null when the pointer leaves. */
  onHover?(p: { x: number; y: number } | null): void;
}

const TAP_PX = 8;
const TAP_MS = 300;

export function attachGestures(el: HTMLElement, h: GestureHandlers): () => void {
  const pointers = new Map<number, { x: number; y: number }>();
  let start: { x: number; y: number; t: number; id: number } | null = null;
  let dragging = false;
  let pinchDist = 0;

  const local = (e: PointerEvent | WheelEvent) => {
    const r = el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    el.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.set(e.pointerId, p);
    if (pointers.size === 1) {
      start = { ...p, t: performance.now(), id: e.pointerId };
      dragging = false;
    } else if (pointers.size === 2) {
      start = null; // a pinch is never a tap
      const [a, b] = [...pointers.values()];
      pinchDist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
    }
  };

  const move = (e: PointerEvent) => {
    const p = local(e);
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === 'mouse') h.onHover?.(p);
      return;
    }
    const prev = pointers.get(e.pointerId)!;
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      if (pinchDist > 0 && d > 0) h.onZoom?.(d / pinchDist, (a!.x + b!.x) / 2, (a!.y + b!.y) / 2);
      pinchDist = d;
      return;
    }
    if (start && !dragging && Math.hypot(p.x - start.x, p.y - start.y) > TAP_PX) dragging = true;
    if (dragging) h.onDrag?.(p.x - prev.x, p.y - prev.y);
    if (e.pointerType === 'mouse') h.onHover?.(p);
  };

  const up = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    const p = local(e);
    pointers.delete(e.pointerId);
    if (start && start.id === e.pointerId) {
      const quick = performance.now() - start.t <= TAP_MS;
      if (!dragging && quick && e.type === 'pointerup') h.onTap?.(p.x, p.y, e.pointerType);
      if (dragging) h.onDragEnd?.();
    }
    if (pointers.size === 0) {
      start = null;
      dragging = false;
    }
  };

  const leave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && !pointers.size) h.onHover?.(null);
  };

  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    const p = local(e);
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    if (e.ctrlKey) h.onZoom?.(Math.exp(-e.deltaY * unit * 0.01), p.x, p.y);
    else h.onWheelPan?.(e.deltaX * unit, e.deltaY * unit);
  };

  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', leave);
  el.addEventListener('wheel', wheel, { passive: false });
  return () => {
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    el.removeEventListener('pointerleave', leave);
    el.removeEventListener('wheel', wheel);
  };
}
