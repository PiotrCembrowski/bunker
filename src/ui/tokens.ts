/**
 * Design tokens — the single source of truth for colour, radius, shadow and type.
 * Tailwind (tailwind.config.ts) and the SVG art both import from here.
 * Values are taken from the design canvas in /design.
 */

export const color = {
  mustard: '#E8B530',
  mustardDark: '#C8931A',
  mustardLight: '#F3D27A',
  red: '#B4432F',
  redDark: '#8E3424',
  teal: '#2E9C93',
  tealBright: '#3FB0A6',
  tealDeep: '#1A6B65',
  tealShade: '#1F6E6A',
  turquoise: '#7FD1C4',
  cream: '#F6EBCF',
  creamLight: '#FFF8E6',
  sand: '#E7D8B4',
  sandDark: '#D9C597',
  track: '#E3D3AE',
  ink: '#2B2420',
  night: '#1B2422',
  nightShadow: '#0E1312',
  radioactive: '#8CFF3F',
  muted: '#6B5A48',
  mutedDark: '#4E4136',
  grass: '#7FB069',
  grassDark: '#5E8F4D',
  skin: '#F2C9A0',
  steel: '#B8BEC4',
  sky: '#F3D27A',
} as const;

export type LayerId = 'topsoil' | 'clay' | 'rock' | 'deepRock' | 'bedrock';

export interface SoilColours {
  front: string;
  top: string;
  side: string;
  speckle: string;
}

export const soil: Record<LayerId, SoilColours> = {
  topsoil: { front: '#7A5233', top: '#9A6C43', side: '#5C3D26', speckle: '#C9A26B' },
  clay: { front: '#B5653A', top: '#D0825A', side: '#8A4C2C', speckle: '#F2C9A0' },
  rock: { front: '#8C877C', top: '#ABA698', side: '#6B675E', speckle: '#5E5A52' },
  deepRock: { front: '#4B4A55', top: '#64636F', side: '#33323B', speckle: '#E8B530' },
  bedrock: { front: '#2A2630', top: '#3B3644', side: '#1A1720', speckle: '#5FB3B8' },
};

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export const rarity: Record<Rarity, { colour: string; label: string; onDark: boolean }> = {
  common: { colour: '#A79C88', label: 'Common', onDark: false },
  rare: { colour: '#2E9C93', label: 'Rare', onDark: false },
  epic: { colour: '#E8B530', label: 'Epic', onDark: false },
  legendary: { colour: '#8CFF3F', label: 'Legendary', onDark: true },
};

export const radius = {
  sm: '10px',
  md: '12px',
  lg: '14px',
  xl: '16px',
  '2xl': '18px',
  '3xl': '20px',
} as const;

export const outline = {
  thin: '2px',
  base: '3px',
} as const;

export const shadow = {
  /** Solid ink drop shadows, 3–6px. */
  ink3: `0 3px 0 ${color.ink}`,
  ink4: `0 4px 0 ${color.ink}`,
  ink5: `0 5px 0 ${color.ink}`,
  ink6: `0 6px 0 ${color.ink}`,
  night5: `0 5px 0 ${color.nightShadow}`,
  none: '0 0 0 transparent',
} as const;

export const font = {
  display: ['Fraunces', 'Georgia', 'serif'],
  ui: ['Rubik', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
} as const;

/** Halftone "worn print" dot pattern at a given ink alpha. */
export const halftone = (alpha = 0.08, size = 6) => ({
  backgroundImage: `radial-gradient(rgba(43,36,32,${alpha}) 1px, transparent 1.3px)`,
  backgroundSize: `${size}px ${size}px`,
});

export const breakpoint = {
  /** Desktop side-by-side layout from this width up. */
  desktop: 1024,
} as const;
