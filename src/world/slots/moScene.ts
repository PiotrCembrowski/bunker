import * as THREE from 'three';
import { createScene } from '../../engine/render';
import { dayLights } from '../../engine/lighting';
import type { SlotFactory } from '../../engine/slots';
import { mo } from '../kit';
import { effectBus } from '../../store/effects';

/**
 * Mo behind his counter for the pawn shop header. He breathes, glances about
 * and hops when you sell him something.
 */
export function moScene(o: { reducedMotion?: boolean }): SlotFactory {
  return (renderer) => {
    const scene = createScene(renderer, 0.6);
    dayLights(scene, { keyPos: [-2.5, 5, 6], key: 2.3, hemi: 1.6, shadowSize: 2.5, shadowMapSize: 1024 });
    const g = mo();
    g.traverse((m) => {
      if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true;
    });
    // The last two parts are the counter; only Mo himself sways and hops.
    const body = new THREE.Group();
    for (const c of g.children.slice(0, -2)) body.add(c);
    g.add(body);
    scene.add(g);

    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
    camera.position.set(0.3, 1.25, 4.5);
    camera.lookAt(0, 0.62, 0);

    let t = 0;
    let hopT = -1;
    const off = effectBus.on((e) => {
      if (e.type === 'sold' || (e.type === 'bought' && e.item === 'oil')) hopT = 0;
    });
    return {
      scene,
      camera,
      dispose: off,
      update({ dt }) {
        t += dt;
        if (o.reducedMotion) {
          body.rotation.y = -0.15;
          return false;
        }
        body.rotation.y = -0.15 + Math.sin(t * 0.7) * 0.18;
        body.scale.y = 1 + Math.sin(t * 2.1) * 0.012;
        if (hopT >= 0) {
          hopT += dt;
          const p = hopT / 0.45;
          body.position.y = p < 1 ? Math.sin(p * Math.PI) * 0.18 : 0;
          if (p >= 1) hopT = -1;
        }
        return true;
      },
    };
  };
}
