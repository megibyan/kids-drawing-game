// One way of drawing for everything that grows in the garden: grass, leaves, stems, petals, fruit. Growing, wind, season and the light that
// shines through a leaf are worked out in the shader, so a growing tree costs the phone no more than a standing one.
// Three modes, three programs: 'leaf' (instanced, no picture), 'solid' (one mesh, colours in its corners), 'thing' (instanced, child's picture).
import * as THREE from 'three';

const V4 = (...a) => new THREE.Vector4(...a);
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
export const seasonWeights = (i) => V4(+(i === 0), +(i === 1), +(i === 2), +(i === 3));
export const createShade = () => ({
  uTime: { value: 0 },
  uWind: { value: 1 },
  uW0: { value: seasonWeights(1) },
  uW1: { value: seasonWeights(1) },
  uFront: { value: 60 },
  uSunW: { value: new THREE.Vector3(0, 1, -1) },
  uSunC: { value: new THREE.Color(1, 1, 1) },
  uNight: { value: 0 },
  uSkyC: { value: new THREE.Color(1, 1, 1) },
});
export const plantUniforms = () => ({
  uGrow: { value: 1 },
  uH: { value: 4 },
  uPerk: { value: 0 },
  uLeafC: { value: new THREE.Color(0x4fa83a) },
  uGlow: { value: 0 },
  uBig: { value: 1 },
});

export const SEASON = `
uniform vec4 uW0, uW1; uniform float uFront;
vec4 seasonAt(vec3 w){ float s = smoothstep(-1.6, 1.6, uFront - w.x - w.z * .25 + sin(w.z * 1.7 + w.y * 2.3) * .45); return mix(uW0, uW1, s); }`;
const COMMON = `
uniform float uTime, uWind, uGrow, uH, uPerk, uNight, uBig; uniform vec3 uLeafC, uSunW;
varying vec3 vCol; varying float vThin; varying float vLit;
${SEASON}
float ramp(float born, float len){ return clamp((uGrow - born) / len, 0., 1.); }
float pop(float t){ t = clamp(t, 0., 1.); float c = 1.5, u = t - 1.; return 1. + (c + 1.) * u * u * u + c * u * u; }
vec3 sway(vec3 p){
  float y = clamp(p.y / max(uH, .3), 0., 1.4); vec3 o = (modelMatrix * vec4(0., 0., 0., 1.)).xyz;
  float a = sin(uTime * 1.05 + o.x * .55 + o.z * .3) * .6 + sin(uTime * 2.3 + o.x + p.y * .6) * .25 + sin(uTime * 13.) * uPerk * .35;
  p.x += a * uWind * .035 * uH * y * y; p.z += cos(uTime * .9 + o.x) * uWind * .012 * uH * y * y; return p; }
vec3 autumn(float r){ return r < .4 ? mix(vec3(.93,.52,.05), vec3(.9,.27,.03), r * 2.5) : r < .75 ? mix(vec3(.9,.27,.03), vec3(.66,.07,.03), (r - .4) * 2.8) : vec3(.82,.62,.1); }
vec3 seasonLeaf(vec3 base, float r, float up, float keep, vec4 W){
  vec3 c = mix(base, base * 1.18 + vec3(.05, .09, .0), .75) * W.x + base * W.y + mix(autumn(r), base, .1) * W.z + mix(base, vec3(.32, .38, .36), .5) * W.w;
  c = mix(c, base, keep);
  return mix(c, vec3(.62, .69, .82), W.w * smoothstep(-.15, .55, up + r * .5 - .25) * .96); }`;

const VERT = {
  // aInf: born, chance, shade (0 inside .. 1 outside), kind (0 leaf, 1 grass, 2 small flower). aPaint: colour and how much of it. aOut: outward direction.
  leaf: {
    head: 'attribute vec4 aInf; attribute vec4 aPaint; attribute vec3 aOut;',
    begin: `vec3 transformed = position; vec3 iw = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz; vec4 W = seasonAt(iw); float kind = aInf.w;
      float k = pop(ramp(aInf.x, .2));
      if (kind < .5) { k *= 1. - W.z * step(.8, aInf.y) - W.w * step(.72, aInf.y); k *= (1. + uPerk * .1) * uBig;
        float f = sin(uTime * (2.2 + aInf.y * 2.) + aInf.y * 40.) * uWind; transformed.xy += vec2(f * .05, f * .03) * position.z; transformed.z += f * .08 * position.x; }
      else if (kind < 1.5) { k *= 1. - W.w * .45; float g = sin(uTime * 1.3 + iw.x * .8 + iw.z * .5) + .5 * sin(uTime * 2.7 + iw.x * 1.9);
      transformed.x += g * .11 * uWind * position.y * position.y; }
      else { k *= W.x + W.y * step(.45, aInf.y) + W.z * step(.8, aInf.y); transformed.x += sin(uTime * 1.7 + iw.x * 2.) * .06 * uWind * position.y; }
      transformed *= k;`,
    colour: `float up = aOut.y, hue = fract(aInf.y * 7.31); vec3 base = uLeafC * mix(vec3(.7, .8, 1.05), vec3(1.32, 1.16, .8), hue);
      if (kind < .5) { base = mix(base, aPaint.rgb, aPaint.a); vCol = seasonLeaf(base, aInf.y, up, aPaint.a, W) * mix(.34, 1.1, aInf.z); vThin = .35 + .65 * aInf.z; }
      else if (kind < 1.5) { float y = clamp(position.y, 0., 1.); vec3 g = aPaint.rgb; g = mix(g, g * vec3(1.12, 1.1, .8), W.x) ;
      g = mix(g, vec3(.56, .38, .1) * (.7 + .6 * aInf.y), W.z * .8); g = mix(g, vec3(.55, .63, .77), W.w * smoothstep(.0, .7, y + aInf.y * .3));
        vCol = g * mix(.62, 1.22, y); vThin = y * y * 1.1; }
      else { vCol = position.y > .8 ? aPaint.rgb : vec3(.16, .36, .09); vThin = .7; }`,
    normal: `vec3 tn0 = normalize(mat3(instanceMatrix) * normal); vec3 transformedNormal = normalize(normalMatrix * normalize(mix(aOut, tn0, aInf.w > .5 ? .12 : .38)));
      vLit = abs(dot(normalize(mat3(modelMatrix) * tn0), uSunW));`,
  },
  // aC: the middle line it grows from. aD: direction of a petal or blade that unfolds round aC (0 = none), its length and how far it was folded.
  // aB: born, how much it follows the seasons (1 leaf, 2 snow only, 3 sprout that goes again), chance, thinness
  solid: {
    head: 'attribute vec3 aC; attribute vec4 aD; attribute vec4 aB; attribute vec4 aPaint;',
    begin: `vec3 iw = (modelMatrix * vec4(aC, 1.)).xyz; vec4 W = seasonAt(iw); vec3 q = position - aC; float g = ramp(aB.x, aB.y > 2.5 ? .1 : dot(aD.xy, aD.xy) > .1 ? .26 : .2);
      if (dot(aD.xy, aD.xy) > .1) { float o = pop(g), l = dot(q.xy, aD.xy),
      a = (1. - o) * aD.w - uPerk * .12 * sin(uTime * 9.) + sin(uTime * 1.6 + aB.z * 20.) * .035 * uWind; vec2 side = q.xy - aD.xy * l;
        float s = smoothstep(0., .55, g); q = vec3(aD.xy * (l * cos(a) - q.z * sin(a)) + side * mix(.55, 1., o), l * sin(a) + q.z * cos(a)) * s; }
      else if (aB.y > 2.5) q *= pop(g) * (1. - smoothstep(.34, .5, uGrow));
      else q *= g * g * (3. - 2. * g) * mix(.3, 1., smoothstep(.1, .95, uGrow));
      vec3 transformed = aC + q;`,
    colour: `vec3 base = mix(color, aPaint.rgb, aPaint.a); float up = normal.y; vCol = base; vThin = aB.w;
      if (aB.y > .5 && aB.y < 1.5) vCol = seasonLeaf(base, aB.z, up, max(aPaint.a, .35), W);
      else if (aB.y < 2.5) vCol = mix(base, vec3(.62, .69, .82), W.w * smoothstep(.25, .75, up) * .95);`,
    normal: 'vec3 transformedNormal = normalize(normalMatrix * normal); vLit = abs(dot(normalize(mat3(modelMatrix) * normal), uSunW));',
  },
  // aInf: born, chance, how much the season decides (1: only in spring), swing
  thing: {
    head: 'attribute vec4 aInf;',
    begin: `vec3 iw = (modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xyz; vec4 W = seasonAt(iw); vec3 transformed = position;
      float a = sin(uTime * 1.9 + aInf.y * 30.) * .1 * aInf.w * uWind + uPerk * .25 * sin(uTime * 11. + aInf.y * 9.) * aInf.w;
      transformed.xy = vec2(transformed.x * cos(a) - transformed.y * sin(a), transformed.x * sin(a) + transformed.y * cos(a));
      transformed *= pop(ramp(aInf.x, .16)) * mix(1., clamp(W.x * 1.2, 0., 1.), aInf.z);`,
    colour: 'vCol = vec3(1.); vThin = .25;',
    normal: 'vec3 transformedNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal); vLit = 0.;',
  },
};
// the meadow and the hills. aLand: how much it is a field far away, a chance for patches
VERT.land = {
  head: 'attribute vec2 aLand;',
  begin: 'vec3 transformed = position; vec4 W = seasonAt((modelMatrix * vec4(position, 1.)).xyz);',
  colour: `vec3 g = color; float r = aLand.y;
    vec3 sp = g * vec3(1.05, 1.12, .8), au = mix(g, mix(vec3(.50, .33, .08), vec3(.62, .26, .05), r), .72), wi = mix(vec3(.44, .54, .72), vec3(.56, .63, .76), smoothstep(.2, .8, r));
    vCol = sp * W.x + g * W.y + au * W.z + wi * W.w; vThin = .12; `,
  normal: 'vec3 transformedNormal = normalize(normalMatrix * normal); vLit = .3;',
};
const PROJECT = `vec4 pp = vec4(transformed, 1.);
#ifdef USE_INSTANCING
pp = instanceMatrix * pp;
#endif
${'SWAY'} vec4 wp = modelMatrix * pp; vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`;

function vertex(sh, mode, depth) {
  const M = VERT[mode];
  let v = sh.vertexShader;
  v = v.replace('#include <common>', `#include <common>\n${COMMON}\n${M.head}`);
  v = v
    .replace('#include <begin_vertex>', M.begin + (depth ? '' : '\n' + M.colour))
    .replace('#include <project_vertex>', PROJECT.replace('SWAY', mode === 'land' ? '' : 'pp.xyz = sway(pp.xyz);'));
  v = v.replace('#include <worldpos_vertex>', 'vec4 worldPosition = wp;');
  if (!depth) v = v.replace('#include <defaultnormal_vertex>', M.normal);
  sh.vertexShader = v;
}
/** Teaches a three.js material to grow, sway and follow the seasons. G: createShade(), P: plantUniforms(). */
// the light through a leaf is the sun's: it stops where the sun's shadow falls
const LIGHTS = (() => {
  const a = THREE.ShaderChunk.lights_fragment_begin,
    b = a.replace(
      /(directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;)/,
      '$1 sunK = directLight.color.g / max(directionalLight.color.g, 1e-4);',
    );
  if (a === b) throw new Error('garden-shade.js: the light chunk has changed');
  return 'float sunK = 1.;\n' + b;
})();
export function patch(mat, mode, G, P) {
  mat.userData.paints = 1; // its stand-in works the colour out too (worldkit-view.js)
  mat.customProgramCacheKey = () => 'garden-' + mode + mat.type;
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, G, P);
    vertex(sh, mode, false);
    let f = sh.fragmentShader;
    f = f.replace(
      '#include <common>',
      '#include <common>\nvarying vec3 vCol; varying float vThin; varying float vLit; uniform vec3 uSunC, uSunW; uniform float uNight, uGlow;',
    );
    f = f.replace('#include <color_fragment>', 'diffuseColor.rgb *= vCol;');
    if (mode !== 'thing')
      f = f.replace(
        '#include <normal_fragment_begin>',
        mode === 'leaf'
          ? 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal; float faceDirection = 1.;'
          : '#include <normal_fragment_begin>',
      );
    f = f.replace('#include <lights_fragment_begin>', LIGHTS);
    // light from behind: strongest where one looks towards the sun
    f = f.replace(
      '#include <opaque_fragment>',
      `vec3 dirV = normalize(vViewPosition); vec3 sunV = normalize((viewMatrix * vec4(uSunW, 0.)).xyz); float to = max(0., dot(-dirV, sunV));
      outgoingLight += diffuseColor.rgb * uSunC * vThin * (.12 + .88 * sunK) * (.06 + .36 * vLit + 1.3 * vLit * to * to * to);
      outgoingLight += diffuseColor.rgb * uGlow * uNight;
      #include <opaque_fragment>`,
    );
    sh.fragmentShader = f;
  };
  return mat;
}
export function depthOf(mode, G, P) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'garden-depth-' + mode;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, G, P);
    vertex(sh, mode, true);
  };
  return m;
}
