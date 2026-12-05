import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Render settings from the design's "three.js render settings" panel. */
export const RENDER = {
  exposure: 1.0,
  /** scene.environmentIntensity for the world. */
  worldEnv: 0.55,
  /** Effective environment intensity on soil blocks (via material envMapIntensity). */
  soilEnv: 0.22,
  shadowMapSize: 2048,
  maxPixelRatio: 2,
  minPixelRatio: 1,
} as const;

export function supportsWebGL2(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!c.getContext('webgl2');
  } catch {
    return false;
  }
}

export interface RendererOpts {
  canvas: HTMLCanvasElement;
  /** Transparent clear so the CSS sky shows through. */
  alpha?: boolean;
  antialias?: boolean;
  /** Needed only when reading pixels back (icon cache). */
  preserveDrawingBuffer?: boolean;
}

/** WebGL2 renderer with NeutralToneMapping, sRGB output and soft shadows. */
export function createRenderer(o: RendererOpts): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({
    canvas: o.canvas,
    antialias: o.antialias ?? true,
    alpha: o.alpha ?? true,
    preserveDrawingBuffer: o.preserveDrawingBuffer ?? false,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, RENDER.maxPixelRatio));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = RENDER.exposure;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();

/** RoomEnvironment prefiltered through PMREM, once per renderer. */
export function environmentFor(renderer: THREE.WebGLRenderer): THREE.Texture {
  let tex = envCache.get(renderer);
  if (!tex) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    tex = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    envCache.set(renderer, tex);
  }
  return tex;
}

/** A scene set up with the shared environment at the world intensity. */
export function createScene(renderer: THREE.WebGLRenderer, envIntensity: number = RENDER.worldEnv): THREE.Scene {
  const scene = new THREE.Scene();
  scene.environment = environmentFor(renderer);
  scene.environmentIntensity = envIntensity;
  return scene;
}
