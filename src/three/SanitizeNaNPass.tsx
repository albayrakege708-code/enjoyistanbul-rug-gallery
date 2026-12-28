import { forwardRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Pass } from 'postprocessing';

export class SanitizeNaNPassImpl extends Pass {
  private mat: THREE.ShaderMaterial;

  constructor() {
    super('SanitizeNaNPass');
    this.needsSwap = true;
    this.mat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        varying vec2 vUv;
        void main() {
          vec4 c = texture2D(tDiffuse, vUv);
          bool bad = any(isnan(c.rgb)) || any(isinf(c.rgb));
          gl_FragColor = bad
            ? vec4(0.0, 0.0, 0.0, 1.0)
            : vec4(clamp(c.rgb, 0.0, 64.0), c.a);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.fullscreenMaterial = this.mat;
  }

  override render(
    renderer: THREE.WebGLRenderer,
    inputBuffer: THREE.WebGLRenderTarget,
    outputBuffer: THREE.WebGLRenderTarget | null
  ) {
    this.mat.uniforms.tDiffuse.value = inputBuffer.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : outputBuffer);
    renderer.render(this.scene, this.camera);
  }

  override dispose() {
    super.dispose();
    this.mat.dispose();
  }
}

export const SanitizeNaN = forwardRef<SanitizeNaNPassImpl>((_, ref) => {
  const pass = useMemo(() => new SanitizeNaNPassImpl(), []);
  useEffect(() => () => pass.dispose(), [pass]);
  return <primitive ref={ref} object={pass} />;
});
