import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { rarityColour, type Rarity } from './tokens';
import { Icon3D } from './Icon3D';

type Variant = 'primary' | 'cta' | 'secondary' | 'glass';

export function Button({
  variant = 'primary',
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={`btn btn-${variant} ${className}`} {...rest} />;
}

/** Dark inset pill with an overlapping 3D icon (HUD currencies). */
export function CurrencyChip({ icon, label, value, compact }: { icon: string; label: string; value: string; compact?: boolean }) {
  const h = compact ? 34 : 44;
  const iconPx = compact ? 38 : 50;
  return (
    <div
      className="well-dark relative flex items-center rounded-[14px]"
      style={{ height: h, paddingLeft: compact ? 29 : 40, paddingRight: compact ? 8 : 14 }}
    >
      <Icon3D
        icon={icon}
        px={iconPx}
        className="pointer-events-none absolute"
        style={{ left: compact ? -7 : -6, top: compact ? -4 : -6, filter: 'drop-shadow(0 3px 3px rgba(0,0,0,0.45))' }}
      />
      <span className="sr-only">{label}: </span>
      <span className="tnum font-extrabold text-creamLight" style={{ fontSize: compact ? 14 : 17 }}>
        {value}
      </span>
    </div>
  );
}

/** Glossy survival bar: red under 40%, mustard under 75%, teal from 75%. */
export function SurvivalBar({ value, className = '' }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(100, value));
  const fill =
    v < 40 ? 'linear-gradient(180deg,#EE7A5E,#B4432F)' : v < 75 ? 'linear-gradient(180deg,#FFD866,#CC9618)' : 'linear-gradient(180deg,#5FC4BA,#1A6B65)';
  return (
    <div
      role="meter"
      aria-label="Survival rating"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      className={`h-5 rounded-full p-0.5 ${className}`}
      style={{ background: '#0B100F', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.8)' }}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500"
        style={{ width: `${Math.max(v, 4)}%`, background: fill, boxShadow: 'inset 0 2px 0 rgba(255,255,255,0.45)', opacity: v > 0 ? 1 : 0.35 }}
      />
    </div>
  );
}

export function RarityDot({ rarity, size = 13 }: { rarity: Rarity | 'hint' | 'warn'; size?: number }) {
  const bg = rarity === 'hint' ? '#E8B530' : rarity === 'warn' ? '#B4432F' : rarityColour[rarity];
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: bg,
        boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.25), inset 0 2px 0 rgba(255,255,255,0.5), 0 0 0 2px #2B2420',
      }}
    />
  );
}

export function Panel({ tone = 'cream', className = '', children }: { tone?: 'cream' | 'dark'; className?: string; children: ReactNode }) {
  return <div className={`panel-${tone} ${className}`}>{children}</div>;
}
