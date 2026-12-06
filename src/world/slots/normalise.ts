import * as THREE from 'three';
import { item, type ItemModel } from '../kit/items';

const box = new THREE.Box3();
const size = new THREE.Vector3();
const center = new THREE.Vector3();

/**
 * An item model scaled so its largest side is `fit` units, resting on y = 0
 * and centred on the y axis (for pedestals and turntables).
 */
export function standingItem(model: ItemModel, fit = 1): THREE.Group {
  const inner = item(model);
  box.setFromObject(inner);
  box.getSize(size);
  box.getCenter(center);
  const k = fit / Math.max(size.x, size.y, size.z, 0.01);
  inner.scale.setScalar(k);
  inner.position.set(-center.x * k, -box.min.y * k, -center.z * k);
  inner.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  const g = new THREE.Group();
  g.add(inner);
  return g;
}
