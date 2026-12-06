import type { CSSProperties } from 'react';
import { useIcon } from './hooks';

interface Props {
  /** Icon cache key, e.g. `item:cash`, `clock:15`, `room:airlock:1`. */
  icon: string;
  /** Rendered size in CSS px; the texture is rendered at 2×. */
  px: number;
  alt?: string;
  className?: string;
  style?: CSSProperties;
}

/** A cached 3D render of a game model, used as an image. */
export function Icon3D({ icon, px, alt = '', className, style }: Props) {
  const size = Math.min(256, Math.ceil((px * 2) / 32) * 32);
  const src = useIcon(icon, size);
  return src ? (
    <img src={src} alt={alt} width={px} height={px} draggable={false} className={className} style={style} />
  ) : (
    <span aria-hidden={alt ? undefined : true} role={alt ? 'img' : undefined} aria-label={alt || undefined} className={className} style={{ display: 'inline-block', width: px, height: px, ...style }} />
  );
}
