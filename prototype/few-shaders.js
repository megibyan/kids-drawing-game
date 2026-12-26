// Fewer different shaders, the same pictures.
// On a new device each DIFFERENT fragment shader costs about half a second, while shaders that differ only in a switch the graphics chip does not see cost
// nothing (docs/lessons/speed-on-a-phone.md). three.js writes "has a picture", "has its own colours" and "two-sided" into the text of the fragment shader,
// so one plain material becomes six shaders. Here the vertex shader says it instead (white, no picture), which is cheap, and the fragment shader stays one.
// Imported by glow.js, so it holds for every world.
import { ShaderChunk as S } from 'three';

// the finished three.js file has no empty lines, its sources do: spaces and line ends do not count
const change = (name, from, to) => {
  const at = new RegExp(from.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'));
  if (!at.test(S[name])) throw new Error('few-shaders.js: three.js has changed: ' + name);
  S[name] = S[name].replace(at, () => to);
};
// colours of the points: always there, white if the thing has none
const COLOR = '#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )',
  COLORS = COLOR + ' || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )';
change('color_pars_fragment', COLOR, '#if 1');
change('color_fragment', COLOR, '#if 1');
change('color_pars_vertex', COLORS, '#if 1');
change('color_vertex', COLORS, '#if 1');
// turned to the viewer: of a one-sided thing only the front is ever drawn, and there faceDirection is 1
change('normal_fragment_begin', '#ifdef DOUBLE_SIDED', '#if 1');
// the picture, for the large materials only: read always, used if there is one
const ALWAYS = '#if defined( USE_MAP ) || defined( STANDARD )';
change('uv_pars_fragment', '#ifdef USE_MAP\n\n\tvarying vec2 vMapUv;', ALWAYS + '\n\n\tvarying vec3 vMapAt;\n\t#define vMapUv vMapAt.xy');
change('uv_pars_vertex', '#ifdef USE_MAP\n\n\tuniform mat3 mapTransform;\n\tvarying vec2 vMapUv;', ALWAYS + '\n\n\tuniform mat3 mapTransform;\n\tvarying vec3 vMapAt;');
change('uv_vertex', '#ifdef USE_MAP\n\n\tvMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;\n\n#endif', '#ifdef USE_MAP\n\n\tvMapAt = vec3( ( mapTransform * vec3( MAP_UV, 1 ) ).xy, 1. );\n\n#elif defined( STANDARD )\n\n\tvMapAt = vec3( 0. );\n\n#endif');
change('map_pars_fragment', '#ifdef USE_MAP', ALWAYS);
change('map_fragment', '#ifdef USE_MAP', ALWAYS);
change('map_fragment', 'diffuseColor *= sampledDiffuseColor;', 'if ( vMapAt.z > .5 ) diffuseColor *= sampledDiffuseColor;');

/** The five blurs of the glow differ in how many neighbours they read. One shader that is told the number. */
export function oneBlur(materials) {
  const most = Math.max(...materials.map((m) => m.defines.KERNEL_PAIRS));
  for (const m of materials) {
    const n = m.defines.KERNEL_PAIRS, u = m.uniforms, loop = 'for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {';
    if (!m.fragmentShader.includes(loop)) throw new Error('few-shaders.js: UnrealBloomPass has changed');
    for (const k of ['gaussianOffsets', 'gaussianWeights']) u[k].value = [...u[k].value, ...Array(most - n).fill(0)];
    u.pairs = { value: n };
    m.defines.KERNEL_PAIRS = most;
    m.fragmentShader = m.fragmentShader.replace('uniform float centerWeight;', 'uniform float centerWeight; uniform int pairs;').replace(loop, loop + ' if ( i >= pairs ) break;');
  }
}
