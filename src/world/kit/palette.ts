/** Colours used by the 3D models (from lastshelter-models.js `C`). */
export const C = {
  mustard: '#E8B530',
  mustardD: '#C8931A',
  red: '#B4432F',
  redD: '#8E3424',
  teal: '#2E9C93',
  tealD: '#1A6B65',
  turq: '#7FD1C4',
  cream: '#F6EBCF',
  creamL: '#FFF8E6',
  ink: '#2B2420',
  night: '#1B2422',
  green: '#8CFF3F',
  grass: '#7FB069',
  grassD: '#5E8F4D',
  skin: '#F2C9A0',
  wood: '#8A4C2C',
  woodL: '#C49F6A',
  steel: '#9AA0A6',
  steelD: '#6B675E',
  gold: '#E8B530',
  /** Polished gold used by treasures and coins. */
  goldBright: '#F2C14A',
} as const;

/** Radioactive green — the only colour allowed to glow (selective bloom). */
export const GLOW_HEX = 0x8cff3f;
