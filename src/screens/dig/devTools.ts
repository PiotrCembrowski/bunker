import { createDebug, DEBUG_ENABLED } from '../../engine/debug';
import { TOOLS, type ToolId } from '../../game/config';
import { newSeed } from '../../game/rng';
import { dispatch, getGame, useGame } from '../../store/gameStore';
import { clockControl } from '../../store/clock';
import { CLOCK } from '../../game/config';
import type { DigWorld } from '../../world/dig/DigWorld';

/**
 * Dev-only lil-gui panel for the dig site: renderer stats plus cheats for
 * testing (money, tools, pump, new seed). Absent from production unless ?debug.
 */
export function installDevTools(world: DigWorld): () => void {
  if (!DEBUG_ENABLED) return () => {};
  let disposed = false;
  let cleanup = () => {};
  void createDebug(world.engine).then((debug) => {
    if (!debug) return;
    if (disposed) return debug.dispose();
    const off = world.engine.onFrame(() => debug.update());
    const cheats = {
      tool: getGame().tools.equipped as ToolId,
      grant1k: () => dispatch({ type: 'devGrant', cash: 1000 }),
      grantGold: () => dispatch({ type: 'devGrant', gold: 10 }),
      pump: () => dispatch({ type: 'devGrant', pump: true }),
      grant10k: () => dispatch({ type: 'devGrant', cash: 10000 }),
      starter: () => dispatch({ type: 'devGrant', rooms: { airlock: 2, bunks: 1, food: 3, water: 1, generator: 1 } }),
      oil: () => dispatch({ type: 'devGrant', oil: 1 }),
      newRun: () => dispatch({ type: 'newGame', seed: newSeed() }),
      seed: getGame().seed,
    };
    const f = debug.gui.addFolder('Cheats');
    f.add(cheats, 'tool', TOOLS.map((t) => t.id)).name('equip tool').onChange((tool: ToolId) => dispatch({ type: 'devGrant', tool }));
    f.add(cheats, 'grant1k').name('+ $1,000');
    f.add(cheats, 'grantGold').name('+ 10 gold');
    f.add(cheats, 'pump').name('give water pump');
    f.add(cheats, 'grant10k').name('+ $10,000');
    f.add(cheats, 'oil').name('+ 1 oil');
    f.add(cheats, 'starter').name('starter bunker (5 rooms)');
    f.add(cheats, 'newRun').name('new run (new seed)');
    f.add(cheats, 'seed').name('seed').disable();
    // Time cheats poke the state directly: dev only.
    const patch = (p: Partial<ReturnType<typeof getGame>>) => useGame.setState({ state: { ...getGame(), ...p } });
    const time = {
      speed: clockControl.speed,
      eventNow: () => patch({ eventAt: getGame().dayProgress + 0.001, event: null }),
      nextDay: () => dispatch({ type: 'tick', dt: (1 - getGame().dayProgress) * CLOCK.secondsPerDay + 0.01 }),
      lastMinutes: () => patch({ day: CLOCK.days - 3, dayProgress: 0.5, clockOffset: 0 }),
      midnight: () => patch({ day: CLOCK.days, dayProgress: 0.99, clockOffset: 0, eventAt: null }),
    };
    const tf = debug.gui.addFolder('Time');
    tf.add(time, 'speed', [1, 4, 20, 60]).name('clock speed ×').onChange((v: number) => (clockControl.speed = Number(v)));
    tf.add(time, 'eventNow').name('radio event now');
    tf.add(time, 'nextDay').name('skip to next day');
    tf.add(time, 'lastMinutes').name('jump to 2 minutes left');
    tf.add(time, 'midnight').name('jump to seconds before midnight');
    const cam = debug.gui.addFolder('Dig camera');
    cam.add(world.cam, 'targetZoom', 0.8, 1.4, 0.01).name('zoom').onChange((z: number) => world.cam.zoomBy(z / world.cam.zoom));
    cam.close();
    debug.gui.close();
    cleanup = () => {
      off();
      debug.dispose();
    };
  });
  return () => {
    disposed = true;
    cleanup();
  };
}
