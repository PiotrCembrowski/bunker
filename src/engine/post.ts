import * as THREE from 'three';
import {
  EffectComposer,
  EffectPass,
  RenderPass,
  SelectiveBloomEffect,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';

export const BLOOM = {
  intensity: 1.6,
  luminanceThreshold: 0.0,
  luminanceSmoothing: 0.2,
  radius: 0.6,
} as const;

/**
 * Post-processing for the world: render → selective bloom (radioactive green
 * emissives only) → Neutral tone mapping. Composer buffers are render targets,
 * so the renderer's own tone mapping is skipped here and only applies to
 * direct-to-screen slot renders.
 */
export class PostFX {
  readonly composer: EffectComposer;
  readonly bloom: SelectiveBloomEffect;
  private readonly renderPass: RenderPass;
  private readonly effectPass: EffectPass;
  enabled = true;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) {
    this.composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
    this.renderPass = new RenderPass(scene, camera);
    this.bloom = new SelectiveBloomEffect(scene, camera, {
      mipmapBlur: true,
      intensity: BLOOM.intensity,
      luminanceThreshold: BLOOM.luminanceThreshold,
      luminanceSmoothing: BLOOM.luminanceSmoothing,
      radius: BLOOM.radius,
    });
    this.bloom.ignoreBackground = true;
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    this.effectPass = new EffectPass(camera, this.bloom, tone);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.effectPass);
  }

  setScene(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderPass.mainScene = scene;
    this.renderPass.mainCamera = camera;
    this.effectPass.mainCamera = camera;
    this.bloom.mainScene = scene;
    this.bloom.mainCamera = camera;
    this.bloom.selection.clear();
  }

  setCamera(camera: THREE.Camera): void {
    this.renderPass.mainCamera = camera;
    this.effectPass.mainCamera = camera;
    this.bloom.mainCamera = camera;
  }

  /** Add every mesh under `root` tagged `userData.bloom` to the bloom selection. */
  selectGlow(root: THREE.Object3D): void {
    root.traverse((o) => {
      if (o.userData.bloom) this.bloom.selection.add(o);
    });
  }

  unselect(root: THREE.Object3D): void {
    root.traverse((o) => {
      if (o.userData.bloom) this.bloom.selection.delete(o);
    });
  }

  setSize(w: number, h: number): void {
    this.composer.setSize(w, h, false);
  }

  render(dt: number): void {
    if (this.enabled) this.composer.render(dt);
    else this.renderer.render(this.renderPass.mainScene, this.renderPass.mainCamera);
  }

  dispose(): void {
    this.composer.dispose();
  }
}
