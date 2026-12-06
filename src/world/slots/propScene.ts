import * as THREE from 'three';
import { createScene } from '../../engine/render';
import { dayLights, shadowCatcher } from '../../engine/lighting';
import type { SlotFactory } from '../../engine/slots';
import { radio } from '../kit';
import type { ItemModel } from '../kit/items';
import { standingItem } from './normalise';

export interface PropOpts {
  prop: 'radio' | ItemModel;
  reducedMotion?: boolean;
}

/**
 * The event card's prop on a dark glass card: the valve radio with its
 * glowing green dial (a gentle hum of a wobble), or an item that bobs.
 */
export function propScene(o: PropOpts): SlotFactory {
  return (renderer) => {
    const scene = createScene(renderer, 0.55);
    dayLights(scene, { keyPos: [-3, 6, 6], key: 1.9, hemi: 1.0, sky: '#BFE7E0', ground: '#2B2420', shadowSize: 3, shadowMapSize: 1024 });
    shadowCatcher(scene, 10, 0, 0.35);

    const holder = new THREE.Group();
    scene.add(holder);
    let camera: THREE.PerspectiveCamera;
    let glow: THREE.PointLight | undefined;
    if (o.prop === 'radio') {
      const r = radio();
      r.traverse((m) => {
        if (m instanceof THREE.Mesh) m.castShadow = true;
        if (m instanceof THREE.PointLight) glow = m;
      });
      holder.add(r);
      camera = new THREE.PerspectiveCamera(22, 2.6, 0.1, 100);
      camera.position.set(0.6, 1.8, 8.4);
      camera.lookAt(0, 0.95, 0);
    } else {
      holder.add(standingItem(o.prop, 1.5));
      holder.rotation.y = -0.45;
      camera = new THREE.PerspectiveCamera(24, 2.6, 0.1, 100);
      camera.position.set(0, 1.6, 6.2);
      camera.lookAt(0, 0.7, 0);
    }
    const accent = new THREE.PointLight('#8CFF3F', o.prop === 'radio' ? 0 : 2.5, 6, 1.5);
    accent.position.set(1.8, 1.4, 1.6);
    scene.add(accent);

    let t = 0;
    return {
      scene,
      camera,
      update({ dt, width, height }) {
        const aspect = width / height;
        if (Math.abs(camera.aspect - aspect) > 0.001) {
          camera.aspect = aspect;
          camera.updateProjectionMatrix();
        }
        if (o.reducedMotion) return false;
        t += dt;
        if (o.prop === 'radio') {
          // A little hum: the cabinet wobbles and the dial flickers.
          holder.rotation.z = Math.sin(t * 9) * 0.006;
          holder.position.y = Math.abs(Math.sin(t * 4.5)) * 0.02;
          if (glow) glow.intensity = 2.6 + Math.sin(t * 13) * 0.4;
        } else {
          holder.position.y = Math.sin(t * 2) * 0.06 + 0.06;
          holder.rotation.y = -0.45 + Math.sin(t * 0.8) * 0.35;
        }
        return true;
      },
    };
  };
}
