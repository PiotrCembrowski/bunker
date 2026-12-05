import * as L from './lastshelter-models.js';
const { THREE, C } = L;
export const jobs = {};
const sizes = {};
function job(name, w, h, fn) { sizes[name] = [w, h]; jobs[name] = async () => { const { renderer, scene } = L.setup(w, h, fn.opts || {}); const camera = await fn(scene, w, h, renderer); return { renderer, scene, camera }; }; }
export { sizes };

/* tiles: 128x128 front-on */
function tileCam() { const c = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 50); c.position.set(0, 0, 10); c.lookAt(0, 0, 0); return c; }
function tileLights(scene) { scene.environmentIntensity = 0.22; L.dayLights(scene, { keyPos: [-4, 6, 8], key: 2.3, hemi: 1.15, shadowSize: 2, rim: 0.4 }); }
L.LAYERS.forEach((ly, i) => {
  job(`tile_${i}_a`, 128, 128, (s) => { tileLights(s); s.add(L.soilBlock(ly, 0)); return tileCam(); });
  job(`tile_${i}_b`, 128, 128, (s) => { tileLights(s); s.add(L.soilBlock(ly, 1)); return tileCam(); });
  job(`tile_${i}_x`, 128, 128, (s) => { tileLights(s); s.add(L.brokenBlock(ly)); return tileCam(); });
});
job('tile_dug', 128, 128, (s) => { tileLights(s); s.add(L.cavity()); return tileCam(); });
job('tile_water', 128, 128, (s) => { tileLights(s); s.add(L.cavity({ water: true })); return tileCam(); });
job('tile_oil', 128, 128, (s) => { tileLights(s); s.add(L.cavity({ oil: true })); return tileCam(); });

/* ---------- yard strips (front edge at image bottom) ---------- */
function yardCam(W, w, h, pitch) {
  const p = pitch * Math.PI / 180;
  const cam = new THREE.OrthographicCamera(-W / 2, W / 2, W * h / w, 0, 0.1, 400);
  cam.position.set(0, Math.sin(p) * 100, Math.cos(p) * 100); cam.lookAt(0, 0, 0);
  cam.bottom = -0.01; cam.top = W * h / w - 0.01; cam.updateProjectionMatrix();
  return cam;
}
function yard(scene, W, holeX, o = {}) {
  L.srand(7);
  const ground = L.box(W + 6, 0.4, 12, C.grass, { r: 0.95 }); ground.position.set(0, -0.2, -6); scene.add(ground);
  for (let i = 0; i < 26; i++) { const t = L.cone(0.05, 0.16, C.grassD, {}, 5); t.position.set(L.rr(-W / 2, W / 2), 0.07, L.rr(-6, -0.2)); scene.add(t); }
  const holeG = L.hole(0.92, 0.8); holeG.position.set(holeX, 0, -0.42); scene.add(holeG);
  const ho = L.homeowner(); L.at(ho, holeX - 1.05, 0, -0.75, 0, 0.45, 0, 0.62); scene.add(ho);
  const dp = L.dirtPile(1.1); dp.position.set(holeX + 1.35, 0, -0.9); scene.add(dp);
  const hs = L.house(); L.at(hs, o.houseX ?? -2.7, 0, o.houseZ ?? -3.6, 0, 0.32, 0, o.houseS ?? 0.78); scene.add(hs);
  const fc = L.fence(o.fenceN ?? 12); L.at(fc, o.fenceX ?? -0.9, 0, -3.1, 0, 0, 0, 0.8); scene.add(fc);
  const sh = L.shed(); L.at(sh, o.shedX ?? 3.25, 0, -2.9, 0, -0.35, 0, 0.85); scene.add(sh);
  const tr = L.tree(0.9); tr.position.set(o.treeX ?? 1.2, 0, -4.4); scene.add(tr);
  const wb = L.wheelbarrow(); L.at(wb, o.wbX ?? 2.5, 0, -1.25, 0, -0.6, 0, 0.75); scene.add(wb);
  [[-3.6, -1.4], [o.bushX ?? -1.9, -2.6], [3.9, -1.5]].forEach(([x, z]) => { const b = L.bush(0.8); b.position.set(x, 0, z); scene.add(b); });
  if (o.extra) o.extra(scene);
}
{
  const fn = (s, w, h) => { L.dayLights(s, { shadowSize: 9, keyPos: [-5, 10, 7] }); const W = 390 / 44; yard(s, W, 212 / 44 - W / 2); return yardCam(W, w, h, 24); };
  job('yard_m', 780, 316, fn);
}
{
  const fn = (s, w, h) => {
    L.dayLights(s, { shadowSize: 12, keyPos: [-5, 10, 7] }); const W = 694 / 52;
    yard(s, W, 350 / 52 - W / 2, { houseX: -4.6, houseS: 0.85, fenceX: -2.6, fenceN: 18, shedX: 4.9, treeX: 2.2, wbX: 2.3, bushX: -3.2, extra: (sc) => {
      const dr = new THREE.Group(); [[-0.4, 0], [0.4, 0]].forEach(([x]) => dr.add(L.at(L.box(0.06, 2.0, 0.06, '#9AA0A6', { t: true, op: 0.45 }), x * 0.5, 1.0, 0, 0, 0, -x * 0.25)));
      dr.add(L.at(L.box(0.6, 0.06, 0.06, '#9AA0A6', { t: true, op: 0.45 }), 0, 0.7, 0)); L.at(dr, 6.0, 0, -2.4); sc.add(dr);
    } });
    return yardCam(W, w, h, 24);
  };
  job('yard_d', 1388, 380, fn);
}

/* ---------- voxel diorama ---------- */
function diorama(scene, o = {}) {
  const S = 0.5, NX = 12, NZ = 8, NY = 8;
  const rows = ['topsoil', 'clay', 'clay', 'rock', 'rock', 'deep', 'deep', 'bedrock'];
  const geo = new (L.THREE.BoxGeometry)(S * 0.96, S * 0.96, S * 0.96);
  const { RoundedBoxGeometry } = o.RB;
  const rgeo = new RoundedBoxGeometry(S * 0.97, S * 0.97, S * 0.97, 2, 0.05);
  const carved = (x, y, z) => {
    if (x === 4 && y <= 4 && z <= 2) return true;
    if (y >= 4 && y <= 6 && x >= 5 && x <= 10 && z <= 3) return true;
    if (y === 4 && x === 4 && z <= 2) return true;
    return false;
  };
  const byLayer = {};
  for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) for (let z = 0; z < NZ; z++) {
    if (carved(x, y, z)) continue;
    const exposed = z === 0 || x === NX - 1 || y === 0 || carved(x, y, z - 1) || carved(x + 1, y, z) || carved(x, y - 1, z) || carved(x - 1, y, z) || carved(x, y + 1, z);
    if (!exposed) continue;
    (byLayer[rows[y]] ||= []).push([x, y, z]);
  }
  const col = { topsoil: '#7A5233', clay: '#B5653A', rock: '#8C877C', deep: '#4B4A55', bedrock: '#2A2630' };
  const root = new THREE.Group();
  const m4 = new THREE.Matrix4(); const cvar = new THREE.Color();
  L.srand(3);
  for (const [k, list] of Object.entries(byLayer)) {
    const im = new THREE.InstancedMesh(rgeo, L.M('#ffffff', { r: 0.9 }), list.length);
    list.forEach(([x, y, z], i) => {
      m4.makeTranslation((x - NX / 2 + 0.5) * S, -(y + 0.5) * S, -(z + 0.5) * S); im.setMatrixAt(i, m4);
      cvar.set(col[k]).offsetHSL(0, 0, L.rr(-0.035, 0.035)); im.setColorAt(i, cvar);
    });
    im.castShadow = true; im.receiveShadow = true; root.add(im);
  }
  for (let x = 0; x < NX; x++) for (let z = 0; z < NZ; z++) {
    if (carved(x, 0, z)) continue;
    const g = L.rbox(S * 0.98, 0.1, S * 0.98, 0.03, L.rnd() > 0.5 ? '#7FB069' : '#76A862', { r: 0.95 });
    g.position.set((x - NX / 2 + 0.5) * S, 0.03, -(z + 0.5) * S); root.add(g);
  }
  const specks = [['clay', 1, '#F2C9A0'], ['rock', 3, '#5E5A52'], ['deep', 5, '#E8B530'], ['deep', 6, '#E8B530'], ['bedrock', 7, '#5FB3B8']];
  specks.forEach(([k, y, c]) => { for (let i = 0; i < 7; i++) { const x = Math.floor(L.rr(0, NX)); if (carved(x, y, 0)) continue; const r = L.rock(0.05, c, k === 'deep' ? { m: 0.7, r: 0.3 } : {}); r.position.set((x - NX / 2 + 0.5) * S + L.rr(-0.15, 0.15), -(y + 0.5) * S + L.rr(-0.15, 0.15), 0.01); root.add(r); } });
  for (let x = 9; x <= 11; x++) { }
  const oil = L.sph(0.22, L.M('#121012', { r: 0.1, m: 0.3 })); oil.scale.set(1.4, 0.7, 0.5); oil.position.set((2 - NX / 2) * S, -7.5 * S, 0.02); root.add(oil);
  const lad = new THREE.Group();
  lad.add(L.at(L.box(0.04, 2.6, 0.04, C.woodL), -0.14, 0, 0)); lad.add(L.at(L.box(0.04, 2.6, 0.04, C.woodL), 0.14, 0, 0));
  for (let i = 0; i < 9; i++) lad.add(L.at(L.box(0.28, 0.035, 0.035, C.woodL), 0, -1.2 + i * 0.3, 0));
  L.at(lad, (4 - NX / 2 + 0.5) * S, -1.15, -0.6); root.add(lad);
  // bunker room
  const rx0 = (5 - NX / 2) * S, rx1 = (11 - NX / 2) * S, ry0 = -7 * S, ry1 = -4 * S, rz = -4 * S;
  const room = new THREE.Group();
  const night = !!o.night;
  room.add(L.at(L.box(rx1 - rx0, 0.06, -rz, '#8C877C'), (rx0 + rx1) / 2, ry0 + 0.03, rz / 2));
  room.add(L.at(L.box(rx1 - rx0, ry1 - ry0, 0.06, '#E8DCC0'), (rx0 + rx1) / 2, (ry0 + ry1) / 2, rz + 0.03));
  room.add(L.at(L.box(rx1 - rx0, 0.12, 0.08, C.teal), (rx0 + rx1) / 2, ry0 + 0.12, rz + 0.08));
  const bulb = L.sph(0.08, L.M('#FFF3C4', { e: '#FFE08A', ei: 2 })); bulb.position.set((rx0 + rx1) / 2, ry1 - 0.18, rz / 2); room.add(bulb);
  const pl = new THREE.PointLight('#FFD98A', night ? 6 : 3, 4, 1.5); pl.position.copy(bulb.position); pl.position.y -= 0.1; room.add(pl);
  const bunk = new THREE.Group();
  bunk.add(L.at(L.rbox(0.9, 0.1, 0.42, 0.03, C.red), 0, 0.3, 0)); bunk.add(L.at(L.rbox(0.9, 0.1, 0.42, 0.03, C.tealD), 0, 0.8, 0));
  [[-0.45, -0.2], [0.45, -0.2], [-0.45, 0.2], [0.45, 0.2]].forEach(([x, z]) => bunk.add(L.at(L.box(0.04, 1.0, 0.04, '#6B675E'), x, 0.5, z)));
  bunk.add(L.at(L.rbox(0.22, 0.08, 0.3, 0.03, C.cream), -0.3, 0.38, 0)); bunk.add(L.at(L.rbox(0.22, 0.08, 0.3, 0.03, C.cream), -0.3, 0.88, 0));
  L.at(bunk, rx0 + 0.6, ry0 + 0.06, rz + 0.35); room.add(bunk);
  const tbl = new THREE.Group(); tbl.add(L.at(L.rbox(0.6, 0.06, 0.4, 0.02, C.wood), 0, 0.38, 0)); tbl.add(L.at(L.cyl(0.04, 0.04, 0.36, C.ink), 0, 0.18, 0));
  tbl.add(L.at(L.box(0.1, 0.01, 0.14, C.cream), -0.1, 0.42, 0.02, 0, 0.3)); tbl.add(L.at(L.box(0.1, 0.01, 0.14, C.cream), 0.12, 0.42, -0.02, 0, -0.2));
  L.at(tbl, rx0 + 1.6, ry0 + 0.06, rz / 2 - 0.1); room.add(tbl);
  const shelf = new THREE.Group(); shelf.add(L.at(L.box(0.5, 0.04, 0.2, C.woodL), 0, 0, 0)); [C.red, C.mustard, C.teal, C.red].forEach((c, i) => shelf.add(L.at(L.cyl(0.05, 0.05, 0.12, c, { m: 0.4, r: 0.4 }), -0.18 + i * 0.12, 0.08, 0)));
  L.at(shelf, rx1 - 0.45, ry1 - 0.5, rz + 0.15); room.add(shelf);
  const scr = L.box(0.35, 0.25, 0.05, '#1B2422'); scr.position.set(rx1 - 0.45, ry0 + 0.55, rz + 0.1); room.add(scr);
  const scrG = L.box(0.29, 0.19, 0.02, L.M(C.green, { e: C.green, ei: 1.2 })); scrG.position.set(rx1 - 0.45, ry0 + 0.55, rz + 0.13); room.add(scrG);
  if (o.inside) o.inside(room, { rx0, rx1, ry0, ry1, rz });
  root.add(room);
  // surface
  const top = new THREE.Group();
  const hs = L.house(); L.at(hs, -1.6, 0.08, -2.4, 0, 0.0, 0, 0.62); top.add(hs);
  const sh = L.shed(); L.at(sh, 2.35, 0.08, -3.0, 0, 0, 0, 0.6); top.add(sh);
  const fc = L.fence(9); L.at(fc, -0.4, 0.08, -3.7, 0, 0, 0, 0.6); top.add(fc);
  const tr = L.tree(0.75); tr.position.set(0.6, 0.08, -3.4); top.add(tr);
  const dp = L.dirtPile(0.7); dp.position.set(-0.05, 0.08, -0.55); top.add(dp);
  if (!o.noOwner) { const ho = L.homeowner(); L.at(ho, -0.95, 0.08, -0.6, 0, 0.5, 0, 0.45); top.add(ho); }
  root.add(top);
  return root;
}
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
job('hero', 1170, 990, (s, w, h) => {
  L.dayLights(s, { shadowSize: 6, keyPos: [-6, 9, 8], hemi: 1.4, key: 2.4 });
  const d = diorama(s, { RB: { RoundedBoxGeometry } }); s.add(d);
  const clk = L.clock3d(3); L.at(clk, 2.2, 1.9, -0.9, 0, 0.66, 0, 0.6); s.add(clk);
  const cam = L.orthoFit(s, 38, 26, w, h, 0.04);
  return cam;
});
job('sirens', 1400, 784, (s, w, h) => {
  s.add(new THREE.HemisphereLight('#5A7A9A', '#1B2422', 1.1));
  const moon = new THREE.DirectionalLight('#AFC4F0', 1.3); moon.position.set(-5, 8, 6); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); s.add(moon);
  const red = new THREE.PointLight('#FF4A30', 7, 6, 1.6); red.position.set(-1.6, 1.6, -1.2); s.add(red);
  const d = diorama(s, { RB: { RoundedBoxGeometry }, night: true, noOwner: true, inside: (room, b) => {
    const ho = L.homeowner({ shovel: false }); L.at(ho, b.rx0 + 1.25, b.ry0 + 0.06, b.rz / 2 + 0.1, 0, 0.6, 0, 0.42); room.add(ho);
    const ct = L.cat(); L.at(ct, b.rx0 + 2.05, b.ry0 + 0.06, b.rz / 2 + 0.15, 0, -0.5, 0, 0.55); room.add(ct);
    const toilet = new THREE.Group(); const gm = L.M(C.gold, { m: 0.9, r: 0.25 });
    toilet.add(L.at(L.rbox(0.28, 0.24, 0.34, 0.08, gm), 0, 0.14, 0)); toilet.add(L.at(L.rbox(0.3, 0.32, 0.1, 0.04, gm), 0, 0.4, -0.15)); toilet.add(L.at(L.tor(0.12, 0.03, gm), 0, 0.27, 0.02, Math.PI / 2));
    L.at(toilet, b.rx1 - 0.35, b.ry0 + 0.06, b.rz / 2 - 0.2, 0, -0.4); room.add(toilet);
  } });
  s.add(d);
  d.traverse((m) => { if (m.isMesh && m.material && m.material.color && !m.material.emissiveIntensity) {} });
  const clk = L.clock3d(0, true); L.at(clk, 2.2, 1.9, -0.9, 0, 0.66, 0, 0.6); s.add(clk);
  const cl = new THREE.PointLight('#FF6040', 4, 3); cl.position.set(2.2, 1.9, -0.3); s.add(cl);
  return L.orthoFit(s, 38, 24, w, h, 0.03);
});

/* ---------- bunker rooms (dollhouse view) ---------- */
const TIER = [
  { wall: '#D9B886', side: '#C9A26B', floor: '#8A6A43', ceil: '#9A7748', plank: true },
  { wall: '#DCD3C0', side: '#C9C0AC', floor: '#8C877C', ceil: '#A79C88' },
  { wall: '#D6F3EE', side: '#B5E3DC', floor: '#2E9C93', ceil: '#9FD8D0', glow: true }
];
function roomShell(t) {
  const T = TIER[t]; const g = new THREE.Group(); const W = 2.2, H = 1.32, D = 1.3;
  g.add(L.at(L.box(W, 0.08, D, T.floor, { r: 0.9 }), 0, -0.04, -D / 2));
  g.add(L.at(L.box(W, H, 0.08, T.wall, { r: 0.95 }), 0, H / 2, -D));
  g.add(L.at(L.box(0.08, H, D, T.side, { r: 0.95 }), -W / 2, H / 2, -D / 2));
  g.add(L.at(L.box(0.08, H, D, T.side, { r: 0.95 }), W / 2, H / 2, -D / 2));
  g.add(L.at(L.box(W, 0.08, D, T.ceil), 0, H + 0.04, -D / 2));
  if (T.plank) for (let i = 1; i < 4; i++) g.add(L.at(L.box(W, 0.015, 0.02, '#B08A57'), 0, i * H / 4, -D + 0.05));
  if (T.glow) { const s = L.box(W - 0.3, 0.04, 0.04, L.M(C.green, { e: C.green, ei: 1.5 })); s.position.set(0, H - 0.06, -D + 0.08); g.add(s); }
  const bulb = L.sph(0.06, L.M('#FFF3C4', { e: '#FFE08A', ei: 2 })); bulb.position.set(0, H - 0.12, -D / 2); g.add(bulb);
  const pl = new THREE.PointLight('#FFE2A8', 2.2, 4, 1.4); pl.position.set(0, H - 0.25, -D / 2 + 0.2); g.add(pl);
  g.userData.dims = { W, H, D };
  return g;
}
function props(kind, t) {
  const g = new THREE.Group();
  if (kind === 'bunks') {
    const n = t === 0 ? 1 : 2;
    for (let k = 0; k < n; k++) {
      const x = n === 1 ? -0.1 : -0.5 + k * 1.0; const b = new THREE.Group();
      if (t === 0) { b.add(L.at(L.rbox(0.8, 0.2, 0.45, 0.03, C.woodL), 0, 0.1, 0)); b.add(L.at(L.rbox(0.8, 0.2, 0.45, 0.03, C.woodL), 0.9, 0.1, 0)); b.add(L.at(L.rbox(0.74, 0.08, 0.4, 0.03, '#A79C88'), 0, 0.24, 0)); b.add(L.at(L.rbox(0.74, 0.08, 0.4, 0.03, C.red), 0.9, 0.24, 0)); b.add(L.at(L.rbox(0.2, 0.07, 0.28, 0.03, C.cream), -0.24, 0.31, 0)); }
      else if (t === 1) { [0.3, 0.8].forEach((y, i) => { b.add(L.at(L.rbox(0.8, 0.08, 0.42, 0.03, i ? C.mustard : C.tealD), 0, y, 0)); b.add(L.at(L.rbox(0.2, 0.06, 0.28, 0.03, C.cream), -0.26, y + 0.07, 0)); }); [[-0.4, -0.2], [0.4, -0.2], [-0.4, 0.2], [0.4, 0.2]].forEach(([px, pz]) => b.add(L.at(L.box(0.04, 1.0, 0.04, '#6B675E', { m: 0.5, r: 0.4 }), px, 0.5, pz))); }
      else { [0.3, 0.78].forEach((y) => { b.add(L.at(L.rbox(0.85, 0.34, 0.46, 0.15, C.teal), 0, y, 0)); b.add(L.at(L.rbox(0.6, 0.2, 0.05, 0.08, L.M('#C9F1EA', { t: true, op: 0.7, r: 0.1 })), 0, y + 0.02, 0.22)); b.add(L.at(L.sph(0.03, L.M(C.green, { e: C.green, ei: 2 })), 0.34, y, 0.24)); }); }
      L.at(b, x, 0, -0.75); g.add(b);
    }
    if (t === 0) { const box = L.rbox(0.35, 0.3, 0.3, 0.02, C.woodL); box.position.set(0.85, 0.15, -0.95); g.add(box); }
  } else if (kind === 'airlock') {
    const d = new THREE.Group(); d.add(L.at(L.cyl(0.45, 0.45, 0.1, C.teal, { m: 0.4, r: 0.4 }, 32), 0, 0, 0, Math.PI / 2)); d.add(L.at(L.tor(0.2, 0.035, C.mustard, { m: 0.5 }), 0, 0, 0.07)); d.add(L.at(L.box(0.5, 0.04, 0.04, C.mustard), 0, 0, 0.08)); d.add(L.at(L.box(0.04, 0.5, 0.04, C.mustard), 0, 0, 0.08)); d.add(L.at(L.tor(0.47, 0.04, '#6B675E', { m: 0.6 }), 0, 0, 0.03));
    L.at(d, 0.2, 0.62, -1.2); g.add(d);
    const lad = new THREE.Group(); lad.add(L.at(L.box(0.04, 1.3, 0.04, '#6B675E'), -0.15, 0.65, 0)); lad.add(L.at(L.box(0.04, 1.3, 0.04, '#6B675E'), 0.15, 0.65, 0)); for (let i = 0; i < 5; i++) lad.add(L.at(L.box(0.3, 0.03, 0.03, '#6B675E'), 0, 0.15 + i * 0.25, 0)); L.at(lad, -0.75, 0, -0.9); g.add(lad);
  } else if (kind === 'food') {
    const sh = new THREE.Group(); [0.3, 0.7].forEach((y) => { sh.add(L.at(L.box(0.9, 0.04, 0.3, '#ECEFEA', { m: 0.3 }), 0, y, 0)); [C.red, C.mustard, C.teal, C.red, C.mustard].forEach((c, i) => sh.add(L.at(L.cyl(0.06, 0.06, 0.16, c, { m: 0.5, r: 0.35 }), -0.34 + i * 0.17, y + 0.1, 0))); });
    L.at(sh, -0.5, 0, -1.05); g.add(sh);
    const pl = new THREE.Group(); pl.add(L.at(L.rbox(0.8, 0.22, 0.4, 0.04, '#5C3D26'), 0, 0.11, 0)); for (let i = 0; i < 5; i++) { pl.add(L.at(L.cone(0.07, 0.3, '#5FB35A'), -0.3 + i * 0.15, 0.36, L.rr(-0.08, 0.08))); pl.add(L.at(L.ico(0.07, '#B4432F'), -0.3 + i * 0.15, 0.3, 0.12)); }
    const lamp = L.box(0.8, 0.04, 0.2, L.M('#F0A0F0', { e: '#C060FF', ei: 0.6 })); lamp.position.set(0, 0.85, 0); pl.add(lamp);
    L.at(pl, 0.5, 0, -0.75); g.add(pl);
  } else if (kind === 'water') {
    g.add(L.at(L.cyl(0.32, 0.32, 0.9, C.turq, { m: 0.2, r: 0.3 }), -0.45, 0.45, -0.85));
    g.add(L.at(L.tor(0.33, 0.03, '#6B675E', { m: 0.6 }), -0.45, 0.6, -0.85, Math.PI / 2));
    g.add(L.at(L.cyl(0.05, 0.05, 0.8, '#6B675E', { m: 0.6 }), 0.0, 0.85, -0.85, 0, 0, Math.PI / 2));
    g.add(L.at(L.cyl(0.05, 0.05, 0.7, '#6B675E', { m: 0.6 }), 0.4, 0.5, -0.85));
    g.add(L.at(L.rbox(0.36, 0.3, 0.3, 0.04, C.cream), 0.55, 0.15, -0.8));
    g.add(L.at(L.sph(0.07, L.M('#7FD1C4', { t: true, op: 0.8 })), 0.4, 0.35, -0.75));
  } else if (kind === 'generator') {
    const gen = new THREE.Group(); gen.add(L.at(L.rbox(0.9, 0.55, 0.5, 0.06, C.mustard, { m: 0.3, r: 0.45 }), 0, 0.28, 0)); for (let i = 0; i < 4; i++) gen.add(L.at(L.box(0.5, 0.03, 0.02, C.ink), 0, 0.15 + i * 0.08, 0.26)); gen.add(L.at(L.cyl(0.05, 0.05, 0.6, '#6B675E', { m: 0.6 }), 0.3, 0.85, -0.1)); gen.add(L.at(L.box(0.12, 0.2, 0.02, C.red), -0.3, 0.38, 0.26));
    L.at(gen, -0.3, 0, -0.85); g.add(gen);
    const bar = new THREE.Group(); bar.add(L.at(L.cyl(0.17, 0.17, 0.5, C.ink, { r: 0.5 }), 0, 0.25, 0)); bar.add(L.at(L.tor(0.17, 0.02, C.teal), 0, 0.12, 0, Math.PI / 2)); bar.add(L.at(L.tor(0.17, 0.02, C.teal), 0, 0.38, 0, Math.PI / 2));
    L.at(bar, 0.6, 0, -0.7); g.add(bar);
  } else if (kind === 'air') {
    const fan = new THREE.Group(); fan.add(L.at(L.cyl(0.36, 0.36, 0.1, C.cream, {}, 32), 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) fan.add(L.at(L.rbox(0.3, 0.1, 0.02, 0.03, C.teal), Math.cos(i * 1.57) * 0.14, Math.sin(i * 1.57) * 0.14, 0.06, 0, 0, i * 1.57 + 0.4)); fan.add(L.at(L.tor(0.36, 0.03, '#6B675E', { m: 0.5 }), 0, 0, 0.05));
    L.at(fan, -0.4, 0.7, -1.2); g.add(fan);
    g.add(L.at(L.rbox(0.45, 0.8, 0.4, 0.04, '#A79C88', { m: 0.3 }), 0.55, 0.4, -0.95));
    for (let i = 0; i < 5; i++) g.add(L.at(L.box(0.35, 0.03, 0.02, '#6B675E'), 0.55, 0.2 + i * 0.12, -0.74));
  } else if (kind === 'medical') {
    g.add(L.at(L.rbox(0.95, 0.12, 0.45, 0.03, C.cream), -0.3, 0.42, -0.75)); g.add(L.at(L.box(0.04, 0.4, 0.04, '#9AA0A6'), -0.7, 0.2, -0.6)); g.add(L.at(L.box(0.04, 0.4, 0.04, '#9AA0A6'), 0.1, 0.2, -0.6)); g.add(L.at(L.rbox(0.25, 0.08, 0.3, 0.03, '#FFFFFF'), -0.62, 0.52, -0.75));
    const cab = new THREE.Group(); cab.add(L.rbox(0.45, 0.55, 0.25, 0.03, C.cream)); cab.add(L.at(L.box(0.08, 0.28, 0.02, C.red), 0, 0, 0.13)); cab.add(L.at(L.box(0.28, 0.08, 0.02, C.red), 0, 0, 0.13)); L.at(cab, 0.6, 0.75, -1.1); g.add(cab);
  } else if (kind === 'workshop') {
    g.add(L.at(L.rbox(1.3, 0.08, 0.45, 0.02, C.wood), 0, 0.5, -0.9)); g.add(L.at(L.box(0.05, 0.5, 0.05, C.ink), -0.6, 0.25, -0.75)); g.add(L.at(L.box(0.05, 0.5, 0.05, C.ink), 0.6, 0.25, -0.75));
    g.add(L.at(L.box(1.3, 0.6, 0.03, C.woodL), 0, 0.95, -1.2));
    g.add(L.at(L.box(0.04, 0.35, 0.04, C.wood), -0.4, 0.95, -1.15, 0, 0, 0.2)); g.add(L.at(L.rbox(0.18, 0.08, 0.06, 0.02, C.steel, { m: 0.6 }), -0.43, 1.12, -1.15)); g.add(L.at(L.tor(0.1, 0.025, C.red), 0.1, 1.0, -1.15)); g.add(L.at(L.box(0.3, 0.05, 0.04, C.steel, { m: 0.6 }), 0.4, 0.95, -1.15, 0, 0, -0.5));
    g.add(L.at(L.rbox(0.25, 0.18, 0.2, 0.03, C.red), 0.35, 0.63, -0.85));
  }
  return g;
}
function roomScene(s, kind, t, w, h) {
  s.add(new THREE.HemisphereLight('#FFF3D6', '#7A5A40', 1.0));
  const key = new THREE.DirectionalLight('#FFF0D2', 1.4); key.position.set(-2, 4, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); s.add(key);
  const sh = roomShell(t); s.add(sh); s.add(props(kind, t));
  const cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 100);
  const z = w / h > 1.9 ? 3.25 : 3.75; cam.position.set(0.12, 0.9, z); cam.lookAt(0, 0.62, -0.6);
  return cam;
}
[['airlock', 1], ['bunks', 0], ['bunks', 1], ['bunks', 2], ['food', 2], ['water', 0], ['generator', 0], ['air', 0], ['medical', 0], ['workshop', 0]].forEach(([k, t]) => {
  job(`room_${k}_${t}`, 440, 264, (s, w, h) => roomScene(s, k, t, w, h));
});
[0, 1, 2].forEach((t) => job(`roombig_bunks_${t}`, 1044, 492, (s, w, h) => roomScene(s, 'bunks', t, w, h)));

/* ---------- items / icons ---------- */
const gold = () => L.M('#F2C14A', { m: 0.75, r: 0.3 });
const ITEMS = {
  coins: () => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) g.add(L.at(L.cyl(0.42, 0.42, 0.09, gold(), 32), L.rr(-0.04, 0.04), 0.05 + i * 0.1, L.rr(-0.04, 0.04))); g.add(L.at(L.cyl(0.42, 0.42, 0.09, gold(), 32), 0.65, 0.2, 0.2, 1.2, 0, 0.3)); g.add(L.at(L.cyl(0.42, 0.42, 0.09, gold(), 32), -0.5, 0.05, 0.4)); return g; },
  caps: () => { const g = new THREE.Group(); const cap = (c) => { const k = new THREE.Group(); k.add(L.cyl(0.42, 0.46, 0.14, c, { m: 0.5, r: 0.35 }, 20)); k.add(L.at(L.cyl(0.3, 0.3, 0.02, C.cream, {}, 24), 0, 0.075, 0)); return k; }; g.add(L.at(cap(C.red), -0.3, 0.07, 0.1)); g.add(L.at(cap(C.teal), 0.35, 0.18, -0.15, 0.3, 0, 0.25)); return g; },
  rocket: () => { const g = new THREE.Group(); const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(0.32 * Math.sin(Math.PI * Math.min(1, t * 1.2)) + 0.02, t * 1.5)); } g.add(L.mesh(new THREE.LatheGeometry(pts, 24), L.M(C.red, { m: 0.5, r: 0.3 }))); g.add(L.at(L.cyl(0.13, 0.13, 0.05, C.turq, { r: 0.1 }), 0, 0.85, 0.27, Math.PI / 2)); g.add(L.at(L.tor(0.13, 0.03, C.mustard, { m: 0.6 }), 0, 0.85, 0.28)); for (let i = 0; i < 3; i++) { const f = L.rbox(0.05, 0.4, 0.3, 0.02, C.mustard, { m: 0.4 }); f.position.set(Math.sin(i * 2.09) * 0.3, 0.2, Math.cos(i * 2.09) * 0.3); f.rotation.y = i * 2.09; g.add(f); } g.add(L.at(L.box(0.06, 0.3, 0.06, C.steel, { m: 0.6 }), 0.36, 0.6, 0, 0, 0, Math.PI / 2)); g.rotation.z = -0.35; return g; },
  key: () => { const g = new THREE.Group(); const rust = L.M('#A0522D', { r: 0.9, m: 0.3, flat: true }); g.add(L.at(L.tor(0.3, 0.09, rust), -0.6, 0.12, 0, Math.PI / 2)); g.add(L.at(L.cyl(0.07, 0.07, 1.1, rust), 0.15, 0.12, 0, 0, 0, Math.PI / 2)); g.add(L.at(L.box(0.08, 0.25, 0.12, rust), 0.55, 0.0, 0, 0, 0, 0)); g.add(L.at(L.box(0.08, 0.18, 0.12, rust), 0.4, 0.02, 0)); [[-0.2, 0.18], [0.3, 0.15]].forEach(([x, y]) => g.add(L.at(L.sph(0.06, '#C9704A', { flat: true }), x, y, 0.06))); return g; },
  ring: () => { const g = new THREE.Group(); g.add(L.at(L.tor(0.42, 0.09, gold()), 0, 0.5, 0)); const gem = L.mesh(new THREE.OctahedronGeometry(0.2), L.M(C.turq, { r: 0.05, m: 0.1, e: '#2E9C93', ei: 0.3 })); gem.scale.set(1, 1.2, 1); gem.position.set(0, 1.0, 0); g.add(gem); g.add(L.at(L.cyl(0.12, 0.08, 0.1, gold()), 0, 0.88, 0)); g.rotation.y = 0.5; return g; },
  pottery: () => { const g = new THREE.Group(); const pts = [[0.0, 0], [0.25, 0.02], [0.42, 0.3], [0.48, 0.6], [0.38, 0.95], [0.2, 1.1], [0.2, 1.3], [0.28, 1.35]].map(([x, y]) => new THREE.Vector2(x, y)); g.add(L.mesh(new THREE.LatheGeometry(pts, 28), L.M('#C9704A', { r: 0.85 }))); g.add(L.at(L.tor(0.47, 0.03, C.cream), 0, 0.55, 0, Math.PI / 2)); g.add(L.at(L.tor(0.18, 0.04, '#B5653A', {}, Math.PI), -0.33, 1.0, 0, 0, 0, Math.PI / 2 + 0.3)); g.add(L.at(L.tor(0.18, 0.04, '#B5653A', {}, Math.PI), 0.33, 1.0, 0, 0, Math.PI, Math.PI / 2 + 0.3)); return g; },
  helmet: () => { const g = new THREE.Group(); const olive = L.M('#6F7A5A', { r: 0.7, m: 0.3 }); const d = L.mesh(new THREE.SphereGeometry(0.55, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), olive); g.add(d); g.add(L.at(L.cyl(0.72, 0.72, 0.05, olive, 32), 0, 0.02, 0)); g.add(L.at(L.tor(0.3, 0.03, '#4E4136', {}, Math.PI), 0.0, 0.02, 0.0, Math.PI / 2)); g.add(L.at(L.sph(0.05, '#C9D1B4'), 0.2, 0.45, 0.25)); g.rotation.x = -0.2; return g; },
  watch: () => { const g = new THREE.Group(); const gm = gold(); g.add(L.at(L.cyl(0.55, 0.55, 0.16, gm, 36), 0, 0, 0, Math.PI / 2)); g.add(L.at(L.cyl(0.46, 0.46, 0.02, C.creamL, {}, 36), 0, 0, 0.09, Math.PI / 2)); g.add(L.at(L.box(0.04, 0.32, 0.02, C.ink), 0, 0.14, 0.11)); g.add(L.at(L.box(0.22, 0.05, 0.02, C.ink), 0.09, -0.03, 0.11, 0, 0, -0.5)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.add(L.at(L.box(0.03, 0.07, 0.02, C.ink), Math.sin(a) * 0.38, Math.cos(a) * 0.38, 0.1, 0, 0, -a)); } g.add(L.at(L.cyl(0.08, 0.08, 0.15, gm), 0, 0.62, 0)); g.add(L.at(L.tor(0.1, 0.03, gm), 0, 0.78, 0)); g.position.y = 0.6; g.rotation.set(-0.1, 0.45, 0.1); return g; },
  capsule: () => { const g = new THREE.Group(); g.add(L.mesh(new THREE.CapsuleGeometry(0.32, 0.9, 8, 24), L.M('#A79C88', { m: 0.7, r: 0.35 }))); g.add(L.at(L.cyl(0.335, 0.335, 0.12, C.teal, { m: 0.4 }), 0, 0.2, 0)); g.add(L.at(L.cyl(0.335, 0.335, 0.05, '#6B675E', { m: 0.6 }), 0, -0.25, 0)); for (let i = 0; i < 6; i++) g.add(L.at(L.sph(0.03, '#6B675E', { m: 0.6 }), Math.sin(i) * 0.33, -0.25, Math.cos(i) * 0.33)); g.rotation.set(0, 0, 1.1); g.position.y = 0.4; return g; },
  fossil: () => { const g = new THREE.Group(); g.add(L.at(L.rock(0.7, '#ABA698', {}, 1, 0.18), 0, 0.35, 0, 0, 0, 0, [1, 0.55, 0.9])); const sp = new THREE.Group(); for (let i = 0; i < 4; i++) sp.add(L.at(L.tor(0.38 - i * 0.09, 0.045, '#D9C597', {}, Math.PI * 1.6), 0.02 * i, 0, 0, 0, 0, i * 0.8)); L.at(sp, 0, 0.72, 0.2, -1.1, 0, 0); g.add(sp); return g; },
  gem: () => { const g = new THREE.Group(); const gem = L.mesh(new THREE.OctahedronGeometry(0.55, 0), L.M(C.teal, { r: 0.05, m: 0.2, flat: true, e: '#1A6B65', ei: 0.25 })); gem.scale.set(1, 1.35, 1); gem.position.y = 0.75; gem.rotation.y = 0.5; g.add(gem); const s2 = L.mesh(new THREE.OctahedronGeometry(0.2), L.M(C.green, { e: C.green, ei: 0.8, flat: true })); s2.position.set(0.55, 0.25, 0.2); g.add(s2); g.add(L.at(L.rock(0.3, '#8C877C'), -0.45, 0.15, 0.1)); return g; },
  safe: () => { const g = new THREE.Group(); g.add(L.at(L.rbox(1.0, 1.05, 0.9, 0.08, '#4B4A55', { m: 0.6, r: 0.4 }), 0, 0.55, 0)); g.add(L.at(L.rbox(0.8, 0.85, 0.05, 0.05, '#64636F', { m: 0.6, r: 0.4 }), 0, 0.55, 0.45)); g.add(L.at(L.cyl(0.18, 0.18, 0.08, '#A79C88', { m: 0.7, r: 0.3 }), -0.1, 0.6, 0.5, Math.PI / 2)); g.add(L.at(L.box(0.06, 0.3, 0.06, C.gold, { m: 0.8, r: 0.3 }), 0.28, 0.6, 0.5)); [[-0.4, -0.35], [0.4, -0.35], [-0.4, 0.35], [0.4, 0.35]].forEach(([x, z]) => g.add(L.at(L.cyl(0.05, 0.05, 0.08, C.ink), x, 0.02, z))); g.rotation.y = -0.35; return g; },
  chest: () => { const g = new THREE.Group(); const wood = L.M(C.wood, { r: 0.8 }), iron = L.M('#6B675E', { m: 0.7, r: 0.4 }); g.add(L.at(L.rbox(1.3, 0.7, 0.8, 0.05, wood), 0, 0.35, 0)); const lid = new THREE.Group(); lid.add(L.at(L.mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.3, 24, 1, false, 0, Math.PI), wood), 0, 0, 0, 0, 0, Math.PI / 2)); [-0.4, 0.4].forEach((x) => lid.add(L.at(L.mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 24, 1, false, 0, Math.PI), iron), x, 0, 0, 0, 0, Math.PI / 2))); L.at(lid, 0, 0.72, -0.4, -1.1); lid.children.forEach(c => c.position.z += 0); g.add(lid); [-0.4, 0.4].forEach((x) => g.add(L.at(L.box(0.12, 0.72, 0.84, iron), x, 0.36, 0))); g.add(L.at(L.rbox(0.22, 0.26, 0.06, 0.03, C.gold, { m: 0.8, r: 0.3 }), 0, 0.45, 0.42)); for (let i = 0; i < 18; i++) g.add(L.at(L.cyl(0.1, 0.1, 0.03, gold(), 16), L.rr(-0.55, 0.55), 0.72 + L.rr(0, 0.12), L.rr(-0.3, 0.3), L.rr(-0.6, 0.6), 0, L.rr(-0.6, 0.6))); const gm = L.mesh(new THREE.OctahedronGeometry(0.12), L.M(C.green, { e: C.green, ei: 1.2 })); gm.position.set(0.1, 0.95, 0); g.add(gm); g.rotation.y = -0.3; return g; },
  nugget: () => { const g = new THREE.Group(); g.add(L.at(L.rock(0.5, '#F2C14A', { m: 0.75, r: 0.3 }, 1, 0.3), 0, 0.4, 0, 0, 0, 0, [1.2, 0.8, 1])); g.add(L.at(L.rock(0.25, '#F2C14A', { m: 0.75, r: 0.3 }, 0, 0.3), 0.6, 0.18, 0.2)); return g; },
  vein: () => { const g = new THREE.Group(); g.add(L.at(L.rock(0.7, '#4B4A55', {}, 1, 0.2), 0, 0.45, 0, 0, 0, 0, [1.1, 0.75, 0.9])); for (let i = 0; i < 6; i++) g.add(L.at(L.rock(L.rr(0.08, 0.16), '#F2C14A', { m: 0.75, r: 0.3 }, 0, 0.3), -0.45 + i * 0.18, 0.55 + Math.sin(i) * 0.15, 0.55)); return g; },
  oil: () => { const g = new THREE.Group(); g.add(L.at(L.rock(0.7, '#2A2630', {}, 1, 0.2), 0, 0.42, -0.1, 0, 0, 0, [1.1, 0.7, 0.9])); const b = L.sph(0.38, L.M('#121012', { r: 0.05, m: 0.4 })); b.position.set(0, 0.5, 0.35); b.scale.set(1, 0.85, 0.6); g.add(b); const s = L.sph(0.1, L.M(C.turq, { e: C.teal, ei: 0.6, r: 0.1 })); s.position.set(-0.12, 0.62, 0.55); s.scale.set(1, 0.5, 0.3); g.add(s); const d = L.sph(0.07, L.M(C.green, { e: C.green, ei: 1.4 })); d.position.set(0.22, 0.7, 0.52); g.add(d); return g; },
  cash: () => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) g.add(L.at(L.rbox(1.1, 0.12, 0.6, 0.03, '#7FB069'), L.rr(-0.06, 0.06), 0.06 + i * 0.13, 0, 0, L.rr(-0.15, 0.15))); g.add(L.at(L.rbox(0.25, 0.42, 0.64, 0.02, C.mustard), 0, 0.2, 0)); g.add(L.at(L.cyl(0.14, 0.14, 0.01, C.cream, {}, 20), 0.3, 0.33, 0)); return g; },
  ingot: () => { const g = new THREE.Group(); const geo = new THREE.CylinderGeometry(0.55, 0.78, 0.4, 4, 1); geo.rotateY(Math.PI / 4); geo.scale(1.5, 1, 0.7); geo.computeVertexNormals(); const m = L.mesh(geo, L.M('#F2C14A', { m: 0.75, r: 0.28, flat: true })); m.position.y = 0.2; g.add(m); const m2 = L.mesh(geo.clone(), L.M('#F2C14A', { m: 0.75, r: 0.28, flat: true })); m2.position.set(0.25, 0.6, -0.1); m2.rotation.y = 0.3; g.add(m2); return g; },
  barrel: () => { const g = new THREE.Group(); g.add(L.at(L.cyl(0.45, 0.45, 1.2, '#2B2420', { r: 0.5, m: 0.2 }, 32), 0, 0.6, 0)); [0.3, 0.9].forEach((y) => g.add(L.at(L.tor(0.455, 0.04, C.teal, { m: 0.3 }), 0, y, 0, Math.PI / 2))); g.add(L.at(L.cyl(0.08, 0.08, 0.05, C.steel, { m: 0.6 }), 0.2, 1.22, 0.1)); const d = L.sph(0.12, L.M(C.green, { e: C.green, ei: 1 })); d.position.set(0, 0.6, 0.45); d.scale.set(1, 1.3, 0.3); g.add(d); return g; },
  shovel: () => { const g = new THREE.Group(); g.add(L.at(L.cyl(0.05, 0.05, 1.4, C.wood), 0, 0.9, 0)); g.add(L.at(L.rbox(0.36, 0.08, 0.08, 0.03, C.ink), 0, 1.62, 0)); g.add(L.at(L.rbox(0.48, 0.55, 0.05, 0.08, C.steel, { m: 0.7, r: 0.3 }), 0, 0.0, 0.02)); g.rotation.set(0.1, 0.4, -0.6); g.position.y = 0.4; return g; },
  pickaxe: () => { const g = new THREE.Group(); g.add(L.at(L.cyl(0.05, 0.05, 1.5, C.wood), 0, 0.75, 0)); const h = L.mesh(new THREE.TorusGeometry(0.75, 0.07, 10, 24, Math.PI * 0.75), L.M(C.steel, { m: 0.7, r: 0.3 })); h.rotation.z = Math.PI * 0.125; h.position.set(0, 0.85, 0); g.add(h); g.add(L.at(L.rbox(0.18, 0.18, 0.18, 0.04, '#6B675E', { m: 0.6 }), 0, 1.58, 0)); g.rotation.set(0.1, 0.4, -0.5); g.position.y = 0.2; return g; },
  jackhammer: () => { const g = new THREE.Group(); g.add(L.at(L.rbox(1.0, 0.12, 0.12, 0.05, C.ink), 0, 1.6, 0)); g.add(L.at(L.rbox(0.5, 0.9, 0.45, 0.1, C.mustard, { m: 0.3, r: 0.4 }), 0, 1.05, 0)); for (let i = 0; i < 3; i++) g.add(L.at(L.box(0.3, 0.04, 0.02, C.ink), 0, 0.9 + i * 0.12, 0.23)); g.add(L.at(L.cyl(0.12, 0.12, 0.2, '#6B675E', { m: 0.6 }), 0, 0.5, 0)); g.add(L.at(L.cyl(0.04, 0.01, 0.6, C.steel, { m: 0.7 }), 0, 0.1, 0)); g.rotation.set(0, 0.5, -0.15); return g; },
  excavator: () => { const g = new THREE.Group(); g.add(L.at(L.rbox(1.3, 0.3, 0.7, 0.14, C.ink), 0, 0.15, 0)); for (let i = 0; i < 4; i++) g.add(L.at(L.cyl(0.1, 0.1, 0.72, '#6B675E', {}, 16), -0.45 + i * 0.3, 0.15, 0, Math.PI / 2)); g.add(L.at(L.rbox(0.9, 0.5, 0.65, 0.08, C.mustard, { m: 0.3, r: 0.4 }), -0.1, 0.55, 0)); g.add(L.at(L.rbox(0.45, 0.4, 0.5, 0.06, C.mustard), -0.25, 0.98, 0)); g.add(L.at(L.box(0.3, 0.25, 0.02, L.M(C.turq, { r: 0.1 })), -0.2, 0.98, 0.26)); g.add(L.at(L.rbox(0.9, 0.12, 0.12, 0.05, C.mustardD), 0.65, 1.05, 0, 0, 0, 0.6)); g.add(L.at(L.rbox(0.7, 0.1, 0.1, 0.04, C.mustardD), 1.15, 0.85, 0, 0, 0, -0.9)); g.add(L.at(L.rbox(0.35, 0.3, 0.4, 0.05, C.steel, { m: 0.6 }), 1.35, 0.45, 0, 0, 0, 0.3)); g.rotation.y = -0.4; return g; },
  rig: () => { const g = new THREE.Group(); const t = L.M('#B4432F', { m: 0.3, r: 0.5 }); [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].forEach(([x, z]) => { const leg = L.box(0.06, 2.0, 0.06, t); leg.position.set(x * 0.6, 1.0, z * 0.6); leg.rotation.set(-z * 0.32, 0, x * 0.32); g.add(leg); }); for (let i = 0; i < 4; i++) { const w = 0.62 - i * 0.12; g.add(L.at(L.box(w, 0.05, 0.05, t), 0, 0.3 + i * 0.45, w / 2)); g.add(L.at(L.box(0.05, 0.05, w, t), w / 2, 0.3 + i * 0.45, 0)); } g.add(L.at(L.rbox(1.0, 0.15, 1.0, 0.04, '#6B675E', { m: 0.5 }), 0, 0.07, 0)); g.add(L.at(L.cyl(0.04, 0.04, 1.8, C.teal, { m: 0.5 }), 0, 0.9, 0)); g.add(L.at(L.sph(0.08, L.M(C.green, { e: C.green, ei: 1.5 })), 0, 2.05, 0)); g.rotation.y = 0.5; return g; }
};
function iconScene(s, key, w, h, o = {}) {
  L.dayLights(s, { shadowSize: 3, keyPos: [-3, 7, 5], key: 2.2, hemi: 1.4 });
  L.shadowCatcher(s, 8, 0, 0.3);
  const obj = ITEMS[key](); s.add(obj);
  return L.persFit(obj, o.yaw ?? 25, o.pitch ?? 28, w, h, 28, o.pad ?? 1.05);
}
Object.keys(ITEMS).forEach((k) => job(`icon_${k}`, 192, 192, (s, w, h) => iconScene(s, k, w, h)));
job('hero_chest', 720, 528, (s, w, h) => { const c = iconScene(s, 'chest', w, h, { pad: 1.0, yaw: 20, pitch: 22 }); const gl = new THREE.PointLight('#B8FF7A', 6, 4); gl.position.set(0, 1.4, 0.6); s.add(gl); return c; });
job('mo', 480, 368, (s, w, h) => { L.dayLights(s, { shadowSize: 3, keyPos: [-3, 6, 6], hemi: 1.3 }); const m = L.mo(); s.add(m); const cam = new THREE.PerspectiveCamera(26, w / h, 0.1, 100); cam.position.set(0.4, 1.3, 5.0); cam.lookAt(0, 0.65, 0); return cam; });
job('radio', 1240, 464, (s, w, h) => {
  L.dayLights(s, { shadowSize: 4, keyPos: [-3, 6, 6], hemi: 1.0, key: 1.8, sky: '#BFE7E0' });
  const g = new THREE.Group(); const wood = L.M(C.wood, { r: 0.55 });
  g.add(L.at(L.rbox(3.0, 1.5, 1.0, 0.25, wood), 0, 0.85, 0));
  g.add(L.at(L.rbox(1.4, 1.0, 0.1, 0.12, C.cream), -0.62, 0.85, 0.48));
  for (let i = 0; i < 6; i++) g.add(L.at(L.box(1.2, 0.04, 0.03, '#C9A26B'), -0.62, 0.5 + i * 0.14, 0.54));
  g.add(L.at(L.rbox(1.0, 0.42, 0.08, 0.06, '#121012'), 0.78, 1.15, 0.5));
  const dial = L.box(0.88, 0.3, 0.03, L.M(C.green, { e: C.green, ei: 1.3 })); dial.position.set(0.78, 1.15, 0.55); g.add(dial);
  g.add(L.at(L.box(0.02, 0.3, 0.02, C.red), 0.9, 1.15, 0.58));
  [0.45, 1.1].forEach((x) => { g.add(L.at(L.cyl(0.15, 0.15, 0.12, C.gold, { m: 0.8, r: 0.3 }), x, 0.6, 0.52, Math.PI / 2)); });
  [[-1.3, 0.3], [1.3, 0.3]].forEach(([x]) => g.add(L.at(L.rbox(0.25, 0.12, 0.25, 0.04, '#5C3D26'), x, 0.06, 0.25)));
  g.add(L.at(L.cyl(0.02, 0.02, 1.0, C.steel, { m: 0.7 }), 1.2, 2.0, -0.2, 0, 0, -0.4));
  const gl = new THREE.PointLight('#8CFF3F', 3, 3); gl.position.set(0.78, 1.15, 1.2); s.add(gl);
  s.add(g); L.shadowCatcher(s, 10, 0, 0.35);
  const cam = new THREE.PerspectiveCamera(22, w / h, 0.1, 100); cam.position.set(1.0, 1.9, 8.2); cam.lookAt(0, 0.95, 0); return cam;
});
job('clock_3', 256, 256, (s, w, h) => { L.dayLights(s, { shadowSize: 2, keyPos: [-3, 5, 7], hemi: 1.4 }); const c = L.clock3d(3); c.rotation.y = 0.35; s.add(c); return L.persFit(c, 0, 4, w, h, 24, 1.0); });
job('clock_0', 256, 256, (s, w, h) => { L.dayLights(s, { shadowSize: 2, keyPos: [-3, 5, 7], hemi: 1.4 }); const c = L.clock3d(0, true); c.rotation.y = 0.35; s.add(c); return L.persFit(c, 0, 4, w, h, 24, 1.0); });
job('clock_10', 256, 256, (s, w, h) => { L.dayLights(s, { shadowSize: 2, keyPos: [-3, 5, 7], hemi: 1.4 }); const c = L.clock3d(10); c.rotation.y = 0.35; s.add(c); return L.persFit(c, 0, 4, w, h, 24, 1.0); });
job('owner', 256, 256, (s, w, h) => { L.dayLights(s, { shadowSize: 2, keyPos: [-3, 6, 6], hemi: 1.4 }); L.shadowCatcher(s, 6, 0, 0.3); const o = L.homeowner(); o.rotation.y = 0.35; s.add(o); return L.persFit(o, 15, 12, w, h, 26, 0.95); });
