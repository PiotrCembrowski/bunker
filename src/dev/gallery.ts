/**
 * Dev test scene: every ported model, the render settings, the lighting
 * presets and selective bloom. Open with `?gallery` (optionally
 * `?gallery=rooms&tier=2`). Views mirror the jobs in
 * reference/three/lastshelter-scenes.js so renders can be compared with design/v2.
 */
import * as THREE from 'three';
import GUI from 'lil-gui';
import { Engine, renderViewports, type Viewport } from '../engine/Engine';
import { createScene } from '../engine/render';
import { LightRig, dayLights, shadowCatcher } from '../engine/lighting';
import { orthoFit, persFit, roomCamera } from '../engine/cameras';
import { PostFX, BLOOM } from '../engine/post';
import { disposeObject } from '../engine/dispose';
import { createDebug } from '../engine/debug';
import {
  ClockProp,
  DESKTOP_YARD,
  ITEM_MODELS,
  LAYERS,
  ROOM_KINDS,
  at,
  brokenBlock,
  cat,
  cavity,
  diorama,
  goldToilet,
  homeowner,
  item,
  mo,
  radio,
  room,
  soilBlock,
  yardLayout,
  geometryCacheSize,
  materialCacheSize,
  type DioramaHandles,
  type HomeownerParts,
  type RoomKind,
  type Tier,
} from '../world/kit';

const VIEWS = ['yard', 'tiles', 'rooms', 'room', 'items', 'characters', 'hero', 'sirens'] as const;
type ViewId = (typeof VIEWS)[number];

interface Slot {
  scene: THREE.Scene;
  camera: THREE.Camera;
  /** width / height */
  aspect: number;
  label: string;
  spin?: THREE.Object3D;
}

interface BuiltView {
  background: string;
  /** Label colour; defaults to ink. */
  ink?: string;
  cols?: number;
  slots?: Slot[];
  full?: { scene: THREE.Scene; root: THREE.Object3D; fit: (w: number, h: number) => THREE.Camera };
  update?: (t: number, dt: number) => void;
}

const params = new URLSearchParams(location.search);
const state = {
  view: (VIEWS as readonly string[]).includes(params.get('gallery') ?? '') ? (params.get('gallery') as ViewId) : 'items',
  tier: (Number(params.get('tier') ?? 1) as Tier) ?? 1,
  kind: (params.get('room') ?? 'bunks') as RoomKind,
  minutes: 3,
  blend: 0,
  spin: true,
  turntable: true,
};

const CREAM = 'linear-gradient(180deg,#FFF8E6,#F2E3C0)';

function lit(o: Parameters<typeof dayLights>[1]) {
  const s = createScene(engine.renderer);
  dayLights(s, { shadowMapSize: 1024, ...o });
  return s;
}

function buildView(id: ViewId): BuiltView {
  const r = engine.renderer;
  switch (id) {
    case 'yard': {
      const W = 694 / 52;
      const scene = lit({ shadowSize: 12, keyPos: [-5, 10, 7], shadowMapSize: 2048 });
      const yard = yardLayout(W, 350 / 52 - W / 2, DESKTOP_YARD);
      scene.add(yard);
      const w = 1388;
      const h = 380;
      const p = THREE.MathUtils.degToRad(24);
      const cam = new THREE.OrthographicCamera(-W / 2, W / 2, (W * h) / w, 0, 0.1, 400);
      cam.position.set(0, Math.sin(p) * 100, Math.cos(p) * 100);
      cam.lookAt(0, 0, 0);
      cam.bottom = -0.01;
      cam.top = (W * h) / w - 0.01;
      cam.updateProjectionMatrix();
      const parts = yard.userData.handles.homeowner.userData.parts as HomeownerParts;
      return {
        background: 'linear-gradient(180deg,#FFF1C9,#F7DC8E)',
        cols: 1,
        slots: [{ scene, camera: cam, aspect: w / h, label: 'yard_d · ortho yaw 0° pitch 24°' }],
        update: (t) => {
          // Idle bob + a dig swing every 2 s, as the dig site will do.
          parts.upper.position.y = Math.sin(t * 2.4) * 0.012;
          if (parts.shovel) parts.shovel.rotation.x = -(Math.max(0, Math.sin(t * Math.PI)) ** 8) * 0.9;
        },
      };
    }
    case 'tiles': {
      const cells: [string, () => THREE.Object3D][] = [];
      for (const L of LAYERS) {
        cells.push([`${L.id} · a`, () => soilBlock(L, 0)]);
        cells.push([`${L.id} · b`, () => soilBlock(L, 1)]);
        cells.push([`${L.id} · breaking`, () => brokenBlock(L)]);
      }
      cells.push(['dug', () => cavity('dug')], ['flooded', () => cavity('water')], ['oil pocket', () => cavity('oil')]);
      return {
        background: CREAM,
        cols: 6,
        slots: cells.map(([label, make]) => {
          const scene = lit({ keyPos: [-4, 6, 8], key: 2.3, hemi: 1.15, shadowSize: 2, rim: 0.4, shadowMapSize: 512 });
          scene.add(make());
          const cam = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 50);
          cam.position.set(0, 0, 10);
          cam.lookAt(0, 0, 0);
          return { scene, camera: cam, aspect: 1, label };
        }),
      };
    }
    case 'rooms':
    case 'room': {
      const kinds = id === 'room' ? [state.kind] : ROOM_KINDS;
      const aspect = id === 'room' ? 1044 / 492 : 440 / 264;
      return {
        background: 'linear-gradient(180deg,#5C3D26,#3A281C)',
        ink: '#FFF3D6',
        cols: id === 'room' ? 1 : 3,
        slots: kinds.map((k) => {
          const scene = createScene(r);
          scene.add(new THREE.HemisphereLight('#FFF3D6', '#7A5A40', 1.0));
          const key = new THREE.DirectionalLight('#FFF0D2', 1.4);
          key.position.set(-2, 4, 6);
          key.castShadow = true;
          key.shadow.mapSize.set(1024, 1024);
          Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 });
          scene.add(key);
          scene.add(room(k, state.tier));
          return { scene, camera: roomCamera(aspect), aspect, label: `${k} · tier ${state.tier + 1}` };
        }),
      };
    }
    case 'items':
      return {
        background: CREAM,
        cols: 8,
        slots: ITEM_MODELS.map((m) => {
          const scene = lit({ shadowSize: 3, keyPos: [-3, 7, 5], key: 2.2, hemi: 1.4, shadowMapSize: 512 });
          shadowCatcher(scene, 8, 0, 0.3);
          const obj = item(m);
          scene.add(obj);
          return { scene, camera: persFit(obj, 25, 28, 192, 192, 28, 1.05), aspect: 1, label: m, spin: obj };
        }),
      };
    case 'characters': {
      const owner = (() => {
        const scene = lit({ shadowSize: 2, keyPos: [-3, 6, 6], hemi: 1.4 });
        shadowCatcher(scene, 6, 0, 0.3);
        const o = homeowner();
        o.rotation.y = 0.35;
        scene.add(o);
        return { scene, camera: persFit(o, 15, 12, 256, 256, 26, 0.95), aspect: 1, label: 'homeowner' } as Slot;
      })();
      const moSlot = (() => {
        const scene = lit({ shadowSize: 3, keyPos: [-3, 6, 6], hemi: 1.3 });
        scene.add(mo());
        const cam = new THREE.PerspectiveCamera(26, 480 / 368, 0.1, 100);
        cam.position.set(0.4, 1.3, 5.0);
        cam.lookAt(0, 0.65, 0);
        return { scene, camera: cam, aspect: 480 / 368, label: 'Mo' } as Slot;
      })();
      const clock = new ClockProp(state.minutes);
      const clockSlot = (() => {
        const scene = lit({ shadowSize: 2, keyPos: [-3, 5, 7], hemi: 1.4 });
        clock.group.rotation.y = 0.35;
        scene.add(clock.group);
        return { scene, camera: persFit(clock.group, 0, 4, 256, 256, 24, 1.0), aspect: 1, label: 'Doomsday Clock' } as Slot;
      })();
      const catSlot = (() => {
        const scene = lit({ shadowSize: 2, keyPos: [-3, 6, 6], hemi: 1.4 });
        shadowCatcher(scene, 6, 0, 0.3);
        const c = cat();
        c.rotation.y = -0.4;
        scene.add(c);
        return { scene, camera: persFit(c, 15, 18, 256, 256, 26, 1.25), aspect: 1, label: 'cat' } as Slot;
      })();
      const radioSlot = (() => {
        const scene = lit({ shadowSize: 4, keyPos: [-3, 6, 6], hemi: 1.0, key: 1.8, sky: '#BFE7E0' });
        scene.add(radio());
        shadowCatcher(scene, 10, 0, 0.35);
        const cam = new THREE.PerspectiveCamera(22, 1240 / 464, 0.1, 100);
        cam.position.set(1.0, 1.9, 8.2);
        cam.lookAt(0, 0.95, 0);
        return { scene, camera: cam, aspect: 1240 / 464, label: 'valve radio' } as Slot;
      })();
      return {
        background: CREAM,
        cols: 3,
        slots: [owner, moSlot, clockSlot, catSlot, radioSlot],
        update: () => clock.set(state.minutes),
      };
    }
    case 'hero':
    case 'sirens': {
      const night = id === 'sirens';
      const scene = createScene(r);
      const rig = new LightRig({ shadowSize: 6, sirenPos: [-1.6, 1.6, -1.2] });
      scene.add(rig.group);
      const root = new THREE.Group();
      const d = diorama(
        night
          ? {
              night: true,
              noOwner: true,
              inside: (rm, b) => {
                rm.add(at(homeowner({ shovel: false }), b.rx0 + 1.25, b.ry0 + 0.06, b.rz / 2 + 0.1, 0, 0.6, 0, 0.42));
                rm.add(at(cat(), b.rx0 + 2.05, b.ry0 + 0.06, b.rz / 2 + 0.15, 0, -0.5, 0, 0.55));
                rm.add(at(goldToilet(), b.rx1 - 0.35, b.ry0 + 0.06, b.rz / 2 - 0.2, 0, -0.4));
              },
            }
          : {},
      );
      root.add(d);
      const clock = new ClockProp(night ? 0 : state.minutes);
      at(clock.group, 2.2, 1.9, -0.9, 0, 0.66, 0, 0.6);
      root.add(clock.group);
      if (night) {
        const cl = new THREE.PointLight('#FF6040', 4, 3);
        cl.position.set(2.2, 1.9, -0.3);
        root.add(cl);
      }
      scene.add(root);
      if (night) state.blend = 1;
      const handles = d.userData.handles as DioramaHandles;
      const turn = new THREE.Group();
      scene.add(turn);
      return {
        background: night
          ? 'radial-gradient(circle at 50% 30%,#2A3734,#0E1413 75%)'
          : 'repeating-conic-gradient(from 0deg at 50% 45%,#F3D27A 0deg 9deg,#E8B530 9deg 18deg)',
        full: { scene, root, fit: (w, h) => orthoFit(root, 38, night ? 24 : 26, w, h, 0.06) },
        update: (t) => {
          rig.blend(state.blend);
          rig.update(t, reducedMotion);
          handles.bunkerLight.intensity = 3 * rig.bulbs;
          if (!night) clock.set(state.minutes);
          root.rotation.y = state.turntable && !reducedMotion ? Math.sin(t * 0.25) * 0.18 : 0;
        },
      };
    }
  }
}

// ---------------------------------------------------------------------------

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.style.margin = '0';
const host = document.createElement('div');
host.style.cssText = 'position:fixed;inset:0;overflow:hidden;font:600 12px/1.2 Rubik,system-ui,sans-serif;color:#2B2420;';
document.body.appendChild(host);
const canvas = document.createElement('canvas');
canvas.style.cssText = 'position:absolute;inset:0;display:block;';
host.appendChild(canvas);
const labels = document.createElement('div');
labels.style.cssText = 'position:absolute;inset:0;pointer-events:none;';
host.appendChild(labels);

const engine = new Engine({ canvas, sizeTarget: host });
const post = new PostFX(engine.renderer, new THREE.Scene(), new THREE.PerspectiveCamera());

let current: BuiltView | null = null;
let fullCamera: THREE.Camera | null = null;
let viewports: (Viewport & { spin?: THREE.Object3D })[] = [];

function layout(width: number, height: number) {
  labels.replaceChildren();
  viewports = [];
  if (!current) return;
  if (current.full) {
    fullCamera = current.full.fit(width, height);
    post.setScene(current.full.scene, fullCamera);
    post.selectGlow(current.full.scene);
    return;
  }
  const slots = current.slots ?? [];
  const cols = Math.max(1, Math.min(current.cols ?? 4, slots.length));
  const pad = 16;
  const labelH = 20;
  const cellW = Math.floor((width - pad * (cols + 1)) / cols);
  const rows = Math.ceil(slots.length / cols);
  // Shrink to fit the window height if needed.
  const maxH = (height - pad * (rows + 1)) / rows - labelH;
  slots.forEach((s, i) => {
    let w = cellW;
    let h = Math.floor(w / s.aspect);
    if (h > maxH) {
      h = Math.floor(maxH);
      w = Math.floor(h * s.aspect);
    }
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * (cellW + pad) + Math.floor((cellW - w) / 2);
    const y = pad + row * (Math.max(h, maxH) + labelH + pad);
    viewports.push({ x, y, width: w, height: h, scene: s.scene, camera: s.camera, spin: s.spin });
    const lab = document.createElement('div');
    lab.textContent = s.label;
    lab.style.cssText = `position:absolute;left:${x}px;top:${y + h + 3}px;width:${w}px;text-align:center;opacity:.8`;
    labels.appendChild(lab);
  });
}

function disposeView(v: BuiltView | null) {
  if (!v) return;
  for (const s of v.slots ?? []) disposeScene(s.scene);
  if (v.full) disposeScene(v.full.scene);
}

function disposeScene(scene: THREE.Scene) {
  for (const child of [...scene.children]) disposeObject(child);
}

function show(id: ViewId) {
  disposeView(current);
  state.view = id;
  current = buildView(id);
  host.style.background = current.background;
  host.style.color = current.ink ?? '#2B2420';
  const url = new URL(location.href);
  url.searchParams.set('gallery', id);
  history.replaceState(null, '', url);
  layout(engine.size.width, engine.size.height);
  info.geometries = geometryCacheSize();
  info.materials = materialCacheSize();
}

const info = { geometries: 0, materials: 0 };

engine.onResize((w, h) => {
  post.setSize(w, h);
  layout(w, h);
});

const debug = await createDebug(engine);
const gui = debug?.gui ?? new GUI({ title: 'Last Shelter · gallery' });
const g = gui.addFolder('Gallery');
g.add(state, 'view', VIEWS as unknown as string[]).onChange((v: ViewId) => show(v));
g.add(state, 'tier', { Makeshift: 0, Solid: 1, 'High-tech': 2 }).onChange(() => ['rooms', 'room'].includes(state.view) && show(state.view));
g.add(state, 'kind', ROOM_KINDS as unknown as string[]).name('room kind').onChange(() => state.view === 'room' && show('room'));
g.add(state, 'minutes', 0, 15, 0.1).name('minutes to midnight');
g.add(state, 'blend', 0, 1, 0.01).name('day → night').listen();
g.add(state, 'spin').name('spin items');
g.add(state, 'turntable').name('turn diorama');
g.add(post.bloom, 'intensity', 0, 4, 0.01).name('bloom').setValue(BLOOM.intensity);
g.add(post, 'enabled').name('post FX');
g.add(info, 'geometries').name('cached geometries').listen().disable();
g.add(info, 'materials').name('cached materials').listen().disable();

engine.onFrame(({ dt, time, height }) => {
  if (!current) return;
  current.update?.(time, dt);
  if (current.full && fullCamera) {
    post.render(dt);
  } else {
    if (state.spin && !reducedMotion) for (const v of viewports) if (v.spin) v.spin.rotation.y += dt * 0.6;
    engine.renderer.clear();
    renderViewports(engine.renderer, height, viewports);
  }
  debug?.update();
});

show(state.view);
engine.start();
(window as unknown as { __gallery: unknown }).__gallery = { engine, show, state };
