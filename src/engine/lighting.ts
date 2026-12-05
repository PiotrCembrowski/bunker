import * as THREE from 'three';
import { RENDER } from './render';

export interface LightPreset {
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  keyColor: string;
  key: number;
  keyPos: [number, number, number];
  rimColor: string;
  rim: number;
  /** Warm bunker bulb intensity multiplier. */
  bulbs: number;
  /** Peak intensity of the pulsing siren light (0 = off). */
  siren: number;
}

/** Day lights from the render-settings panel. */
export const DAY: LightPreset = {
  hemiSky: '#FFF3D6',
  hemiGround: '#7A5A40',
  hemi: 1.5,
  keyColor: '#FFF0D2',
  key: 2.6,
  keyPos: [-6, 12, 9],
  rimColor: '#9FE0E6',
  rim: 0.7,
  bulbs: 1,
  siren: 0,
};

/** In-between for the last minutes before midnight. */
export const DUSK: LightPreset = {
  hemiSky: '#F4C9A2',
  hemiGround: '#4E3A34',
  hemi: 1.2,
  keyColor: '#FFB98A',
  key: 1.9,
  keyPos: [-9, 7, 8],
  rimColor: '#9FC4E6',
  rim: 0.6,
  bulbs: 1.4,
  siren: 0,
};

/** Night lights (end screen): blue hemisphere, moon key, siren, bright bulbs. */
export const NIGHT: LightPreset = {
  hemiSky: '#5A7A9A',
  hemiGround: '#1B2422',
  hemi: 1.1,
  keyColor: '#AFC4F0',
  key: 1.3,
  keyPos: [-5, 8, 6],
  rimColor: '#7F9FD0',
  rim: 0.35,
  bulbs: 2,
  siren: 7,
};

export interface LightRigOpts {
  /** Half-size of the key light's orthographic shadow camera. */
  shadowSize?: number;
  castShadow?: boolean;
  /** Where the siren sits (world units). */
  sirenPos?: [number, number, number];
}

const ca = new THREE.Color();
const cb = new THREE.Color();

function lerpColor(target: THREE.Color, a: string, b: string, t: number) {
  target.copy(ca.set(a)).lerp(cb.set(b), t);
}

/**
 * One set of lights that blends day → dusk → night with `blend(t)`:
 * t = 0 day, 0.5 dusk, 1 night. The siren pulses while its preset intensity > 0.
 */
export class LightRig {
  readonly group = new THREE.Group();
  readonly hemi: THREE.HemisphereLight;
  readonly key: THREE.DirectionalLight;
  readonly rim: THREE.DirectionalLight;
  readonly siren: THREE.PointLight;
  /** Bulb intensity multiplier for rooms to read (1 by day). */
  bulbs = 1;
  private sirenPeak = 0;
  private t = 0;
  private readonly keyOffset = new THREE.Vector3();
  private readonly focus = new THREE.Vector3();

  constructor(o: LightRigOpts = {}) {
    this.group.name = 'lights';
    this.hemi = new THREE.HemisphereLight();
    this.key = new THREE.DirectionalLight();
    const s = o.shadowSize ?? 10;
    this.key.castShadow = o.castShadow ?? true;
    this.key.shadow.mapSize.set(RENDER.shadowMapSize, RENDER.shadowMapSize);
    Object.assign(this.key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 60 });
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.02;
    this.key.shadow.radius = 4;
    this.rim = new THREE.DirectionalLight();
    this.rim.position.set(8, 6, -6);
    this.siren = new THREE.PointLight('#FF4A30', 0, 6, 1.6);
    this.siren.position.set(...(o.sirenPos ?? [-1.6, 1.6, -1.2]));
    this.group.add(this.hemi, this.key, this.key.target, this.rim, this.siren);
    this.blend(0);
  }

  /** 0 = day, 0.5 = dusk, 1 = night. */
  blend(t: number): void {
    this.t = Math.min(1, Math.max(0, t));
    const [a, b, k] = this.t <= 0.5 ? [DAY, DUSK, this.t * 2] : [DUSK, NIGHT, (this.t - 0.5) * 2];
    lerpColor(this.hemi.color, a.hemiSky, b.hemiSky, k);
    lerpColor(this.hemi.groundColor, a.hemiGround, b.hemiGround, k);
    this.hemi.intensity = THREE.MathUtils.lerp(a.hemi, b.hemi, k);
    lerpColor(this.key.color, a.keyColor, b.keyColor, k);
    this.key.intensity = THREE.MathUtils.lerp(a.key, b.key, k);
    this.keyOffset.set(
      THREE.MathUtils.lerp(a.keyPos[0], b.keyPos[0], k),
      THREE.MathUtils.lerp(a.keyPos[1], b.keyPos[1], k),
      THREE.MathUtils.lerp(a.keyPos[2], b.keyPos[2], k),
    );
    lerpColor(this.rim.color, a.rimColor, b.rimColor, k);
    this.rim.intensity = THREE.MathUtils.lerp(a.rim, b.rim, k);
    this.bulbs = THREE.MathUtils.lerp(a.bulbs, b.bulbs, k);
    this.sirenPeak = THREE.MathUtils.lerp(a.siren, b.siren, k);
    this.placeKey();
  }

  get blendValue(): number {
    return this.t;
  }

  /** Keep the shadow camera centred on what the camera is looking at. */
  setFocus(p: THREE.Vector3): void {
    this.focus.copy(p);
    this.placeKey();
  }

  private placeKey() {
    this.key.target.position.copy(this.focus);
    this.key.position.copy(this.focus).add(this.keyOffset);
  }

  /** Animate the siren pulse. `reducedMotion` holds it steady instead. */
  update(time: number, reducedMotion = false): void {
    if (this.sirenPeak <= 0) {
      this.siren.intensity = 0;
      return;
    }
    const pulse = reducedMotion ? 0.7 : 0.55 + 0.45 * Math.sin(time * 5.2);
    this.siren.intensity = this.sirenPeak * pulse;
  }
}

export interface SimpleLightOpts {
  sky?: string;
  ground?: string;
  hemi?: number;
  keyColor?: string;
  key?: number;
  keyPos?: [number, number, number];
  shadow?: boolean;
  shadowSize?: number;
  /** Shadow map resolution; small slot scenes use 512–1024. */
  shadowMapSize?: number;
  rimColor?: string;
  rim?: number;
}

/** Reference `dayLights` for small slot scenes (icons, room cards). */
export function dayLights(scene: THREE.Scene, o: SimpleLightOpts = {}) {
  const hemi = new THREE.HemisphereLight(o.sky ?? DAY.hemiSky, o.ground ?? DAY.hemiGround, o.hemi ?? DAY.hemi);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(o.keyColor ?? DAY.keyColor, o.key ?? DAY.key);
  key.position.set(...(o.keyPos ?? DAY.keyPos));
  key.castShadow = o.shadow !== false;
  const ms = o.shadowMapSize ?? RENDER.shadowMapSize;
  key.shadow.mapSize.set(ms, ms);
  const s = o.shadowSize ?? 10;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 60 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 4;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(o.rimColor ?? DAY.rimColor, o.rim ?? DAY.rim);
  rim.position.set(8, 6, -6);
  scene.add(rim);
  return { hemi, key, rim };
}

/** Invisible ground that only shows received shadows. */
export function shadowCatcher(scene: THREE.Scene, size = 30, y = 0, opacity = 0.28): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  m.userData.noFit = true;
  scene.add(m);
  return m;
}
