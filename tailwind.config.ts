import type { Config } from 'tailwindcss';
import plugin from 'tailwindcss/plugin';
import { color, rarityColour, layerColour, font, breakpoint } from './src/ui/tokens';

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
        rarity: rarityColour,
        layer: layerColour,
      },
      fontFamily: {
        display: [...font.display],
        ui: [...font.ui],
      },
      keyframes: {
        toastIn: {
          '0%': { opacity: '0', transform: 'translateY(-12px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        sheetUp: {
          '0%': { transform: 'translateY(40px)', opacity: '0.4' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        spinSlow: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        pop: {
          '0%': { transform: 'scale(0.9)' },
          '60%': { transform: 'scale(1.06)' },
          '100%': { transform: 'scale(1)' },
        },
      },
      animation: {
        'toast-in': 'toastIn 220ms cubic-bezier(.2,.9,.3,1.2) both',
        pop: 'pop 260ms ease-out',
        'spin-slow': 'spinSlow 40s linear infinite',
        'sheet-up': 'sheetUp 260ms cubic-bezier(.2,.9,.3,1) both',
      },
    },
  },
  plugins: [
    plugin(({ addUtilities }) => {
      addUtilities({
        '.font-soft': { fontVariationSettings: "'SOFT' 100" },
        '.tnum': { fontVariantNumeric: 'tabular-nums' },
      });
    }),
  ],
} satisfies Config;
