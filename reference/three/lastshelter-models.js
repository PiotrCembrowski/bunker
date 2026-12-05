import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export { THREE };

export const C = {
  mustard: '#E8B530', mustardD: '#C8931A', red: '#B4432F', redD: '#8E3424',
  teal: '#2E9C93', tealD: '#1A6B65', turq: '#7FD1C4', cream: '#F6EBCF', creamL: '#FFF8E6',
  ink: '#2B2420', night: '#1B2422', green: '#8CFF3F', grass: '#7FB069', grassD: '#5E8F4D',
  skin: '#F2C9A0', wood: '#8A4C2C', woodL: '#C49F6A', steel: '#9AA0A6', steelD: '#6B675E', gold: '#E8B530'
};

export const LAYERS = [
  { name: 'topsoil', base: '#7A5233', speck: '#C9A26B', rough: 0.95, jag: 0.03 },
  { name: 'clay', base: '#B5653A', speck: '#F2C9A0', rough: 0.85, jag: 0.02 },
  { name: 'rock', base: '#8C877C', speck: '#5E5A52', rough: 0.9, jag: 0.06 },
  { name: 'deep', base: '#4B4A55', speck: '#E8B530', rough: 0.8, jag: 0.07 },
  { name: 'bedrock', base: '#2A2630', speck: '#5FB3B8', rough: 0.7, jag: 0.08 }
];

let seed = 1;
export function srand(s) { seed = s >>> 0 || 1; }
export function rnd() { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) % 100000) / 100000; }
export const rr = (a, b) => a + (b - a) * rnd();

export function M(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color, roughness: o.r ?? 0.78, metalness: o.m ?? 0, flatShading: o.flat ?? false,
    emissive: o.e ?? '#000000', emissiveIntensity: o.ei ?? 1, transparent: !!o.t, opacity: o.op ?? 1, side: o.side ?? THREE.FrontSide
  });
}
export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
export function rbox(w, h, d, r, color, o) {
  const rad = Math.max(0.001, Math.min(r, Math.min(w, h, d) / 2 - 0.001));
  return mesh(new RoundedBoxGeometry(w, h, d, 3, rad), color.isMaterial ? color : M(color, o));
}
export function box(w, h, d, color, o) { return mesh(new THREE.BoxGeometry(w, h, d), color.isMaterial ? color : M(color, o)); }
export function cyl(rt, rb, h, color, o, seg = 24) { return mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color.isMaterial ? color : M(color, o)); }
export function sph(r, color, o, ws = 24, hs = 16) { return mesh(new THREE.SphereGeometry(r, ws, hs), color.isMaterial ? color : M(color, o)); }
export function ico(r, color, o, detail = 0) { return mesh(new THREE.IcosahedronGeometry(r, detail), color.isMaterial ? color : M(color, { flat: true, ...o })); }
export function tor(r, t, color, o, arc = Math.PI * 2) { return mesh(new THREE.TorusGeometry(r, t, 12, 32, arc), color.isMaterial ? color : M(color, o)); }
export function cone(r, h, color, o, seg = 24) { return mesh(new THREE.ConeGeometry(r, h, seg), color.isMaterial ? color : M(color, o)); }
export function grp(...kids) { const g = new THREE.Group(); kids.forEach((k) => k && g.add(k)); return g; }
export function at(obj, x, y, z, rx = 0, ry = 0, rz = 0, s = 1) { obj.position.set(x, y, z); obj.rotation.set(rx, ry, rz); if (typeof s === 'number') obj.scale.setScalar(s); else obj.scale.set(...s); return obj; }
export function jitter(geo, amt, keepZ = false) {
  const p = geo.attributes.position;
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3);
    if (!map.has(k)) map.set(k, [rr(-amt, amt), rr(-amt, amt), rr(-amt, amt)]);
    const d = map.get(k);
    p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], keepZ ? p.getZ(i) : p.getZ(i) + d[2]);
  }
  geo.computeVertexNormals();
  return geo;
}
export function rock(r, color, o = {}, detail = 1, amt = 0.15) {
  const g = new THREE.IcosahedronGeometry(r, detail); jitter(g, r * amt);
  return mesh(g, M(color, { flat: true, ...o }));
}

export function setup(w, h, o = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(w, h);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = o.exposure ?? 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  document.body.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = o.env ?? 0.55;
  return { renderer, scene };
}

export function dayLights(scene, o = {}) {
  const hemi = new THREE.HemisphereLight(o.sky ?? '#FFF3D6', o.ground ?? '#7A5A40', o.hemi ?? 1.5); scene.add(hemi);
  const key = new THREE.DirectionalLight(o.keyColor ?? '#FFF0D2', o.key ?? 2.6);
  key.position.set(...(o.keyPos ?? [-6, 12, 9]));
  key.castShadow = o.shadow !== false;
  key.shadow.mapSize.set(2048, 2048);
  const s = o.shadowSize ?? 10;
  Object.assign(key.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 60 });
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
  scene.add(key); scene.add(key.target);
  const rim = new THREE.DirectionalLight(o.rimColor ?? '#9FE0E6', o.rim ?? 0.7); rim.position.set(8, 6, -6); scene.add(rim);
  return { hemi, key, rim };
}

export function shadowCatcher(scene, size = 30, y = 0, opacity = 0.28) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity }));
  m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; scene.add(m); return m;
}

export function viewDir(yawDeg, pitchDeg) {
  const yaw = yawDeg * Math.PI / 180, pitch = pitchDeg * Math.PI / 180;
  return new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
}

export function orthoFit(root, yawDeg, pitchDeg, w, h, pad = 0.06, shift = [0, 0]) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  cam.position.copy(center).addScaledVector(viewDir(yawDeg, pitchDeg), 120);
  cam.lookAt(center); cam.updateMatrixWorld();
  const inv = cam.matrixWorldInverse;
  let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh || o.userData.noFit) return;
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox;
    for (let i = 0; i < 8; i++) {
      const v = new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z);
      v.applyMatrix4(o.matrixWorld).applyMatrix4(inv);
      minx = Math.min(minx, v.x); maxx = Math.max(maxx, v.x); miny = Math.min(miny, v.y); maxy = Math.max(maxy, v.y);
    }
  });
  let cw = maxx - minx, ch = maxy - miny; const aspect = w / h;
  const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2;
  if (cw / ch > aspect) ch = cw / aspect; else cw = ch * aspect;
  cw *= 1 + pad * 2; ch *= 1 + pad * 2;
  cam.left = cx - cw / 2 + shift[0] * cw; cam.right = cx + cw / 2 + shift[0] * cw;
  cam.top = cy + ch / 2 + shift[1] * ch; cam.bottom = cy - ch / 2 + shift[1] * ch;
  cam.updateProjectionMatrix();
  return cam;
}

export function persFit(root, yawDeg, pitchDeg, w, h, fov = 30, pad = 1.15) {
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 500);
  const box = new THREE.Box3().setFromObject(root);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const dist = (sphere.radius * pad) / Math.sin((fov * Math.PI / 180) / 2) / Math.min(1, w / h);
  cam.position.copy(sphere.center).addScaledVector(viewDir(yawDeg, pitchDeg), dist);
  cam.lookAt(sphere.center);
  return cam;
}

/* ---------- characters ---------- */
export function homeowner(o = {}) {
  const g = new THREE.Group();
  const ink = M(C.ink), teal = M(C.tealD), skin = M(C.skin, { r: 0.6 }), hat = M(C.mustard, { r: 0.45 });
  g.add(at(rbox(0.16, 0.42, 0.18, 0.06, ink), -0.11, 0.21, 0));
  g.add(at(rbox(0.16, 0.42, 0.18, 0.06, ink), 0.11, 0.21, 0));
  g.add(at(rbox(0.2, 0.1, 0.28, 0.05, M('#4A3A30')), -0.11, 0.05, 0.05));
  g.add(at(rbox(0.2, 0.1, 0.28, 0.05, M('#4A3A30')), 0.11, 0.05, 0.05));
  const body = mesh(new THREE.CapsuleGeometry(0.27, 0.32, 6, 16), teal); body.position.set(0, 0.72, 0); g.add(body);
  g.add(at(box(0.04, 0.5, 0.02, C.cream), 0, 0.74, 0.27));
  g.add(at(mesh(new THREE.CapsuleGeometry(0.075, 0.32, 4, 10), teal), -0.33, 0.74, 0.02, 0, 0, 0.35));
  g.add(at(mesh(new THREE.CapsuleGeometry(0.075, 0.32, 4, 10), teal), 0.33, 0.74, 0.08, -0.5, 0, -0.3));
  g.add(at(sph(0.08, skin), -0.4, 0.55, 0.05)); g.add(at(sph(0.08, skin), 0.4, 0.58, 0.2));
  g.add(at(sph(0.27, skin), 0, 1.3, 0));
  g.add(at(sph(0.06, skin), 0, 1.27, 0.26));
  g.add(at(rbox(0.22, 0.06, 0.06, 0.03, M('#5C3D26')), 0, 1.19, 0.25));
  g.add(at(sph(0.035, ink), -0.09, 1.36, 0.24)); g.add(at(sph(0.035, ink), 0.09, 1.36, 0.24));
  const dome = mesh(new THREE.SphereGeometry(0.29, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), hat); dome.position.set(0, 1.4, 0); g.add(dome);
  g.add(at(cyl(0.4, 0.4, 0.04, hat), 0, 1.41, 0.04));
  g.add(at(rbox(0.05, 0.08, 0.3, 0.02, hat), 0, 1.64, 0));
  if (o.shovel !== false) {
    const sh = new THREE.Group();
    sh.add(at(cyl(0.035, 0.035, 1.2, C.wood), 0, 0.6, 0));
    sh.add(at(rbox(0.22, 0.06, 0.06, 0.02, C.ink), 0, 1.2, 0));
    sh.add(at(rbox(0.3, 0.36, 0.04, 0.05, C.steel, { m: 0.6, r: 0.35 }), 0, -0.12, 0.02));
    g.add(at(sh, 0.46, 0.18, 0.22, 0.15, 0, -0.18));
  }
  return g;
}

export function mo() {
  const g = new THREE.Group();
  const skin = M('#E0B48A', { r: 0.6 }), ink = M(C.ink);
  g.add(at(mesh(new THREE.CapsuleGeometry(0.42, 0.2, 6, 18), M(C.red)), 0, 0.3, 0));
  g.add(at(rbox(0.3, 0.18, 0.1, 0.03, C.cream), 0, 0.62, 0.36, -0.3));
  g.add(at(sph(0.36, skin), 0, 1.02, 0));
  g.add(at(sph(0.07, skin), 0, 0.98, 0.35));
  g.add(at(sph(0.04, ink), -0.12, 1.08, 0.32)); g.add(at(sph(0.04, ink), 0.12, 1.08, 0.32));
  g.add(at(rbox(0.1, 0.03, 0.04, 0.015, ink), -0.12, 1.16, 0.33, 0, 0, 0.15)); g.add(at(rbox(0.1, 0.03, 0.04, 0.015, ink), 0.12, 1.16, 0.33, 0, 0, -0.15));
  g.add(at(tor(0.12, 0.02, ink, {}, Math.PI), 0, 0.92, 0.33, 0, 0, Math.PI));
  const visorMat = M(C.teal, { t: true, op: 0.85, r: 0.3 });
  g.add(at(cyl(0.37, 0.37, 0.12, M(C.tealD)), 0, 1.24, 0));
  const vis = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 32, 1, false, -Math.PI / 2, Math.PI), visorMat); vis.position.set(0, 1.2, 0.05); vis.rotation.x = 0.12; g.add(vis);
  g.add(at(rbox(2.4, 0.3, 1.0, 0.06, C.wood), 0, -0.05, 0.6));
  g.add(at(rbox(2.5, 0.08, 1.1, 0.03, C.woodL), 0, 0.12, 0.6));
  return g;
}

export function cat() {
  const g = new THREE.Group(); const fur = M(C.mustard, { r: 0.8 });
  g.add(at(mesh(new THREE.CapsuleGeometry(0.16, 0.22, 4, 12), fur), 0, 0.2, 0, 0, 0, Math.PI / 2));
  g.add(at(sph(0.15, fur), 0.24, 0.36, 0));
  g.add(at(cone(0.06, 0.12, fur), 0.18, 0.52, 0.05)); g.add(at(cone(0.06, 0.12, fur), 0.3, 0.52, -0.05));
  g.add(at(mesh(new THREE.CapsuleGeometry(0.035, 0.3, 4, 8), fur), -0.3, 0.32, 0, 0, 0, 0.6));
  g.add(at(sph(0.025, C.ink), 0.33, 0.39, 0.1)); g.add(at(sph(0.025, C.ink), 0.36, 0.39, 0.02));
  return g;
}

/* ---------- yard props ---------- */
export function house() {
  const g = new THREE.Group();
  g.add(at(rbox(2.4, 1.5, 1.8, 0.05, C.cream), 0, 0.75, 0));
  g.add(at(rbox(2.5, 0.12, 1.9, 0.03, '#D9C597'), 0, 0.06, 0));
  const roofMat = M(C.red, { r: 0.7 });
  const r1 = rbox(2.7, 0.12, 1.25, 0.04, roofMat); at(r1, 0, 1.82, 0.47, 0.72); g.add(r1);
  const r2 = rbox(2.7, 0.12, 1.25, 0.04, roofMat); at(r2, 0, 1.82, -0.47, -0.72); g.add(r2);
  const gable = new THREE.Shape(); gable.moveTo(-0.9, 0); gable.lineTo(0.9, 0); gable.lineTo(0, 0.8); gable.lineTo(-0.9, 0);
  const gg = new THREE.ExtrudeGeometry(gable, { depth: 2.36, bevelEnabled: false });
  const gm = mesh(gg, M('#EADBB5')); gm.rotation.y = Math.PI / 2; gm.position.set(-1.18, 1.5, 0); g.add(gm);
  g.add(at(rbox(0.3, 0.7, 0.3, 0.03, C.redD), 0.7, 2.1, -0.3));
  g.add(at(rbox(0.5, 0.95, 0.08, 0.04, C.tealD), 0.55, 0.5, 0.91));
  g.add(at(sph(0.04, C.mustard, { m: 0.5 }), 0.72, 0.5, 0.96));
  const win = (x, y, z, ry = 0) => {
    const w = new THREE.Group();
    w.add(rbox(0.55, 0.5, 0.06, 0.03, C.cream));
    w.add(at(box(0.45, 0.4, 0.04, C.turq, { r: 0.15, m: 0.1 }), 0, 0, 0.02));
    w.add(at(box(0.04, 0.4, 0.06, C.cream), 0, 0, 0.03)); w.add(at(box(0.45, 0.04, 0.06, C.cream), 0, 0, 0.03));
    w.add(at(rbox(0.6, 0.06, 0.12, 0.02, C.cream), 0, -0.27, 0.05));
    return at(w, x, y, z, 0, ry);
  };
  g.add(win(-0.5, 0.85, 0.91));
  g.add(win(1.21, 0.85, 0.1, Math.PI / 2));
  g.add(at(rbox(0.7, 0.08, 0.35, 0.03, C.cream), 0.55, 0.04, 1.08));
  return g;
}
export function shed() {
  const g = new THREE.Group();
  g.add(at(rbox(1.2, 1.0, 1.0, 0.04, C.teal), 0, 0.5, 0));
  g.add(at(rbox(1.4, 0.14, 1.2, 0.04, C.ink), 0, 1.06, 0, 0, 0, 0.12));
  g.add(at(rbox(0.45, 0.8, 0.06, 0.03, C.mustard), 0.15, 0.42, 0.51));
  g.add(at(box(0.04, 0.6, 0.02, C.mustardD), 0.15, 0.42, 0.55));
  g.add(at(sph(0.035, C.ink), 0.3, 0.42, 0.56));
  return g;
}
export function fence(n, gap = 0.28) {
  const g = new THREE.Group(); const w = M(C.cream);
  for (let i = 0; i < n; i++) {
    const p = rbox(0.14, 0.62, 0.06, 0.03, w); p.position.set(i * gap, 0.31, 0);
    g.add(p);
    const tip = cone(0.1, 0.12, w, {}, 4); tip.rotation.y = Math.PI / 4; tip.scale.set(1, 1, 0.42); tip.position.set(i * gap, 0.68, 0); g.add(tip);
  }
  g.add(at(box(n * gap, 0.06, 0.04, C.cream), (n - 1) * gap / 2, 0.42, -0.05));
  g.add(at(box(n * gap, 0.06, 0.04, C.cream), (n - 1) * gap / 2, 0.18, -0.05));
  return g;
}
export function tree(s = 1) {
  const g = new THREE.Group();
  g.add(at(cyl(0.08, 0.12, 0.8, '#6B4630'), 0, 0.4, 0));
  g.add(at(ico(0.55, '#5E9E4E', {}, 1), 0, 1.05, 0));
  g.add(at(ico(0.4, '#7FB069', {}, 1), 0.25, 1.35, 0.1));
  g.add(at(ico(0.35, '#4E8A44', {}, 1), -0.25, 1.25, -0.1));
  g.scale.setScalar(s);
  return g;
}
export function bush(s = 1) { const g = grp(at(ico(0.3, '#6FA85B', {}, 1), 0, 0.22, 0), at(ico(0.22, '#5E9E4E', {}, 1), 0.25, 0.16, 0.05)); g.scale.setScalar(s); return g; }
export function dirtPile(s = 1) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); jitter(geo, 0.05);
  g.add(at(mesh(geo, M('#7A5233', { flat: true })), 0, 0, 0, 0, 0, 0, [1, 0.55, 0.8]));
  for (let i = 0; i < 5; i++) g.add(at(rock(0.08, '#5C3D26'), rr(-0.5, 0.5), 0.03, rr(-0.3, 0.4)));
  g.scale.setScalar(s); return g;
}
export function hole(w = 0.9, d = 0.7) {
  const g = new THREE.Group();
  g.add(at(box(w, 0.02, d, '#1E1815', { r: 1 }), 0, 0.012, 0));
  g.add(at(box(w + 0.1, 0.06, 0.06, '#5C3D26'), 0, 0.02, d / 2));
  g.add(at(box(w + 0.1, 0.06, 0.06, '#5C3D26'), 0, 0.02, -d / 2));
  const lad = new THREE.Group();
  lad.add(at(box(0.05, 0.6, 0.05, C.woodL), -0.18, 0.2, 0)); lad.add(at(box(0.05, 0.6, 0.05, C.woodL), 0.18, 0.2, 0));
  lad.add(at(box(0.36, 0.04, 0.04, C.woodL), 0, 0.15, 0)); lad.add(at(box(0.36, 0.04, 0.04, C.woodL), 0, 0.38, 0));
  g.add(at(lad, 0, 0, d / 2 - 0.08, -0.2));
  return g;
}
export function wheelbarrow() {
  const g = new THREE.Group();
  g.add(at(rbox(0.7, 0.3, 0.45, 0.05, C.red), 0, 0.42, 0, 0, 0, -0.1));
  g.add(at(rock(0.12, '#7A5233'), -0.05, 0.6, 0)); g.add(at(rock(0.1, '#B5653A'), 0.12, 0.58, 0.06));
  g.add(at(tor(0.14, 0.05, C.ink), 0.42, 0.16, 0, 0, Math.PI / 2));
  g.add(at(box(0.6, 0.04, 0.04, C.ink), -0.45, 0.35, 0.18, 0, 0, 0.3)); g.add(at(box(0.6, 0.04, 0.04, C.ink), -0.45, 0.35, -0.18, 0, 0, 0.3));
  return g;
}
export function clock3d(minutes = 3, midnight = false) {
  const g = new THREE.Group();
  g.add(at(cyl(1, 1, 0.22, midnight ? C.red : C.creamL, { r: 0.5 }, 48), 0, 0, 0, Math.PI / 2));
  g.add(at(tor(1, 0.09, C.ink, { r: 0.4 }, Math.PI * 2), 0, 0, 0.02));
  if (!midnight) {
    const wedge = mesh(new THREE.CircleGeometry(0.86, 32, Math.PI / 2, Math.PI / 4), M(C.red)); wedge.position.z = 0.115; g.add(wedge);
  }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(at(box(0.05, i % 3 ? 0.1 : 0.18, 0.03, midnight ? C.cream : C.ink), Math.sin(a) * 0.82, Math.cos(a) * 0.82, 0.13, 0, 0, -a)); }
  const hand = (len, w, ang) => { const h = new THREE.Group(); h.add(at(rbox(w, len, 0.04, 0.02, midnight ? C.cream : C.ink), 0, len / 2, 0)); h.rotation.z = ang; h.position.z = 0.17; return h; };
  g.add(hand(0.75, 0.06, (minutes * 6) * Math.PI / 180));
  g.add(hand(0.5, 0.1, (minutes * 0.5) * Math.PI / 180));
  g.add(at(cyl(0.08, 0.08, 0.06, midnight ? C.cream : C.ink), 0, 0, 0.2, Math.PI / 2));
  g.add(at(sph(0.14, C.mustard, { m: 0.4, r: 0.35 }), 0, 1.12, 0));
  return g;
}

/* ---------- soil block / tiles ---------- */
export function soilBlock(L, variant = 0, o = {}) {
  srand(1000 + LAYERS.indexOf(L) * 37 + variant * 101);
  const g = new THREE.Group();
  const geo = new RoundedBoxGeometry(1, 1, 1, 4, 0.1); jitter(geo, L.jag * 0.5);
  g.add(mesh(geo, M(L.base, { r: L.rough, flat: L.jag > 0.04 })));
  const n = 7 + Math.floor(rnd() * 4);
  for (let i = 0; i < n; i++) {
    const metal = L.name === 'deep';
    const p = rock(rr(0.04, 0.09), L.speck, { m: metal ? 0.7 : 0, r: metal ? 0.3 : 0.9 }, 0, 0.25);
    p.position.set(rr(-0.36, 0.36), rr(-0.36, 0.36), 0.47); g.add(p);
  }
  if (L.name === 'topsoil') {
    for (let i = 0; i < 2; i++) { const t = tor(rr(0.15, 0.25), 0.015, '#C9A26B', {}, rr(1, 2)); at(t, rr(-0.2, 0.2), rr(-0.2, 0.2), 0.5, 0, 0, rr(0, 6)); g.add(t); }
  }
  if (L.name === 'bedrock') {
    for (let i = 0; i < 3; i++) { const cr = mesh(new THREE.OctahedronGeometry(rr(0.05, 0.08)), M('#7FD1C4', { r: 0.2, m: 0.2, e: '#2E9C93', ei: 0.4 })); cr.position.set(rr(-0.3, 0.3), rr(-0.3, 0.3), 0.5); g.add(cr); }
  }
  return g;
}
export function brokenBlock(L) {
  srand(500 + LAYERS.indexOf(L) * 13);
  const g = new THREE.Group();
  const parts = [[-0.25, 0.24, 0.47, 0.5], [0.26, 0.26, 0.46, 0.46], [-0.24, -0.25, 0.5, 0.48], [0.25, -0.24, 0.48, 0.5]];
  parts.forEach(([x, y, w, h], i) => {
    const geo = new RoundedBoxGeometry(w, h, 0.96, 3, 0.07); jitter(geo, 0.025);
    const m = mesh(geo, M(L.base, { r: L.rough, flat: true }));
    m.position.set(x * 1.06, y * 1.06, rr(-0.06, 0.02)); m.rotation.set(rr(-0.08, 0.08), rr(-0.1, 0.1), rr(-0.12, 0.12));
    g.add(m);
    const sp = rock(0.05, L.speck); sp.position.set(x, y, 0.47); g.add(sp);
  });
  return g;
}
export function cavity(o = {}) {
  const g = new THREE.Group();
  const inner = 0.64, depth = 0.6, o5 = 0.5, i5 = inner / 2, z = -depth;
  const back = mesh(new THREE.PlaneGeometry(inner, inner), M('#33261F', { r: 1 })); back.position.z = z; g.add(back);
  const quads = [
    [[-o5, o5, 0], [o5, o5, 0], [i5, i5, z], [-i5, i5, z]],
    [[-o5, -o5, 0], [-i5, -i5, z], [i5, -i5, z], [o5, -o5, 0]],
    [[-o5, o5, 0], [-i5, i5, z], [-i5, -i5, z], [-o5, -o5, 0]],
    [[o5, o5, 0], [o5, -o5, 0], [i5, -i5, z], [i5, i5, z]]
  ];
  const wallMat = M('#4A372B', { r: 1, side: THREE.DoubleSide, flat: true });
  quads.forEach((q) => {
    const geo = new THREE.BufferGeometry();
    const a = q[0], b = q[1], c = q[2], d = q[3];
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3));
    geo.computeVertexNormals();
    const m = mesh(geo, wallMat); m.castShadow = false; g.add(m);
  });
  for (let i = 0; i < 5; i++) { const pb = rock(rr(0.03, 0.06), '#5C3D26'); pb.position.set(rr(-0.25, 0.25), -inner / 2 + 0.03, rr(-0.5, -0.1)); g.add(pb); }
  if (o.water) {
    const w = mesh(new THREE.PlaneGeometry(inner + 0.2, 0.62), M('#2E8C9A', { r: 0.15, m: 0.1, t: true, op: 0.9, e: '#1E6E7A', ei: 0.3 }));
    w.position.set(0, -0.19, -0.05); g.add(w);
    const top = mesh(new THREE.PlaneGeometry(inner + 0.2, 0.5), M('#7FD1C4', { r: 0.1, t: true, op: 0.85 })); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.12, -0.3); g.add(top);
  }
  if (o.oil) {
    const blob = sph(0.26, M('#121012', { r: 0.08, m: 0.3 })); blob.scale.set(1, 0.8, 0.6); blob.position.set(0, -0.08, -0.25); g.add(blob);
    const sheen = sph(0.07, M('#7FD1C4', { e: '#2E9C93', ei: 0.6, r: 0.1 })); sheen.position.set(-0.08, 0.02, -0.08); sheen.scale.set(1, 0.6, 0.4); g.add(sheen);
  }
  return g;
}
