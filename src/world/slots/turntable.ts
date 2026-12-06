import * as THREE from 'three';
import { createScene } from '../../engine/render';
import { dayLights, shadowCatcher } from '../../engine/lighting';
import type { SlotFactory } from '../../engine/slots';
import { C, cyl, mat, at, tor } from '../kit';
import type { ItemModel } from '../kit/items';
import { standingItem } from './normalise';

export interface TurntableOpts {
  model: ItemModel;
  /** Rarity colour for the pedestal ring and the accent light. */
  accent: string;
  reducedMotion?: boolean;
}

/**
 * The Treasure popup's turntable: the find spins slowly on a little pedestal,
 * popping in with an overshoot. Reduced motion holds it still at a 3/4 view.
 */
export function turntableScene(o: TurntableOpts): SlotFactory {
  return (renderer) => {
    const scene = createScene(renderer, 0.7);
    dayLights(scene, { keyPos: [-3, 7, 5], key: 2.4, hemi: 1.5, shadowSize: 2, shadowMapSize: 1024 });
    const accent = new THREE.PointLight(o.accent, 6, 6, 1.5);
    accent.position.set(1.6, 1.2, 1.8);
    scene.add(accent);
    shadowCatcher(scene, 8, 0, 0.25);

    const pedestal = new THREE.Group();
    pedestal.add(at(cyl(0.95, 1.05, 0.28, mat(C.cream, { r: 0.55 })), 0, 0.14, 0));
    pedestal.add(at(cyl(0.78, 0.82, 0.08, mat(C.creamL, { r: 0.5 })), 0, 0.32, 0));
    pedestal.add(at(tor(0.97, 0.04, mat(o.accent, { e: o.accent, ei: 0.6, r: 0.4 })), 0, 0.2, 0, Math.PI / 2));
    pedestal.traverse((m) => {
      if (m instanceof THREE.Mesh) m.receiveShadow = m.castShadow = true;
    });
    scene.add(pedestal);

    const spin = new THREE.Group();
    spin.position.y = 0.36;
    const model = standingItem(o.model, 1.25);
    spin.add(model);
    scene.add(spin);

    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    camera.position.set(0, 1.9, 5.2);
    camera.lookAt(0, 0.85, 0);

    let t = 0;
    spin.rotation.y = -0.5;
    return {
      scene,
      camera,
      update({ dt }) {
        t += dt;
        if (o.reducedMotion) {
          spin.scale.setScalar(1);
          spin.rotation.y = -0.5;
          return false;
        }
        // Pop in: ease-out-back over 0.5 s.
        const p = Math.min(1, t / 0.5);
        const s = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;
        spin.scale.setScalar(Math.max(0.01, s));
        spin.rotation.y += dt * 0.9;
        spin.position.y = 0.36 + Math.sin(t * 2) * 0.04;
        return true;
      },
    };
  };
}
