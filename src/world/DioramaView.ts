import * as THREE from 'three';
import { Engine } from '../engine/Engine';
import { createScene } from '../engine/render';
import { LightRig } from '../engine/lighting';
import { orthoFit } from '../engine/cameras';
import { disposeObject } from '../engine/dispose';
import { mergeStatic } from '../engine/mergeStatic';
import { ClockProp, at, cat, diorama, goldToilet, homeowner, type DioramaHandles } from './kit';

export interface DioramaViewOpts {
  /** 'title': sunny backyard over the sunburst. 'end': night, sirens, everyone inside. */
  mode: 'title' | 'end';
  /** Minutes to midnight on the clock (title only). */
  minutes?: number;
  reducedMotion?: boolean;
}

/**
 * The title and end screens' voxel diorama on its own transparent canvas, so
 * the CSS sunburst or night sky shows behind it. Turns slowly on the title.
 */
export class DioramaView {
  private readonly engine: Engine;
  private readonly scene: THREE.Scene;
  private readonly root = new THREE.Group();
  private readonly rig: LightRig;
  private readonly clock: ClockProp;
  private readonly handles: DioramaHandles;
  private camera: THREE.OrthographicCamera | null = null;
  private readonly offFrame: () => void;
  private readonly offResize: () => void;
  reducedMotion: boolean;

  constructor(canvas: HTMLCanvasElement, private readonly o: DioramaViewOpts) {
    this.reducedMotion = !!o.reducedMotion;
    this.engine = new Engine({ canvas });
    const r = this.engine.renderer;
    // The diorama turns slowly: shadows refresh a few times a second, not every frame.
    r.shadowMap.autoUpdate = false;
    this.scene = createScene(r);
    const night = o.mode === 'end';
    this.rig = new LightRig({ shadowSize: 6, sirenPos: [-1.6, 1.6, -1.2] });
    this.scene.add(this.rig.group);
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
    this.handles = d.userData.handles as DioramaHandles;
    // Nothing in the diorama moves on its own: one mesh per material.
    mergeStatic(d);
    this.root.add(d);
    this.clock = new ClockProp(night ? 0 : (o.minutes ?? 3));
    at(this.clock.group, 2.2, 1.9, -0.9, 0, 0.66, 0, 0.6);
    this.root.add(this.clock.group);
    if (night) {
      const cl = new THREE.PointLight('#FF6040', 4, 3);
      cl.position.set(2.2, 1.9, -0.3);
      this.root.add(cl);
    }
    this.rig.blend(night ? 1 : 0);
    // Night: the sky light mostly goes; the bunker bulb and the siren carry the scene.
    if (night) this.scene.environmentIntensity = 0.12;
    this.scene.add(this.root);

    this.offResize = this.engine.onResize((w, h) => {
      this.camera = orthoFit(this.root, 38, night ? 24 : 26, w, h, 0.05);
    });
    this.offFrame = this.engine.onFrame(({ time }) => this.frame(time));
    this.engine.start();
  }

  setMinutes(m: number): void {
    if (this.o.mode === 'title') this.clock.set(m);
  }

  private shadowAt = -1;

  private frame(time: number) {
    const reduced = this.reducedMotion;
    this.rig.update(time, reduced);
    this.handles.bunkerLight.intensity = (this.o.mode === 'end' ? 6 : 3) * this.rig.bulbs;
    this.root.rotation.y = reduced ? 0 : this.o.mode === 'title' ? Math.sin(time * 0.25) * 0.22 : Math.sin(time * 0.15) * 0.08;
    if (!this.camera) return;
    const r = this.engine.renderer;
    if (time - this.shadowAt >= 1 / 15 || this.shadowAt < 0) {
      r.shadowMap.needsUpdate = true;
      this.shadowAt = time;
    }
    r.render(this.scene, this.camera);
  }

  dispose(): void {
    this.offFrame();
    this.offResize();
    this.engine.dispose();
    for (const c of [...this.scene.children]) disposeObject(c);
  }
}
