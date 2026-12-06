import { useEffect, useRef } from 'react';
import { DioramaView, type DioramaViewOpts } from '../world/DioramaView';
import { useReducedMotion } from '../ui/hooks';

/** The voxel diorama on its own transparent canvas, sized by its box. */
export function Diorama({ mode, minutes, label, className = '' }: { mode: DioramaViewOpts['mode']; minutes?: number; label: string; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<DioramaView | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const v = new DioramaView(canvasRef.current!, { mode, minutes, reducedMotion: reduced });
    viewRef.current = v;
    return () => {
      v.dispose();
      viewRef.current = null;
    };
    // Built once per mode; minutes and motion are pushed in below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (viewRef.current) viewRef.current.reducedMotion = reduced;
  }, [reduced]);
  useEffect(() => {
    if (minutes !== undefined) viewRef.current?.setMinutes(minutes);
  }, [minutes]);

  return (
    <div role="img" aria-label={label} className={`relative ${className}`}>
      <canvas ref={canvasRef} className="absolute inset-0 block" />
    </div>
  );
}
