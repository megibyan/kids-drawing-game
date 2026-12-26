// The finishing of a picture: glow and tone, made for phones. The same picture as three.js' UnrealBloomPass + OutputPass, but the glow is
// added in the last step. The stock pass blends it back into the multisampled picture, which a phone then has to load and resolve again.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { oneBlur } from './few-shaders.js';

export class Glow extends UnrealBloomPass {
  constructor(...a) {
    super(...a); this.needsSwap = false; oneBlur(this.separableBlurMaterials);
    for (const t of [this.renderTargetBright, ...this.renderTargetsHorizontal, ...this.renderTargetsVertical]) { t.depthBuffer = false; t.texture.type = THREE.UnsignedInt101111Type; t.texture.format = THREE.RGBFormat; }
  }
  get texture() { return this.renderTargetsHorizontal[0].texture; }
  render(renderer, writeBuffer, readBuffer) {
    const auto = renderer.autoClear, Q = this._fsQuad, draw = (m, to) => { Q.material = m; renderer.setRenderTarget(to); renderer.clear(true, false, false); Q.render(renderer); };
    renderer.getClearColor(this._oldClearColor); const alpha = renderer.getClearAlpha(); renderer.autoClear = false; renderer.setClearColor(this.clearColor, 0);
    this.highPassUniforms.tDiffuse.value = readBuffer.texture; this.highPassUniforms.luminosityThreshold.value = this.threshold; draw(this.materialHighPassFilter, this.renderTargetBright);
    let from = this.renderTargetBright;
    for (let i = 0; i < this.nMips; i++) {
      const m = this.separableBlurMaterials[i], u = m.uniforms, a = this.renderTargetsHorizontal[i], b = this.renderTargetsVertical[i];
      u.colorTexture.value = from.texture; u.direction.value = UnrealBloomPass.BlurDirectionX; draw(m, a);
      u.colorTexture.value = a.texture; u.direction.value = UnrealBloomPass.BlurDirectionY; draw(m, b); from = b;
    }
    const c = this.compositeMaterial.uniforms; c.bloomStrength.value = this.strength; c.bloomRadius.value = this.radius; c.bloomTintColors.value = this.bloomTintColors; draw(this.compositeMaterial, this.renderTargetsHorizontal[0]);
    renderer.setClearColor(this._oldClearColor, alpha); renderer.autoClear = auto;
  }
}

export class Finish extends OutputPass {
  constructor(glow) {
    super(); this.glow = glow; this.needsSwap = false; // it draws on the glass: a swap would put every second picture into the buffer without smooth edges
    this.uniforms.tGlow = this.material.uniforms.tGlow = { value: null };
    const a = 'gl_FragColor = texture2D( tDiffuse, vUv );', f = this.material.fragmentShader; if (!f.includes(a)) throw new Error('glow.js: OutputPass has changed');
    this.material.fragmentShader = f.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse, tGlow;').replace(a, 'gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb + texture2D(tGlow, vUv).rgb, 1.);');
  }
  render(...a) { this.uniforms.tGlow.value = this.glow.texture; super.render(...a); }
}
