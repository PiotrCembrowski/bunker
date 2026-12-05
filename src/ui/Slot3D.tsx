import { useEffect, useRef, type CSSProperties } from 'react';
import { slotRenderer, type SlotFactory } from '../engine/slots';

interface Props {
  /** Builds the slot's scene; memoise it (a new factory rebuilds the scene). */
  factory: SlotFactory;
  className?: string;
  style?: CSSProperties;
  /** Accessible description of what the 3D view shows. */
  label?: string;
}

/**
 * A live 3D view anchored to this element, drawn by the shared slot renderer.
 * The element itself is an empty box: give it a size.
 */
export function Slot3D({ factory, className, style, label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => slotRenderer.add(ref.current!, factory), [factory]);
  return <div ref={ref} className={className} style={style} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}
