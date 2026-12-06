/**
 * v2 design tokens (three.js style). Tailwind imports these; the bevelled
 * component recipes (buttons, panels, wells, chips) live in index.css.
 */

export const color = {
  mustard: '#E8B530',
  mustardLight: '#FFD866',
  mustardDark: '#CC9618',
  mustardEdge: '#7A5410',
  mustardUnder: '#8E6514',
  red: '#B4432F',
  redLight: '#E06B52',
  redDark: '#96351F',
  coral: '#FF8C6E',
  teal: '#2E9C93',
  tealDeep: '#1A6B65',
  tealEdge: '#0C3633',
  turquoise: '#7FD1C4',
  mint: '#C9F1EA',
  cream: '#F6EBCF',
  creamLight: '#FFF8E6',
  creamDark: '#F2E3C0',
  tan: '#8A6A43',
  tanUnder: '#B8966A',
  ink: '#2B2420',
  muted: '#6B5A48',
  night: '#1B2422',
  slate: '#36463F',
  slateDark: '#1C2624',
  pit: '#0B100F',
  earth: '#120D0B',
  earthLight: '#241A16',
  radioactive: '#8CFF3F',
} as const;

export type LayerId = 'topsoil' | 'clay' | 'rock' | 'deepRock' | 'bedrock';

/** Layer strip gradients from the desktop artboard. */
export const layerStrip: Record<LayerId, [string, string]> = {
  topsoil: ['#9A6C43', '#5C3D26'],
  clay: ['#D0825A', '#8A4C2C'],
  rock: ['#ABA698', '#6B675E'],
  deepRock: ['#64636F', '#33323B'],
  bedrock: ['#3B3644', '#1A1720'],
};

export const layerColour: Record<LayerId, string> = {
  topsoil: '#7A5233',
  clay: '#B5653A',
  rock: '#8C877C',
  deepRock: '#4B4A55',
  bedrock: '#2A2630',
};

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';

export const rarityColour: Record<Rarity, string> = {
  common: '#A79C88',
  rare: '#2E9C93',
  epic: '#E8B530',
  legendary: '#8CFF3F',
};

export const font = {
  display: ['Fraunces', 'Georgia', 'serif'],
  ui: ['Rubik', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
} as const;

export const breakpoint = {
  /** Desktop side-by-side layout from this width up. */
  desktop: 1024,
} as const;

export const layout = {
  hudMobile: 112,
  tabBar: 84,
  headerDesktop: 82,
} as const;
