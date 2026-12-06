# Last Shelter

A darkly comic, cosy 2.5D bunker builder. Dig down through the back garden, sell
what you find to Mo, and build the best bunker you can before the Doomsday
Clock hits midnight (30 in-game days, about 45 minutes).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests, including a short headless balance check
npm run lint
npm run typecheck
npm run build      # production build + service worker (installable, works offline)
npm run preview    # serve the build
```

## Handy URLs

- `?debug`: lil-gui and frame stats in a production build (always on with the dev server).
- `?seed=123`: start a fresh run with a fixed seed (ignores the save).
- `?gallery`: the model gallery (dev server only).

## Saving

The run saves itself to `localStorage` (`last-shelter:save`) every few seconds
and when the tab is hidden. Saves are versioned; `src/game/save.ts` holds the
migrations from older versions.

## Balance

`src/game/sim.ts` is a headless bot that plays whole runs through the game
reducer. To print the full table (24 seeds at 1.2, 2, 3 and 4.5 taps a second):

```bash
BALANCE=1 npx vitest run src/game/sim.test.ts
```

Tile HP (`HP` in `src/game/config.ts`) and room survival points are the main
dials.

## App icons

```bash
node scripts/icons.mjs   # regenerates public/icons/*.png
```
