/* The app icon: a drawn line that is a living dinosaur by the time it reaches the head. One picture, computed point by point (distance fields), no library.
   ?v=half|crayon|neck|face  the idea     &m=light|dark|tint  the version     &n=1024  the size     &r=3  finer, made smaller again
   Dark and tinted have no ground of their own. icon.mjs renders it. */
const q = new URLSearchParams(location.search), V = q.get('v') || 'crayon', M = q.get('m') || 'light', N = +(q.get('n') || 1024), R = +(q.get('r') || 3);
const MODE = { half: 0, crayon: 1, neck: 2, face: 3 }[V];

// the stroke of `neck`: from thin to thick, x y z radius
const catmull = (P, n) => { const o = []; for (let i = 0; i < n; i++) { const f = (i / (n - 1)) * (P.length - 1), k = Math.min(P.length - 2, f | 0), t = f - k, g = (j) => P[Math.max(0, Math.min(P.length - 1, j))]; o.push([0, 1, 2, 3].map((c) => { const [a, b, d, e] = [g(k - 1)[c], g(k)[c], g(k + 1)[c], g(k + 2)[c]]; return 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); })); } return o; };
const STROKE = catmull([[-0.8, 0.22, 0, 0.075], [-0.76, -0.2, 0, 0.075], [-0.52, -0.6, 0, 0.078], [-0.2, -0.5, 0.05, 0.08], [-0.2, -0.16, 0.1, 0.08], [-0.46, -0.14, 0.12, 0.082], [-0.5, -0.46, 0.14, 0.088], [-0.2, -0.7, 0.1, 0.11], [0.12, -0.6, 0.05, 0.16], [0.25, -0.28, 0, 0.2], [0.22, 0.08, 0, 0.22], [0.26, 0.34, 0, 0.25]], 64);

const FS = `#version 300 es
precision highp float; out vec4 O; uniform vec2 res; uniform vec4 S[64];
#define MODE ${MODE}
#define LIGHT ${M === 'light' ? 1 : 0}
#define TINT ${M === 'tint' ? 1 : 0}
const float LW = .072; // half the width of the line
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smax(float a, float b, float k){ return -smin(-a, -b, k); }
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2){ // a ball that grows into another
  vec3 ba = b - a, pa = p - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2, y = dot(pa, ba), z = y - l2; vec3 xx = pa * l2 - ba * y; float x2 = dot(xx, xx), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; }
#if MODE == 3
const vec3 HEAD = vec3(.0, .05, 0.), EYE = vec3(.33, .16, .45), EYE2 = vec3(-.33, .16, .45); const float ER = .2, HS = 1.;
#else
#if MODE == 2
const vec3 HEAD = vec3(.27, .36, .04); const float HS = 1.1;
#else
const vec3 HEAD = vec3(.27, .39, .04); const float HS = 1.1;
#endif
const vec3 EYE = HEAD + HS * vec3(.0, .06, .245), EYE2 = HEAD + HS * vec3(.30, .075, .165); const float ER = .142 * HS;
#endif
float body(vec3 p, float g){ // g > 0: thinner by g and flat, the shape inside a drawn line
  bool fl = g > 0.;
#if MODE == 3
  float d = cone(p, vec3(0., .14, 0.), vec3(0., -.12, .06), .6 - g, .56 - g); d = smin(d, cone(p, vec3(-.2, -.26, .3), vec3(.2, -.26, .3), .38 - g, .38 - g), .2);
  for (int i = 0; i < 3; i++) { float x = float(i - 1); d = smin(d, cone(p, vec3(x * .26, .6 - .08 * abs(x), 0.), vec3(x * .36, .83 - .14 * abs(x), 0.), .13 - g * .8, .075 - g * .6), .05); }
  return d;
#else
  float d = cone(p, HEAD, HEAD + HS * vec3(.06, -.02, .02), .36 * HS - g, .34 * HS - g);
  d = smin(d, cone(p, HEAD + HS * vec3(.12, -.1, .1), HEAD + HS * vec3(.28, -.13, .14), .25 * HS - g, .215 * HS - g), .1);
  if (!fl) { d = smin(d, length(p - EYE + vec3(0., -.01, .06)) - ER * 1.06, .05); d = smin(d, length(p - EYE2 + vec3(.02, -.005, .06)) - ER * 1.03, .08); } // lids
#if MODE == 2
  return d;
#else
  d = smin(d, cone(p, vec3(.2, .1, 0.), vec3(.1, -.3, 0.), .22 - g, .25 - g), .12);
  d = smin(d, cone(p, vec3(.1, -.33, 0.), vec3(-.32, -.33, 0.), .25 - g, .24 - g), .12);
  float z = fl ? 0. : .13, k = fl ? .2 : .06;
  d = smin(d, cone(p, vec3(.17, -.45, z), vec3(.18, -.72, z + .02), .135 - g, .145 - g), k);
  d = smin(d, cone(p, vec3(-.42, -.42, z), vec3(-.44, -.71, z + .02), .16 - g, .16 - g), k);
  if (!fl) d = smin(d, cone(p, vec3(.3, -.42, -.16), vec3(.42, -.68, -.16), .11, .13), .05);
  d = smin(d, cone(p, vec3(-.42, -.3, 0.), vec3(-.66, -.2, 0.), .22 - g, .16 - g), .26); d = smin(d, cone(p, vec3(-.66, -.2, 0.), vec3(-.77, -.02, 0.), .16 - g, .125 - g), .14);
  return d;
#endif
#endif
}
float cut(vec3 p){ // > 0: still a line there
#if MODE == 3
  return -.03 + .035 * sin(p.y * 9. + .6) - p.x;
#else
  return -.17 + .02 * sin(p.y * 17. + 1.) - p.x - smoothstep(.0, .15, p.y) * smoothstep(-.5, -.35, p.x); // neck and head are all alive
#endif
}
#if MODE == 1
const vec3 TIP = vec3(-.76, .1, .06), AX = normalize(vec3(.17, .8, .3));
#endif
// x: distance, y: what it is  1 skin 2 line 3 eye 4 wax 5 paper of the crayon 6 band 7 drawn eye
vec2 near(vec2 a, vec2 b){ return a.x < b.x ? a : b; }
vec2 map(vec3 p){
  vec2 o = vec2(1e3, 0.);
#if MODE == 2
  float w = 1e3, s = 1e3; for (int i = 0; i < 63; i++) { float d = cone(p, S[i].xyz, S[i + 1].xyz, S[i].w, S[i + 1].w); if (i < 45) w = min(w, d); if (i >= 42) s = smin(s, d, .03); }
  s = smin(s, body(p, 0.), .14); s = smax(s, -.02 - p.x + .03 * sin(p.y * 16.), .06); o = near(vec2(s, 1.), vec2(w, 2.));
#else
  float b = body(p, 0.); o = vec2(smax(b, cut(p), .1), 1.);
  float l = length(vec2(body(vec3(p.xy, 0.), .07) - .035, p.z)) - LW;
#if MODE == 3
  l = smax(l, -cut(p) - .1, .02);
#else
  o.x = smin(o.x, min(cone(p, vec3(-.18, -.078, 0.), vec3(.0, -.2, 0.), .108, .21), cone(p, vec3(-.17, -.555, 0.), vec3(.0, -.4, 0.), .112, .18)), .09); // the skin grows round over both ends of the line
  l = smax(l, max(p.x + .135, min(p.y - .04, p.x + .42)), .03); // it ends inside the body
#endif
  o = near(o, vec2(l, 2.));
#if MODE == 0
  float cr = 1e3; for (int i = 0; i < 4; i++) { float a = 1.75 + .47 * float(i); vec2 c = vec2(cos(a), sin(a)) * .355 * HS, m = vec2(cos(a + .12), sin(a + .12)) * (.47 - .012 * float(i)) * HS; cr = min(cr, cone(p, HEAD + vec3(c, -.03), HEAD + vec3(m, -.03), .085, .045)); } o = near(o, vec2(cr, 8.)); // the comb
#endif
#endif
#if MODE == 3
  float e2 = length(vec2(length(p.xy - EYE2.xy) - .17, p.z - .3)) - .05; o = near(o, vec2(min(e2, length((p - vec3(EYE2.xy + vec2(.03, 0.), .3)) * vec3(1., 1., 1.)) - .07), 2.));
  o = near(o, vec2(length(p - EYE) - ER, 3.));
#else
  o = near(o, vec2(length(p - EYE) - ER, 3.)); o = near(o, vec2(length(p - EYE2) - ER, 3.));
#endif
#if MODE == 1
  vec3 c = p - TIP; float t = dot(c, AX), r = length(c - AX * t);
  float wax = smax(smax(r - (.045 + .42 * max(t, 0.)), r - .125, .02), max(-t, t - .25), .03); o = near(o, vec2(wax, 4.));
  float pap = smax(r - .165, .2 - t, .03); o = near(o, vec2(pap, t > .27 && t < .33 ? 6. : 5.));
#endif
  return o;
}
vec3 nor(vec3 p){ vec2 e = vec2(.0012, -.0012); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
float shadow(vec3 p, vec3 l, float k){ float s = 1., t = .03; for (int i = 0; i < 50; i++) { float d = map(p + l * t).x; s = min(s, .5 + .5 * k * d / t); if (s < 0. || t > 3.) break; t += clamp(d, .012, .12); } s = max(s, 0.); return s * s * (3. - 2. * s); }
float occ(vec3 p, vec3 n){ float a = 0., k = 1.; for (int i = 0; i < 5; i++) { float h = .015 + .055 * float(i); a += (h - map(p + n * h).x) * k; k *= .75; } return clamp(1. - 1.5 * a, 0., 1.); }
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float bow(vec2 p, vec2 a, vec2 c, vec2 b){ float d = 1e3; vec2 u = a; for (int i = 1; i <= 14; i++) { float t = float(i) / 14.; vec2 v = mix(mix(a, c, t), mix(c, b, t), t); d = min(d, seg(p, u, v)); u = v; } return d; }
float on(float d, float w){ return smoothstep(w + .003, w - .003, d); }
const vec3 L = normalize(vec3(-.5, .85, 1.));
vec3 shade(vec3 p, vec3 v, float id){
  vec3 n = nor(p), c; float gloss = .25, soft = 0.;
  if (id < 1.5) { c = lin(vec3(.13, .87, .75)); soft = 1.; vec3 dot9 = lin(vec3(1., .86, .27)), pink = lin(vec3(1., .55, .55)), ink = lin(vec3(.13, .07, .17)); vec2 h = (p.xy - HEAD.xy) / HS; float a = 0.;
#if MODE == 3
    a = max(a, on(length(h - vec2(.2, .5)), .075)); a = max(a, on(length(h - vec2(.42, .38)), .05)); a = max(a, on(length(h - vec2(.07, .63)), .045)); c = mix(c, dot9, a);
    c = mix(c, pink, .75 * smoothstep(.13, .06, length((h - vec2(.42, -.2)) * vec2(1., 1.2)))); if (p.x > 0.) c = mix(c, ink, on(bow(h, vec2(-.3, -.22), vec2(0., -.52), vec2(.3, -.22)), .026));
    c = mix(c, ink, on(length((h - vec2(.09, -.1)) * vec2(1., .8)), .024));
#else
    a = max(a, on(length(h - vec2(-.2, .19)), .06)); a = max(a, on(length(h - vec2(-.05, .29)), .04)); a = max(a, on(length(h - vec2(-.27, .02)), .036));
#if MODE != 2
    a = max(a, on(length(p.xy - vec2(.04, -.17)), .066)); a = max(a, on(length(p.xy - vec2(.17, -.29)), .045)); a = max(a, on(length(p.xy - vec2(.16, -.56)), .062)); a = max(a, on(length(p.xy - vec2(.0, -.38)), .038));
#else
    a = max(a, on(length(p.xy - vec2(.12, -.02)), .055)); a = max(a, on(length(p.xy - vec2(.2, -.3)), .05)); a = max(a, on(length(p.xy - vec2(.02, -.55)), .042));
#endif
    c = mix(c, dot9, a);
    c = mix(c, pink, .8 * smoothstep(.085, .045, length((h - vec2(.02, -.15)) * vec2(1., 1.25)))); if (p.z > .1) c = mix(c, ink, max(on(bow(h, vec2(.13, -.17), vec2(.27, -.31), vec2(.43, -.17)), .02), on(length((h - vec2(.36, -.02)) * vec2(1., .75)), .016)));
#endif
  } else if (id < 2.5) { c = lin(vec3(1., .985, .95)); soft = .6; gloss = .05; }
  else if (id < 3.5) { bool two = p.x > (EYE.x + EYE2.x) * .5 && MODE != 3; vec3 e = normalize(p - (two ? EYE2 : EYE)), at = normalize(two ? vec3(.12, -.04, 1.) : vec3(.18, -.04, 1.)); float a = acos(clamp(dot(e, at), -1., 1.));
    c = mix(lin(vec3(1.)), lin(vec3(.55, .30, .10)), smoothstep(.90, .87, a)); c = mix(c, lin(vec3(.09, .05, .13)), smoothstep(.70, .67, a)); vec2 g = e.xy - at.xy; float hi = max(smoothstep(.26, .235, length(g - vec2(-.24, .29))), smoothstep(.115, .095, length(g - vec2(.13, -.27)))); if (hi > 0.) c = mix(c, vec3(1.15), hi); gloss = .5; }
  else if (id < 4.5) { c = lin(vec3(1., .985, .95)); gloss = .15; soft = .5; } else if (id < 5.5) { c = lin(vec3(1., .80, .16)); gloss = .2; } else if (id < 6.5) c = lin(vec3(1., .985, .95)); else { c = lin(vec3(1., .80, .22)); soft = .6; }
  float d = dot(n, L), sh = shadow(p + n * .01, L, 7.), ao = occ(p, n), key = mix(max(d, 0.), smoothstep(-.35, 1., d), .35 + .3 * soft) * mix(.35, 1., sh);
  vec3 sky = mix(lin(vec3(.95, .62, .66)), lin(vec3(.86, .95, 1.)), .5 + .5 * n.y); vec3 o = c * (key * vec3(1.02, .98, .92) * .86 + sky * .5 * ao) * mix(1., ao, .35);
  if (id < 1.5) o += c * c * .10 * (1. - sh * max(d, 0.)); // light that goes through the skin
  vec3 h = normalize(L - v); o += gloss * .5 * pow(max(dot(n, h), 0.), id > 2.5 && id < 3.5 ? 180. : 34.) * sh; float f = pow(1. - max(dot(n, -v), 0.), 3.); o += c * f * .35 * smoothstep(-.4, .6, n.y + n.x * .5);
  return o; }
vec3 tone(vec3 c){ return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }
void main(){
  vec2 u = (gl_FragCoord.xy / res * 2. - 1.); vec3 ro = vec3(u * .74 + vec2(.0, -.02), 5.); vec3 v = normalize(vec3(u * 1.0 + vec2(0., -.02), 0.) - ro); 
  float t = 3.3; vec2 h; bool hit = false; for (int i = 0; i < 220; i++) { h = map(ro + v * t); if (h.x < .0006) { hit = true; break; } t += h.x * .7; if (t > 6.5) break; }
  if (hit) { vec3 c = tone(shade(ro + v * t, v, h.y));
#if TINT
    float g = dot(c, vec3(.3, .59, .11)); c = vec3(clamp((g - .1) * 1.4, 0., 1.));
#endif
    O = vec4(c, 1.); return; }
#if LIGHT
  float r = length((u - vec2(-.1, .25)) * vec2(1., .95)); vec3 g = mix(vec3(1., .57, .50), vec3(1., .36, .41), smoothstep(0., .95, r)); g = mix(g, vec3(.87, .20, .36), smoothstep(.75, 1.75, r));
  vec3 w = ro + v * ((-.42 - ro.z) / v.z); float s = shadow(w, L, 2.); O = vec4(mix(g * vec3(.93, .74, .80), g, s), 1.);
#else
  O = vec4(0.);
#endif
}`;
const c = document.createElement('canvas'), W = N * R; c.width = c.height = W; const gl = c.getContext('webgl2', { alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false });
const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }'], [gl.FRAGMENT_SHADER, FS]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(pr, h); }
gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr); gl.viewport(0, 0, W, W); gl.uniform2f(gl.getUniformLocation(pr, 'res'), W, W); const u = gl.getUniformLocation(pr, 'S'); if (u) gl.uniform4fv(u, STROKE.flat());
gl.enable(gl.SCISSOR_TEST); const Z = Math.ceil(W / 8); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { gl.scissor(x * Z, y * Z, Z, Z); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); } // in pieces, so that the graphics never seems stuck
// each point is the mean of R x R: clean edges, light and colour kept apart from what is empty
const px = new Uint8Array(W * W * 4); gl.readPixels(0, 0, W, W, gl.RGBA, gl.UNSIGNED_BYTE, px); const im = new ImageData(N, N), k = R * R;
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 0, s = [0, 0, 0]; for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) { const o = ((W - 1 - y * R - j) * W + x * R + i) * 4, al = px[o + 3]; a += al; for (let b = 0; b < 3; b++) s[b] += px[o + b] * al; } const o = (y * N + x) * 4; for (let b = 0; b < 3; b++) im.data[o + b] = a ? Math.round(s[b] / a) : 0; im.data[o + 3] = Math.round(a / k); }
let bin = ''; for (let i = 0; i < im.data.length; i += 32768) bin += String.fromCharCode(...im.data.subarray(i, i + 32768)); window.OUT = btoa(bin); document.title = 'done';
