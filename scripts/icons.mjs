// Renders the app icons (PNG) from an SVG with the installed Chromium.
// Run: node scripts/icons.mjs
import { createRequire } from 'node:module';
// Playwright is not a project dependency: use the one installed on the machine.
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync } from 'node:fs';

const rays = Array.from({ length: 20 }, (_, i) => {
  const a0 = (i / 20) * Math.PI * 2;
  const a1 = a0 + Math.PI / 20;
  const p = (a) => `${256 + Math.cos(a) * 400},${256 + Math.sin(a) * 400}`;
  return `<path d="M256 256 L${p(a0)} L${p(a1)} Z" fill="#F3D27A"/>`;
}).join('');

/** `pad` shrinks the clock for maskable icons (safe zone is the inner 80%). */
const svg = (pad) => {
  const r = 150 * pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect width="512" height="512" fill="#E8B530"/>${rays}
  <circle cx="256" cy="${256 + 14 * pad}" r="${r}" fill="#7A5410"/>
  <circle cx="256" cy="256" r="${r}" fill="#FFF8E6" stroke="#2B2420" stroke-width="${16 * pad}"/>
  <path d="M256 256 L256 ${256 - r * 0.86} A${r * 0.86} ${r * 0.86} 0 0 0 ${256 - r * 0.86} 256 Z" fill="#B4432F"/>
  <path d="M256 256 L${256 - r * 0.5} ${256 - r * 0.32}" stroke="#2B2420" stroke-width="${18 * pad}" stroke-linecap="round"/>
  <path d="M256 256 V${256 - r * 0.74}" stroke="#2B2420" stroke-width="${14 * pad}" stroke-linecap="round"/>
  <circle cx="256" cy="256" r="${14 * pad}" fill="#2B2420"/>
  <circle cx="256" cy="${256 - r - 22 * pad}" r="${20 * pad}" fill="#E8B530" stroke="#2B2420" stroke-width="${8 * pad}"/>
</svg>`;
};

const out = new URL('../public/icons/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, size, pad] of [
  ['icon-192.png', 192, 1],
  ['icon-512.png', 512, 1],
  ['maskable-512.png', 512, 0.78],
  ['apple-touch-icon.png', 180, 0.9],
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>html,body{margin:0}svg{width:${size}px;height:${size}px;display:block}</style>${svg(pad)}`);
  await page.screenshot({ path: out + name });
}
await browser.close();
console.log('icons written to public/icons');
