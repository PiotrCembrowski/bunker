import * as THREE from 'three';

/** Camera angles from the render-settings panel. */
export const CAMERA = {
  dig: { yaw: 0, pitch: 24 },
  diorama: { yaw: 38, pitch: 26 },
  room: { fov: 24 },
  /** Pixels per tile. */
  tilePx: { mobile: 44, desktop: 52 },
} as const;

export function viewDir(yawDeg: number, pitchDeg: number): THREE.Vector3 {
  const yaw = THREE.MathUtils.degToRad(yawDeg);
  const pitch = THREE.MathUtils.degToRad(pitchDeg);
  return new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
}

const corner = new THREE.Vector3();

/** Orthographic camera at yaw/pitch, framed tightly around `root` (reference orthoFit). */
export function orthoFit(
  root: THREE.Object3D,
  yawDeg: number,
  pitchDeg: number,
  w: number,
  h: number,
  pad = 0.06,
  shift: [number, number] = [0, 0],
): THREE.OrthographicCamera {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
  const center = new THREE.Box3().setFromObject(root).getCenter(new THREE.Vector3());
  cam.position.copy(center).addScaledVector(viewDir(yawDeg, pitchDeg), 120);
  cam.lookAt(center);
  cam.updateMatrixWorld();
  const inv = cam.matrixWorldInverse;
  let minx = Infinity;
  let maxx = -Infinity;
  let miny = Infinity;
  let maxy = -Infinity;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.noFit) return;
    const g = o.geometry as THREE.BufferGeometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!;
    const matrices: THREE.Matrix4[] = [];
    if (o instanceof THREE.InstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        const m = new THREE.Matrix4();
        o.getMatrixAt(i, m);
        matrices.push(m.premultiply(o.matrixWorld));
      }
    } else matrices.push(o.matrixWorld);
    for (const mw of matrices)
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
        corner.applyMatrix4(mw).applyMatrix4(inv);
        minx = Math.min(minx, corner.x);
        maxx = Math.max(maxx, corner.x);
        miny = Math.min(miny, corner.y);
        maxy = Math.max(maxy, corner.y);
      }
  });
  let cw = maxx - minx;
  let ch = maxy - miny;
  const aspect = w / h;
  const cx = (minx + maxx) / 2;
  const cy = (miny + maxy) / 2;
  if (cw / ch > aspect) ch = cw / aspect;
  else cw = ch * aspect;
  cw *= 1 + pad * 2;
  ch *= 1 + pad * 2;
  cam.left = cx - cw / 2 + shift[0] * cw;
  cam.right = cx + cw / 2 + shift[0] * cw;
  cam.top = cy + ch / 2 + shift[1] * ch;
  cam.bottom = cy - ch / 2 + shift[1] * ch;
  cam.updateProjectionMatrix();
  return cam;
}

/** Perspective camera at yaw/pitch fitting the bounding sphere of `root` (reference persFit). */
export function persFit(root: THREE.Object3D, yawDeg: number, pitchDeg: number, w: number, h: number, fov = 30, pad = 1.15): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 500);
  const sphere = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
  const dist = (sphere.radius * pad) / Math.sin(THREE.MathUtils.degToRad(fov) / 2) / Math.min(1, w / h);
  cam.position.copy(sphere.center).addScaledVector(viewDir(yawDeg, pitchDeg), dist);
  cam.lookAt(sphere.center);
  return cam;
}

/** Reference room close-up camera: 24° FOV, straight on. */
export function roomCamera(aspect: number): THREE.PerspectiveCamera {
  const cam = new THREE.PerspectiveCamera(CAMERA.room.fov, aspect, 0.1, 100);
  const z = aspect > 1.9 ? 3.25 : 3.75;
  cam.position.set(0.12, 0.9, z);
  cam.lookAt(0, 0.62, -0.6);
  return cam;
}

/**
 * The dig camera: orthographic, yaw 0°, pitch 24°, so the soil cross-section
 * faces the camera and the yard's front edge is horizontal. `unitsWide` sets
 * the zoom (viewport px / tile px). `focus` is the world point at screen centre.
 */
export class DigCamera {
  readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
  private readonly dir = viewDir(CAMERA.dig.yaw, CAMERA.dig.pitch);
  readonly focus = new THREE.Vector3();

  constructor(
    public unitsWide = 9,
    public aspect = 1,
  ) {
    this.update();
  }

  setViewport(widthPx: number, heightPx: number, tilePx: number): void {
    this.aspect = widthPx / heightPx;
    this.unitsWide = widthPx / tilePx;
    this.update();
  }

  update(): void {
    const w = this.unitsWide;
    const h = w / this.aspect;
    const c = this.camera;
    c.left = -w / 2;
    c.right = w / 2;
    c.top = h / 2;
    c.bottom = -h / 2;
    c.position.copy(this.focus).addScaledVector(this.dir, 100);
    c.lookAt(this.focus);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
  }
}
