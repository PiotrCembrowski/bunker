import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';
import { color, soil, rarity, radius, shadow, font, breakpoint } from './src/ui/tokens';

const soilColours = Object.fromEntries(
  Object.entries(soil).flatMap(([layer, c]) => [
    [`${layer}`, c.front],
    [`${layer}-top`, c.top],
    [`${layer}-side`, c.side],
    [`${layer}-speckle`, c.speckle],
  ]),
);

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    screens: {
      sm: '480px',
      desk: `${breakpoint.desktop}px`,
    },
    extend: {
      colors: {
        ...color,
        soil: soilColours,
        rarity: Object.fromEntries(Object.entries(rarity).map(([k, v]) => [k, v.colour])),
      },
      fontFamily: {
        display: [...font.display],
        ui: [...font.ui],
      },
      borderRadius: { ...radius },
      borderWidth: { 3: '3px' },
      boxShadow: {
        'ink-3': shadow.ink3,
        'ink-4': shadow.ink4,
        'ink-5': shadow.ink5,
        'ink-6': shadow.ink6,
        'night-5': shadow.night5,
      },
      keyframes: {
        shake: {
          '0%,100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-2px) rotate(-1deg)' },
          '75%': { transform: 'translateX(2px) rotate(1deg)' },
        },
        glint: {
          '0%,100%': { opacity: '0.55', transform: 'scale(0.85) rotate(0deg)' },
          '50%': { opacity: '1', transform: 'scale(1.05) rotate(20deg)' },
        },
        spin: { to: { transform: 'rotate(360deg)' } },
        pulseRing: {
          '0%': { opacity: '0.9', transform: 'scale(1)' },
          '100%': { opacity: '0', transform: 'scale(1.4)' },
        },
      },
      animation: {
        shake: 'shake 160ms ease-in-out',
        glint: 'glint 1.8s ease-in-out infinite',
        'spin-slow': 'spin 24s linear infinite',
        'pulse-ring': 'pulseRing 1.4s ease-out infinite',
      },
    },
  },
  plugins: [
    plugin(({ addUtilities, addBase }) => {
      addUtilities({
        '.halftone': {
          backgroundImage: 'radial-gradient(rgba(43,36,32,0.08) 1px, transparent 1.3px)',
          backgroundSize: '6px 6px',
        },
        '.halftone-strong': {
          backgroundImage: 'radial-gradient(rgba(43,36,32,0.10) 1px, transparent 1.3px)',
          backgroundSize: '6px 6px',
        },
        '.halftone-light': {
          backgroundImage: 'radial-gradient(rgba(246,235,207,0.07) 1px, transparent 1.3px)',
          backgroundSize: '6px 6px',
        },
        '.font-soft': { fontVariationSettings: "'SOFT' 100" },
        '.tnum': { fontVariantNumeric: 'tabular-nums' },
      });
      addBase({
        ':focus-visible': {
          outline: `3px solid ${color.tealDeep}`,
          outlineOffset: '3px',
        },
      });
    }),
  ],
} satisfies Config;
