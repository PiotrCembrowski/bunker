import type * as THREE from 'three';
import type GUI from 'lil-gui';
import type { Engine } from './Engine';

/** Debug tools are on in dev builds, or with `?debug` in production. */
export const DEBUG_ENABLED: boolean = import.meta.env.DEV || new URLSearchParams(location.search).has('debug');

export interface DebugTools {
  gui: GUI;
  /** Call once per frame after rendering. */
  update(): void;
  dispose(): void;
}

/**
 * lil-gui (camera, lights, materials, exposure) and stats-gl (FPS/CPU/GPU),
 * loaded lazily so neither ships in the production bundle's critical path.
 */
export async function createDebug(engine: Engine): Promise<DebugTools | null> {
  if (!DEBUG_ENABLED) return null;
  const [{ default: GUIClass }, { default: Stats }] = await Promise.all([import('lil-gui'), import('stats-gl')]);
  const gui = new GUIClass({ title: 'Last Shelter · debug' });
  const stats = new Stats({ trackGPU: true, horizontal: true });
  stats.init(engine.renderer);
  stats.dom.style.cssText = 'position:fixed;left:0;bottom:0;z-index:9999;';
  document.body.appendChild(stats.dom);

  const r = engine.renderer;
  const render = gui.addFolder('Renderer');
  render.add(r, 'toneMappingExposure', 0.2, 2, 0.01).name('exposure');
  render.add(engine, 'adaptive').name('adaptive DPR');
  render.add({ get dpr() { return engine.pixelRatio; } }, 'dpr').name('pixel ratio').listen().disable();
  render.add(r.info.render, 'calls').name('draw calls').listen().disable();
  render.add(r.info.render, 'triangles').name('triangles').listen().disable();
  render.close();

  return {
    gui,
    update: () => stats.update(),
    dispose: () => {
      gui.destroy();
      stats.dom.remove();
    },
  };
}

/** Add a material folder (colour, roughness, metalness, emissive) to a GUI. */
export function addMaterialControls(gui: GUI, name: string, m: THREE.MeshStandardMaterial): void {
  const f = gui.addFolder(name);
  f.addColor(m, 'color');
  f.add(m, 'roughness', 0, 1, 0.01);
  f.add(m, 'metalness', 0, 1, 0.01);
  f.addColor(m, 'emissive');
  f.add(m, 'emissiveIntensity', 0, 4, 0.01);
  f.add(m, 'envMapIntensity', 0, 2, 0.01);
  f.close();
}
