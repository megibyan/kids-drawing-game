// The head of one person: what the magic mirror measured (look.f, beard, how the hair lies) as shapes. A cartoon: friendly, and clearly somebody.
// Three layers. 1. The bone of the head is stretched (wide, long): hair, hats, crowns and masks go with it. 2. A soft push moves the skin and all that
// lies on it (jaw, chin, cheeks). 3. Nose, ears, eyes, mouth, beard and glasses are built anew. Without any of these values nothing here is used.
import * as THREE from 'three';
import { B, Parts, PI, TAU, V, clamp, ell, cone, gradient, lerp, lock, nets, rand, smooth, solid, HEADW, HEAD } from './dress-body.js';

export const NUMBERS = [
  ...['wide', 'long', 'jaw', 'chin', 'cheek', 'eyeGap', 'eyeBig', 'eyeOpen', 'eyeTilt'],
  ...['browUp', 'browArch', 'browThick', 'noseWide', 'noseLong', 'noseBig', 'noseHump', 'noseTip', 'noseBend', 'mouthWide', 'lips', 'ears'],
];
const step8 = (v) => Math.round(clamp(v, -1, 1) * 8) / 8,
  colour = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? parseInt(v.slice(1), 16) : null);
/** Takes the new values of a look over to the child K. Nonsense is passed over; nothing new: K stays as it is. */
export function readFace(K, l) {
  if (l.f && typeof l.f === 'object' && !Array.isArray(l.f)) {
    const f = {};
    for (const n of NUMBERS) if (Number.isFinite(l.f[n]) && step8(l.f[n])) f[n] = step8(l.f[n]);
    K.f = f; // also when it is empty: somebody was measured, and is quite average
  }
  if (Number.isFinite(l.grown)) K.grown = clamp(l.grown);
  if (Number.isInteger(l.beard) && l.beard >= 0 && l.beard < 6) K.beard = l.beard;
  if (Number.isInteger(l.top) && l.top >= 0 && l.top < 6) K.top = l.top;
  if (Number.isFinite(l.vol)) K.vol = step8(l.vol);
  if (colour(l.beardC) !== null) K.beardC = colour(l.beardC);
  if (colour(l.browC) !== null) K.brow = K.browC = colour(l.browC);
  else if (l.f && colour(l.hairC) !== null) {
    // grey and white hair has grey brows
    const h = new THREE.Color(colour(l.hairC)).getHSL({});
    if (h.s < 0.2 && h.l > 0.12) K.brow = new THREE.Color(colour(l.hairC)).multiplyScalar(0.5).getHex();
  }
  for (const n of ['beard', 'top', 'vol']) if (!K[n]) delete K[n];
}
/** The new values in the form in which a look keeps them. */
export function tellFace(K) {
  const o = {},
    hex = (n) => '#' + n.toString(16).padStart(6, '0');
  for (const n of ['f', 'beard', 'top', 'vol']) if (K[n]) o[n] = n === 'f' ? { ...K.f } : K[n];
  if (K.grown !== undefined) o.grown = K.grown;
  for (const n of ['beardC', 'browC']) if (K[n] !== undefined) o[n] = hex(K[n]);
  return o;
}
/** Does this child need a head of its own? Large glasses are new as well, but sit on any head. */
export const own = (K) => !!(K.f || K.beard);
/** 0 a child to 1 a grown-up: grown-ups have more of a nose. Not known: in between, with a beard grown up. */
const grown = (K) => K.grown ?? (K.beard ? 1 : 0.6);
const NONE = {},
  val = (f, n) => (f && f[n]) || 0,
  /** plus and minus rarely want the same strength */
  by = (v, up, down) => 1 + (v > 0 ? up : down) * v;

/** How the bone of the head is stretched. */
export function headScale(K) {
  const w = val(K.f, 'wide'),
    l = val(K.f, 'long');
  return [by(w, 0.15, 0.13), by(l, 0.14, 0.12), 1 + 0.03 * w + 0.02 * l];
}

// ------------------------------------------------------------------ the soft push
/** (p) -> p. Works on the rest pose before the bone. null: nothing to push. */
export function pushOf(f) {
  const jaw = val(f, 'jaw'),
    chin = val(f, 'chin'),
    cheek = val(f, 'cheek');
  if (!jaw && !chin && !cheek) return null;
  return ([x, y, z]) => {
    const s = x < 0 ? -1 : 1,
      ax = Math.abs(x),
      neck = smooth((y - 0.77) / 0.035);
    if (!neck) return [x, y, z];
    if (jaw) {
      // a long, soft slope from the temples down: no edge anywhere, and eyes and mouth hardly move
      const k = smooth((1.03 - y) / 0.17) * neck * smooth(ax / 0.13),
        corner = smooth((ax - 0.03) / 0.09) * smooth((0.9 - y) / 0.07) * neck;
      x *= 1 + (jaw > 0 ? 0.15 : 0.21) * jaw * k;
      y -= (jaw > 0 ? 0.013 : -0.012) * jaw * corner;
    }
    if (chin) {
      const c = Math.exp(-((x / 0.06) ** 2)) * smooth((0.862 - y) / 0.065) * neck * smooth((z + 0.02) / 0.09);
      y -= (chin > 0 ? 0.026 : 0.007) * chin * c;
      z += (chin > 0 ? 0.026 : 0.007) * chin * c;
      x *= 1 + 0.12 * chin * c;
    }
    if (cheek) {
      const c = Math.exp(-(((ax - 0.15) / 0.08) ** 2 + ((y - 0.902) / 0.09) ** 2 + ((z - 0.075) / 0.09) ** 2)) * neck,
        k = (cheek > 0 ? 0.024 : 0.03) * cheek * c;
      x += s * k * 0.85;
      z += k * 0.5;
      y -= k * 0.15;
    }
    return [x, y, z];
  };
}
/** Moves the corners from `from` on, and turns their light with them. */
function pushParts(a, push, from = 0, turn = true) {
  if (!push) return;
  const P = a.position,
    N = a.normal,
    e = 0.004;
  for (let i = from * 3; i < P.length; i += 3) {
    const p = [P[i], P[i + 1], P[i + 2]],
      q = push(p);
    if (turn && q[0] === p[0] && q[1] === p[1] && q[2] === p[2]) continue;
    if (turn) {
      const n = V.unit([N[i], N[i + 1], N[i + 2]]),
        t = V.unit(V.cross(n, Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])),
        u = V.cross(n, t),
        m = V.unit(V.cross(V.sub(push(V.add(p, t, e)), q), V.sub(push(V.add(p, u, e)), q)));
      N[i] = m[0];
      N[i + 1] = m[1];
      N[i + 2] = m[2];
    }
    P[i] = q[0];
    P[i + 1] = q[1];
    P[i + 2] = q[2];
  }
}
const pushed = (part, push) => {
  if (!push || !part) return part;
  const o = { ...part, position: part.position.slice(), normal: part.normal.slice() };
  pushParts(o, push);
  return o;
};

// ------------------------------------------------------------------ a small memory for finished pieces
const pieces = new Map(),
  hairs = new Map(); // hair is big: only the last few
function keep(key, make, kept = pieces, most = 40) {
  let v = kept.get(key);
  if (v !== undefined) kept.delete(key);
  else v = make();
  kept.set(key, v);
  if (kept.size > most) kept.delete(kept.keys().next().value);
  return v;
}

// ------------------------------------------------------------------ skull, nose, ears
let bareF = null;
const bare = (x, y, z) => (bareF = bareF || solid(HEAD.slice(0, 4)))(x, y, z), // the head without nose and ears
  neckF = (() => {
    let f = null;
    return (x, y, z) => (f = f || solid([...HEAD.slice(0, 4), cone([0, 0.7, -0.006], [0, 0.85, -0.006], 0.05, 0.052, 0.03)]))(x, y, z);
  })();
const front = (f, x, y, hi = 0.27, lo = 0, steps = 11) => {
  for (let i = 0; i < steps; i++) {
    const m = (lo + hi) / 2;
    if (f(x, y, m) < 0) lo = m;
    else hi = m;
  }
  return lo;
};
let skull = null;
function skullPart() {
  if (skull) return skull;
  const P = new Parts();
  P.net(
    nets(neckF, [-0.24, 0.74, -0.23], [0.24, 1.22, 0.22], 0.0175),
    neckF,
    (p, n) => {
      const k = lerp(0.62, 1, smooth((p[1] - 0.765) / 0.07)) * (n[1] < -0.3 && p[1] < 0.86 ? 0.88 : 1);
      return [k, k * lerp(1, 0.96, 1 - k), k * lerp(1, 0.94, 1 - k)];
    },
    0,
    (p) => {
      const k = smooth((p[1] - 0.765) / 0.045);
      return [B.head, k, B.chest, 1 - k];
    },
  );
  return (skull = P.done());
}
/** The nose in numbers: whole size, half width, height of its tip, and how far the tip stands out of the face. */
function noseOf(K) {
  const f = K.f || NONE,
    g = grown(K),
    l = val(f, 'noseLong'),
    t = val(f, 'noseTip'),
    big = val(f, 'noseBig'),
    size = lerp(0.95, 1.3, g) * by(big, 0.34, 0.3);
  return {
    f,
    g,
    l,
    t,
    size,
    rx: Math.min(lerp(0.0185, 0.0205, g) * size * by(val(f, 'noseWide'), 0.75, 0.38), 0.039 + 0.012 * val(f, 'eyeGap')),
    y: 0.907 + 0.014 * (size - 1) - (l > 0 ? 0.02 : 0.018) * l + 0.014 * t,
    out: lerp(0.015, 0.041, g) * by(big, 0.36, 0.4) * by(l, 0.12, 0.2),
  };
}
/** 0 light .. 1 very dark skin, in three steps: there a nose is told by light more than by shade. */
const deep = (K) => {
  const c = new THREE.Color(K.skin);
  return Math.round(2 * clamp(1.15 - 2.6 * (0.3 * c.r + 0.6 * c.g + 0.1 * c.b))) / 2;
};
/** Mouth and moustache make room for a big nose. */
const mouthDown = (K) => {
  if (!own(K)) return 0;
  const n = noseOf(K);
  return Math.min(0.021, 0.012 * Math.max(0, n.size - 1) + 0.014 * Math.max(0, n.l) + 0.006 * Math.max(0, -n.t));
};
const bump = (v, at, w) => Math.exp(-(((v - at) / w) ** 2));
/** The nose as a hill on the face. `side` is its outline from the side (0 at the brows, 1 at the tip), `mid` the line of the bridge from the front. */
function noseHill(K) {
  const n = noseOf(K),
    { f, g, t, size, rx, y, out } = n,
    hump = val(f, 'noseHump'),
    bend = val(f, 'noseBend'),
    top = 0.984,
    under = 0.021 * (0.6 + 0.4 * size) * by(t, 0.35, 0.3), // from the tip back to the lip
    slim = lerp(0.0085, 0.0138, g) * by(val(f, 'noseWide'), 0.4, 0.3),
    at = (b) => (top - b) / (top - y),
    side = (b) => {
      if (b < y) return out * Math.max(0, 1 - ((y - b) / under) ** 2.6) ** 0.7; // round below, never a point
      const v = clamp(at(b));
      return Math.max(
        0,
        out *
          (lerp(0.12 + 0.86 * v, 1, smooth((v - 0.55) / 0.42)) +
            (hump > 0 ? 0.42 * Math.min(1, 0.042 / out) * bump(v, 0.42, 0.16) : 0.34 * bump(v, 0.62, 0.22)) * hump +
            (t > 0 ? 0.12 * t * (bump(v, 0.97, 0.12) - 1.5 * bump(v, 0.62, 0.2)) : -0.16 * t * bump(v, 0.74, 0.18))),
      ) * smooth(v / 0.12);
    },
    mid = (b) => {
      const v = clamp(at(b), 0, 1.2);
      return bend * (0.021 * bump(v, 0.5, 0.36) - 0.006 * smooth((v - 0.5) / 0.5));
    },
    ball = Math.min(rx * 0.76, 0.0195 * size),
    wing = 0.0098 * size,
    wx = Math.max(rx - wing * 0.7, 0.004),
    tx = mid(y),
    wings = y - 0.004 - (t > 0 ? 0.006 : 0.011) * t, // a tip that hangs lies below the wings, one that looks up above them
    wide = (b) => {
      const v = clamp(at(b));
      return lerp(slim * (1 + 0.34 * hump * bump(v, 0.45, 0.2)), ball * (t < 0 ? 1 + 0.15 * t : 1), smooth((v - 0.58) / 0.36));
    },
    hill = (x, b) => {
      const q = Math.abs(x - mid(b)) / wide(b),
        a = side(b) * Math.exp(-((q / 1.12) ** 2.4)),
        e = 0.5 * out * Math.exp(-((Math.abs(Math.abs(x - tx) - wx) / wing) ** 2.4) - (Math.abs(b - wings) / (wing * 0.95)) ** 2.4);
      return Math.log(Math.exp(a * 260) + Math.exp(e * 260) - 1) / 260; // both grow softly together
    };
  return { ...n, hump, at, hill, mid, wide, wings, under, wx, tx, top, z: (x, b) => front(bare, x, b) + hill(x, b) };
}
function nosePart(K) {
  const glow = 1 + 1.6 * deep(K),
    { g, t, out, hump, at, size, rx, y, tx, hill, mid, wide, wings, under, wx, top } = noseHill(K),
    P = new Parts(),
    nu = 50,
    nv = 58,
    half = rx + 0.03,
    y0 = y - under - 0.014,
    y1 = top + 0.016;
  // closer together in the middle; first all heights, then the light from the neighbours
  const xs = Array.from({ length: nu + 1 }, (_, i) => tx * 0.5 + Math.sign(i / nu - 0.5) * Math.abs((i / nu) * 2 - 1) ** 1.15 * half),
    ys = Array.from({ length: nv + 1 }, (_, j) => lerp(y0, y1, (j / nv) ** 1.25)),
    B0 = ys.map((b) => xs.map((x) => front(bare, x, b, 0.23, 0.14, 16))),
    U = ys.map((b) => xs.map((x) => hill(x, b))),
    H = B0.map((r, j) => r.map((v, i) => v + U[j][i])),
    c = (k, n) => Math.min(n, Math.max(0, k)),
    strong = 0.45 + 0.55 * clamp(0.5 * g + 0.5 * (size - 0.6));
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const q = j / nv,
        x = xs[i],
        b = ys[j],
        d = H[j][i],
        slope = (M, a) => (a ? (M[c(j + 1, nv)][i] - M[c(j - 1, nv)][i]) / (ys[c(j + 1, nv)] - ys[c(j - 1, nv)]) : (M[j][c(i + 1, nu)] - M[j][c(i - 1, nu)]) / (xs[c(i + 1, nu)] - xs[c(i - 1, nu)])),
        tilt = slope(U, 0),
        n = V.unit([-slope(B0, 0) - tilt / (1 + 0.7 * Math.abs(tilt)), -slope(B0, 1) - Math.min(b < y + 0.012 ? 0.08 : 0.16, slope(U, 1)), 1]), // the real light alone would make a dark bar under the tip
        rim = smooth((1 - Math.abs((i / nu) * 2 - 1)) / 0.2) * smooth(q / 0.14) * smooth((1 - q) / 0.1), // the sheet dives under the skin all round
        high = smooth(U[j][i] / 0.006),
        off = x - mid(b),
        // drawn light, so that a nose can be read from the front as well: a bright bridge, one side in shade, two soft nostrils
        w = Math.abs(off) / wide(b),
        flank = smooth((w - 0.5) / 0.45) * (1 - smooth((w - 1.15) / 0.75)) * smooth(U[j][i] / 0.004) * smooth((b - y + 0.008) / 0.02),
        side = flank * (off > 0 ? 0.42 : 0.24),
        v = at(b),
        // the light on the bridge tells its form: it gathers on a hump and is missing in a hollow
        light = Math.exp(-((off / 0.007) ** 2)) * high * smooth((b - y + 0.004) / 0.01) * (1 + (hump > 0 ? 1.3 : 0.95) * hump * bump(v, 0.45, 0.16)),
        // the edge of the tip and the wings, as thin as with a soft pencil
        edge = Math.exp(-(((U[j][i] - 0.2 * out) / (0.13 * out)) ** 2)) * (1 - smooth((b - wings - 0.004 * size) / 0.008)) * 0.38,
        shine = Math.exp(-(((x - tx) / (0.0062 * size)) ** 2) - ((b - y - 0.004) / (0.005 * size)) ** 2) * 0.16,
        hole = Math.exp(-(((Math.abs(x - tx) - wx * 0.6) / (0.0042 * size)) ** 2) - ((b - (Math.min(y, wings) - under * 0.42)) / (0.0026 * size * by(t, 0.35, 0.3))) ** 2) * 0.6,
        dark = 1 - (1 - (1 - side) * (1 - edge) * (1 - hole)) * strong * rim + (0.2 * light + shine) * strong * rim * glow,
        warm = 1 - Math.min(1, dark);
      P.put(V.add([x, b, d], n, lerp(-0.0025, 0.0007, rim)), n, [dark + warm * 0.12, dark - warm * 0.1, dark - warm * 0.12], 0, 0, 0, HEADW);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const q = j * (nu + 1) + i,
        m = q + nu + 1;
      P.idx.push(q, q + 1, m, q + 1, m + 1, m);
    }
  return P.done();
}
const COVERED = { long: [0, 1, 2], bob: [0, 1, 2], wavy: [0, 1, 2], afro: [0, 1, 2], locs: [1, 2], curly: [2] }; // big ears would come through this hair
function earsPart(k) {
  const P = new Parts(),
    up = 0.041 * by(k, 0.42, 0.3),
    across = 0.027 * by(k, 0.5, 0.3),
    flat = 0.0135;
  for (const s of [1, -1]) {
    const a = 0.62 - 0.12 * k, // how far it looks to the front
      n = [s * Math.cos(a), 0, Math.sin(a)],
      t = [s * -Math.sin(a), 0, Math.cos(a)],
      c = [s * (0.196 + 0.012 * k), 0.945 + 0.004 * k, -0.018],
      nu = 16,
      nv = 12,
      from = P.n;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const b = (j / nv) * PI,
          g = (i / nu) * TAU,
          r = Math.sin(b),
          p = Math.cos(b), // towards n
          x = r * Math.cos(g),
          y = r * Math.sin(g),
          low = y < 0 ? 1 + y * 0.28 : 1, // the lobe is narrower
          dish = p > 0 ? 0.95 * Math.exp(-(r * r) / 0.24) : 0,
          q = V.add(V.add(V.add(c, n, flat * (p - dish)), t, -x * across * low - y * 0.006), [0, 1, 0], y * up),
          m = V.unit(V.add(V.add([n[0] * p, 0, n[2] * p], t, -x * 0.8 * (1 - dish * 1.6)), [0, 1, 0], y * 0.6 * (1 - dish * 1.6))),
          d = 1 - 0.3 * dish;
        P.put(q, m, [d, d * 0.9, d * 0.87], 0, 0, 0, HEADW);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = from + j * (nu + 1) + i,
          r = q + nu + 1;
        if (s > 0) P.idx.push(q, r, q + 1, q + 1, r, r + 1);
        else P.idx.push(q, q + 1, r, q + 1, r + 1, r);
      }
  }
  return P.done();
}

// ------------------------------------------------------------------ beards. aInfo.x 2.25 = goes down with the mouth, 2.4 = moustache
/** Round the head at this height: how far out the skin is. */
const outward = (a, y) => {
  let lo = 0,
    hi = 0.26;
  const s = Math.sin(a),
    c = Math.cos(a);
  for (let i = 0; i < 12; i++) {
    const m = (lo + hi) / 2;
    if (bare(s * m, y, c * m) < 0) lo = m;
    else hi = m;
  }
  return [s * lo, y, c * lo];
};
/** Upper edge of a full beard by the direction: free lip, corner of the mouth, cheek, before the ear. */
const cheekLine = (a) => {
  a = Math.abs(a);
  return a < 0.36 ? lerp(0.829, 0.868, smooth((a - 0.12) / 0.24)) : lerp(0.868, 0.965, smooth((a - 0.5) / 1.1));
};
const LAST = 1.68; // up to the ear
function shell(P, thick, drop, wide) {
  // the dense part under the tufts
  const at = (u, v) => {
    const a = (1 - u * 2) * wide, // this way round, or its light side looks inwards
      top = cheekLine(a) - 0.002,
      q = outward(a, lerp(top, 0.812, Math.min(1, v * 1.15))),
      n = gradient(bare, q, 0.01),
      t = thick * smooth(v * 6 + 0.1) * smooth((1 - Math.abs(u * 2 - 1)) * 6) - 0.0018,
      p = V.add(q, n, t),
      mid = Math.exp(-((a / 0.62) ** 2));
    p[1] -= drop * mid * smooth((v - 0.35) / 0.65);
    return p;
  };
  P.grid(
    42,
    9,
    at,
    (p, u, v) => {
      const k = lerp(0.72, 0.86, v);
      return [k, k, k];
    },
    2.25,
    (p) => tipWeight(p[1]),
    (u, v) => [u * 14, v],
  );
}
const tipWeight = (y) => {
  const k = 0.45 * smooth((0.79 - y) / 0.09); // the end of a long beard rests on the chest
  return k ? [B.head, 1 - k, B.chest, k] : HEADW;
};
function tuft(P, path, w, tone, kind = 2.25, flat = 0.6) {
  P.grid(
    6,
    6,
    lock(
      path,
      (v) => w * Math.min(1, 0.45 + v * 2.2) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.4) / 0.6) ** 2)) + 0.0006,
      (v) => w * flat * Math.sqrt(Math.max(0, 1 - v ** 4)) + 0.0006,
      (p) => gradient(bare, [p[0], Math.max(p[1], 0.82), p[2]], 0.01),
    ),
    (p, u, v) => {
      const k = tone * lerp(0.84, 1.12, v);
      return [k, k, k];
    },
    kind,
    (p) => tipWeight(p[1]),
    (u, v) => [u * 3, v],
  );
}
function moustache(P, R, fat, reach, droop) {
  for (const s of [1, -1])
    for (let i = 0; i < 6; i++) {
      const f = i / 5,
        on = (x, y, h) => {
          const z = front(bare, x, y);
          return V.add([x, y, z], gradient(bare, [x, y, z], 0.01), h);
        },
        end = reach * lerp(1, 0.5, f),
        y = 0.8865 - f * 0.008 * fat;
      tuft(
        P,
        [
          on(s * 0.002, y, 0.004),
          on(s * end * 0.35, y + 0.0015 - f * 0.004, 0.0085 * fat - f * 0.001),
          on(s * end * 0.72, y - 0.006 - droop * 0.4 - f * 0.004, 0.0075 * fat),
          on(s * end, y - 0.012 - droop + (1 - f) * 0.004, 0.004),
        ],
        0.0092 * fat,
        0.92 + R() * 0.16,
        2.4,
        0.75,
      );
    }
}
/** What is near the mouth goes down with it. */
function lower(part, d) {
  const P = part.position;
  for (let i = 0; i < P.length; i += 3) P[i + 1] -= d * smooth((0.075 - Math.abs(P[i])) / 0.03);
  return part;
}
/** beard: 2 moustache, 3 goatee, 4 short full, 5 long full. 1, stubble, is only colour. */
function beardPart(kind) {
  if (kind < 2) return null;
  const P = new Parts(),
    R = rand(40 + kind);
  P.as('beard', () => {
    moustache(P, R, kind === 2 ? 1.3 : kind === 3 ? 0.8 : 1.05, kind === 2 ? 0.07 : 0.058, kind === 2 ? 0 : 0.006);
    if (kind === 2) return;
    if (kind === 3) {
      // a little pointed beard on the chin
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 9 - j; i++) {
          const u = ((i + 0.5) / (9 - j)) * 2 - 1,
            x = u * lerp(0.031, 0.027, j / 3),
            y = 0.836 - j * 0.0065 - 0.007 * u * u,
            q = [x, y, front(bare, x, y)],
            n = gradient(bare, q, 0.01),
            L = lerp(0.03, 0.062, j / 3) * (1 - 0.5 * Math.abs(u) ** 1.5) * (0.92 + R() * 0.16);
          tuft(P, [V.add(q, n, -0.002), V.add(V.add(q, n, 0.0085), [-x * 0.12, -L * 0.45, 0]), [x * 0.35, y - L, q[2] + 0.007]], 0.0095, 0.92 + R() * 0.16);
        }
      return;
    }
    const long = kind === 5,
      thick = long ? 0.02 : 0.012,
      drop = long ? 0.062 : 0.008;
    shell(P, thick, drop, LAST);
    const rows = 5;
    for (let j = 0; j < rows; j++) {
      const n = 29 - j * 2;
      for (let i = 0; i < n; i++) {
        // locks that lie close and follow the jaw down to the chin, one row over the other
        const u = ((i + 0.5 + (j % 2) * 0.3 + (R() - 0.5) * 0.3) / n) * 2 - 1,
          a = clamp(u, -1, 1) * (LAST - 0.03 - j * 0.07),
          f = (j + 0.1) / rows,
          y = lerp(cheekLine(a) + 0.002, 0.82, f),
          mid = Math.exp(-((a / 0.62) ** 2)),
          q = outward(a, y),
          m = gradient(bare, q, 0.01),
          low = drop * mid * smooth((f - 0.2) / 0.7),
          L = (long ? 0.044 + 0.07 * mid * f : 0.034) * (0.85 + R() * 0.3),
          h = thick * smooth((f + 0.1) * 3) * lerp(0.6, 1, smooth((1.65 - Math.abs(a)) / 0.5)),
          start = V.add(V.add(q, m, h - 0.001), [0, -low * 0.85, 0]),
          half = V.add(V.add(start, m, 0.0045 * lerp(0.3, 1, smooth((1.65 - Math.abs(a)) / 0.6))), [-start[0] * 0.07, -L * 0.5, 0]);
        tuft(
          P,
          [start, half, [half[0] * (long ? 0.9 : 0.94), half[1] - L * 0.52, half[2] + (long ? 0.006 : -0.004) * (f + 0.2)]],
          (long ? 0.0135 : 0.0105) * (0.85 + R() * 0.3),
          0.9 + R() * 0.2,
          2.25,
          0.42,
        );
      }
    }
  });
  return P.done();
}

// ------------------------------------------------------------------ eyes, brows and mouth lie as two small sheets on the skin
export const eyeX = (f) => 0.084 + 0.02 * val(f, 'eyeGap');
function sheets(K) {
  const f = K.f || NONE,
    [sx, sy] = headScale(K),
    A = { position: [], normal: [], aInfo: [], aFace: [], skinIndex: [], skinWeight: [] },
    idx = [];
  let n = 0;
  const put = (cx, cy, rx, ry, x0, x1, y0, y1, nu, nv, info, bulge) => {
    const s = n;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const a = lerp(x0, x1, i / nu),
          b = lerp(y0, y1, j / nv),
          x = cx + a * rx,
          y = cy + b * ry,
          z = front(bare, x, y),
          g = gradient(bare, [x, y, z], 0.012),
          dome = Math.sqrt(Math.max(0, 1 - a * a - b * b)),
          p = V.add([x, y, z], g, 0.0024 + bulge * dome),
          q = V.unit(V.add(V.add(g, [1, 0, 0], bulge ? a * 0.5 : 0), [0, 1, 0], bulge ? b * 0.5 : 0));
        A.position.push(...p);
        A.normal.push(...q);
        A.aInfo.push(...info);
        A.aFace.push(a, b);
        A.skinIndex.push(B.head, 0, 0, 0);
        A.skinWeight.push(1, 0, 0, 0);
        n++;
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const q = s + j * (nu + 1) + i,
          r = q + nu + 1;
        idx.push(q, q + 1, r, q + 1, r + 1, r);
      }
  };
  // eyes stay round on a long or a wide head, the mouth goes half the way with it
  for (const s of [1, -1]) put(s * eyeX(f), 0.936, 0.04 / sx ** 0.75, 0.052 / sy ** 0.75, -1.55, 1.55, -1.4, 2.4, 14, 18, [0, s, 0], 0.006);
  put(0, 0.858 - mouthDown(K), (0.056 * by(val(f, 'mouthWide'), 0.6, 0.38)) / sx ** 0.5, 0.056 / sy ** 0.5, -1, 1, -1, 0.8, 18, 12, [1, 0, 0], 0);
  pushParts(A, pushOf(f));
  const g = new THREE.BufferGeometry();
  for (const [k, v] of Object.entries(A)) {
    const m = v.length / n;
    g.setAttribute(k, k === 'skinIndex' ? new THREE.Uint16BufferAttribute(v, m) : new THREE.Float32BufferAttribute(v, m));
  }
  g.setIndex(idx);
  return g;
}

// ------------------------------------------------------------------ all pieces of one head
/** { parts, sheets }: skin, nose, ears and beard as finished shapes, and the sheets of the face (a new geometry, the caller throws it away). */
export function headOf(K) {
  const f = K.f || NONE,
    push = pushOf(f),
    pk = [val(f, 'jaw'), val(f, 'chin'), val(f, 'cheek')].join(),
    ear = COVERED[K.hair] && COVERED[K.hair].includes(K.len) ? Math.min(0, val(f, 'ears')) : val(f, 'ears'),
    nose = [grown(K), ...NUMBERS.filter((n) => n.startsWith('nose')).map((n) => val(f, n))].join();
  const down = Math.round(mouthDown(K) * 1000) / 1000;
  return {
    parts: [
      keep('skull' + pk, () => pushed(skullPart(), push)),
      keep('nose' + nose + pk + deep(K), () => pushed(nosePart(K), push)),
      keep('ears' + ear, () => earsPart(ear)),
      K.beard > 1 ? keep('beard' + K.beard + pk + down, () => pushed(lower(beardPart(K.beard), down), push)) : null,
    ].filter(Boolean),
    sheets: sheets(K),
  };
}
/** Hair goes a little with a wide jaw and full cheeks, so that no cheek comes through it. */
export function hairOver(part, K) {
  const push = pushOf(K.f),
    vol = K.vol || 0;
  if (!push && !vol) return part;
  return keep(['hair', K.hair, K.len, K.top || 0, vol, val(K.f, 'jaw'), val(K.f, 'cheek')].join(), () => {
    const o = { ...part, position: part.position.slice() },
      P = o.position,
      jaw = Math.max(0, val(K.f, 'jaw')),
      cheek = Math.max(0, val(K.f, 'cheek'));
    for (let i = 0; i < P.length; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2];
      if (vol) {
        // fuller hair stands further from the head; flat hair lies close, but never under the skin
        const dy = y - 0.995,
          up = Math.max(dy, -0.1),
          l = Math.hypot(x, up, z + 0.012) || 1,
          skin = 0.207,
          more = Math.max(0, l - skin),
          to = vol > 0 ? l + vol * (0.022 * smooth((l - 0.18) / 0.05) + more * 0.6) : l + vol * more * 0.55,
          k = to / l;
        P[i] = x * k;
        P[i + 2] = (z + 0.012) * k - 0.012;
        P[i + 1] = dy > 0 ? 0.995 + dy * k : y;
      }
      if (jaw || cheek) {
        const q = smooth((0.975 - y) / 0.1) * smooth((y - 0.74) / 0.06) * smooth((z + 0.16) / 0.12);
        P[i] *= 1 + (0.15 * jaw + 0.11 * cheek) * q;
        P[i + 2] += 0.012 * cheek * q * smooth(z / 0.05);
      }
    }
    return o;
  }, hairs, 4);
}

// ------------------------------------------------------------------ glasses
const SHAPE = { 4: [0.064, 0.064, 1], 8: [0.066, 0.056, 0.5], 16: [0.075, 0.068, 0.72] };
/** How far in front the glasses sit, so that neither the bridge nor the inner edges sink into the nose. */
function sitsOn(K, x, y, h) {
  if (!own(K)) return 0.206;
  const N = noseHill(K);
  let z = 0.2075;
  for (const s of [-1, 0, 1]) for (const k of s ? [-0.7, -0.35, 0, 0.35] : [0.3]) z = Math.max(z, N.z(s * (x + Math.abs(k) * 0.012), y + k * h) + 0.006);
  return z;
}
/** kind: 4 round, 8 square, 16 large */
export function glassesPart(kind, K) {
  const f = K.f || NONE,
    [sx, sy] = headScale(K);
  return keep(['frame', kind, val(f, 'eyeGap'), val(f, 'wide'), val(f, 'long'), val(f, 'jaw'), val(f, 'cheek'), own(K) ? [grown(K), ...['Wide', 'Long', 'Big', 'Hump', 'Tip', 'Bend'].map((n) => val(f, 'nose' + n))] : ''].join(), () => {
    const P = new Parts(),
      X = eyeX(f),
      Y = 0.932,
      r = 0.0085,
      [w, h, p] = SHAPE[kind],
      rx = Math.min(w / sx ** 0.6, X - 0.011),
      ry = h / sy ** 0.6,
      Z = sitsOn(K, X - rx, Y, ry),
      out = 1 + 0.085 * Math.max(0, val(f, 'jaw')) + 0.05 * Math.max(0, val(f, 'cheek')), // round full cheeks
      one = (v) => Math.sign(v) * Math.abs(v) ** p,
      look = () => [1, 1, 1],
      bend = (x) => Z - Math.max(0, Math.abs(x) - 0.03) * 0.24 - Math.max(0, Math.abs(x) - 0.13) * 0.5,
      bar = (path, away) =>
        P.grid(
          6,
          7,
          lock(
            path,
            () => r * 0.8,
            () => r * 0.8,
            () => away,
          ),
          look,
          3,
          () => HEADW,
        );
    P.as('frame', () => {
      for (const s of [1, -1]) {
        P.grid(
          30,
          7,
          (u, v) => {
            const a = u * TAU,
              b = v * TAU,
              k = 1 + (Math.cos(b) * r) / rx,
              x = s * X + one(Math.cos(a)) * rx * k;
            return [x, Y + one(Math.sin(a)) * ry * k, bend(x) + Math.sin(b) * r];
          },
          look,
          3,
          () => HEADW,
        );
        bar(
          [
            [s * (X + rx), Y + 0.018, bend(X + rx)],
            [s * Math.max(0.187 * out, X + rx + 0.012), Y + 0.022, 0.12],
            [s * 0.212 * out, Y + 0.022, 0.03],
            [s * 0.214 * out, Y + 0.012, -0.03],
          ],
          [s, 0, 0.2],
        );
      }
      bar(
        [
          [-X + rx, Y + 0.012, bend(X - rx)],
          [0, Y + 0.022, Z + 0.004],
          [X - rx, Y + 0.012, bend(X - rx)],
        ],
        [0, 0, 1],
      );
    });
    return P.done();
  });
}

// ------------------------------------------------------------------ what the shaders have to know
const ROSE = new THREE.Color(0xc4545a);
/** e = the shape of the eyes (EYES), F and U = values of the face and of the doll. Also sets everything back to the doll of today. */
export function paintFace(K, e, F, U) {
  const f = K.f || NONE,
    big = clamp(e.size * by(val(f, 'eyeBig'), 0.26, 0.36), 0.5, 1.45),
    open = val(f, 'eyeOpen'),
    tall = e.y * by(open, 0.16, e.almond ? 0.18 : 0.36), // pointed eyes are narrow and slanting already
    wide = e.x * (open < 0 ? 1 - 0.07 * open : 1),
    top = 0.93 * tall * big,
    home = 1.43 + Math.max(0, top - 1.05) * 0.8,
    thick = by(val(f, 'browThick'), 1.7, 0.55),
    up = val(f, 'browUp'),
    arch = val(f, 'browArch');
  F.uForm.value.set(big, wide, tall, e.almond);
  F.uMore.value.set(e.tilt + (e.almond ? 0.16 : 0.4) * val(f, 'eyeTilt'), e.sleep, e.lash, e.star);
  // a low brow comes close to the eye, but never into it
  F.uBrows.value.set(up < 0 ? Math.max(0.3 * up, Math.min(0, top + 0.12 + 0.09 * thick - home)) : 0.34 * up, arch > 0 ? 0.55 * arch : 0.34 * arch, thick, 0.1 * val(f, 'eyeTilt'));
  F.uLips.value.set(K.skin).lerp(ROSE, 0.34);
  F.uFull.value = val(f, 'lips');
  const push = pushOf(f),
    [bx, by9] = push ? push([0.118, 0.876, 0.13]) : [0.118, 0.876];
  U.uCheek.value.set(bx, by9, own(K) ? 9 : 0.2, own(K) ? noseOf(K).y - 0.001 : 0.905);
  U.uTip.value = own(K) ? 1e-6 : 0.0005;
  U.uStub.value.set(K.beardC === undefined ? K.hairC : K.beardC);
  U.uStubble.value = K.beard === 1 ? 1 : K.beard > 3 ? 0.55 : 0;
}
export const beardColour = (K) => (K.beardC === undefined ? new THREE.Color(K.hairC).multiplyScalar(0.88).getHex() : K.beardC);

// ------------------------------------------------------------------ the same person as a little picture for a button (48 x 48)
/** Does the picture need more than the faces of today? */
export const newInPicture = (K) => own(K) || !!K.top || !!K.vol;
const css = (n) => '#' + n.toString(16).padStart(6, '0'),
  darker = (n, k) => '#' + new THREE.Color(n).multiplyScalar(k).getHexString(),
  r1 = (v) => Math.round(v * 10) / 10;
/** p = { behind, front (the hair), eye(x) (one eye at 17.5 or 30.5), frame: [colour, form(x)] or undefined, freckles, cheek(x) } */
export function pictureOf(K, p) {
  const f = K.f || NONE,
    [sx, sy] = headScale(K),
    skin = css(K.skin),
    line = darker(K.skin, 0.42),
    W = 15 * sx,
    H = sy,
    jaw = val(f, 'jaw'),
    chin = val(f, 'chin'),
    cheek = val(f, 'cheek'),
    ear = 2.7 * by(val(f, 'ears'), 0.6, 0.35),
    gap = 6.5 + 1.5 * val(f, 'eyeGap'),
    big = by(val(f, 'eyeBig'), 0.3, 0.32),
    pointed = K.eye === 'almond', // is narrow and slanting already
    tall = (pointed ? 1.3 : 1) * by(val(f, 'eyeOpen'), 0.12, pointed ? 0.16 : 0.34),
    tilt = pointed ? 4 * val(f, 'eyeTilt') - 9 : 11 * val(f, 'eyeTilt'), // as upright as those of the doll
    v = K.vol || 0,
    n = own(K) ? noseOf(K) : null,
    low = (41 - 28) * H + 28 + 1.6 * chin, // the end of the chin
    my = 34.5 + (n ? 1.2 * Math.max(0, n.size - 1) * 2 : 0),
    mw = 3.8 * by(val(f, 'mouthWide'), 0.6, 0.4),
    hairG = (s) => (s ? `<g transform="translate(24 26) scale(${r1(sx * (1 + 0.14 * v) * 10) / 10} ${r1(sy * (1 + 0.12 * v) * 10) / 10}) translate(-24 -26)">${s}</g>` : ''),
    eyes = [-1, 1]
      .map((s) => `<g transform="translate(${r1(24 + s * gap)} 28) rotate(${r1(-s * tilt)}) scale(${big.toFixed(2)} ${(big * tall).toFixed(2)}) translate(${-(24 + s * 6.5)} -28)">${p.eye(24 + s * 6.5)}</g>`)
      .join(''),
    brow = (s) => {
      const y = 22.6 - 1.5 * val(f, 'browUp') - (big - 1) * 3,
        a = 1.5 + 1.6 * val(f, 'browArch'),
        x = 24 + s * gap;
      return `<path d="M${r1(x - s * 2.8)} ${r1(y + 0.5)}q${s * 3} ${r1(-a)} ${s * 6} ${r1(0.3 - 0.44 * val(f, 'eyeTilt'))}" stroke="${css(K.brow)}" stroke-width="${r1(1.2 * by(val(f, 'browThick'), 1.1, 0.4))}"/>`;
    };
  let s = hairG(p.behind);
  s += `<path d="M13 47c1-6 5-8 11-8s10 2 11 8z" fill="${css(K.suit)}"/>`;
  s += [-1, 1].map((q) => `<ellipse cx="${r1(24 + q * W)}" cy="28" rx="${r1(ear)}" ry="${r1(ear * 1.15)}" fill="${skin}"/>`).join('');
  const jx = 8 * sx * (1 + 0.42 * jaw),
    cy = 28 + (low - 28) * (0.55 + 0.1 * jaw),
    bulge = 1.4 * cheek;
  const face = `M${r1(24 - W)} 26C${r1(24 - W)} ${r1(28 - 11 * H)} ${r1(24 - 8 * sx)} ${r1(28 - 15 * H)} 24 ${r1(28 - 15 * H)}S${r1(24 + W)} ${r1(28 - 11 * H)} ${r1(24 + W)} 26C${r1(24 + W + bulge)} ${r1(cy)} ${r1(24 + jx)} ${r1(low)} 24 ${r1(low)}S${r1(24 - W - bulge)} ${r1(cy)} ${r1(24 - W)} 26z`;
  s += `<path d="${face}" fill="${skin}"/>`;
  s += p.cheek(24 - 10.5 * sx) + p.cheek(24 + 10.5 * sx);
  const hairy = css(beardColour(K)),
    edge = `M${r1(24 - W * 0.97)} 28C${r1(24 - W - bulge)} ${r1(cy + 0.5)} ${r1(24 - jx)} ${r1(low + 0.6)}`,
    back = `C${r1(24 + jx)} ${r1(low + 0.6)} ${r1(24 + W + bulge)} ${r1(cy + 0.5)} ${r1(24 + W * 0.97)} 28C${r1(24 + W * 0.75)} ${r1(my - 1)} ${r1(24 + mw + 3)} ${r1(my - 1)} ${r1(24 + mw + 1)} ${r1(my + 0.5)}Q24 ${r1(my + 5)} ${r1(24 - mw - 1)} ${r1(my + 0.5)}C${r1(24 - mw - 3)} ${r1(my - 1)} ${r1(24 - W * 0.75)} ${r1(my - 1)} ${r1(24 - W * 0.97)} 28z`;
  if (K.beard === 1) s += `<path d="${edge} 24 ${r1(low + 0.2)}${back}" fill="${hairy}" opacity=".34"/>`;
  if (K.beard > 3) s += `<path d="${edge} ${K.beard === 5 ? `24 ${r1(low + 6.5)}` : `24 ${r1(low + 1.4)}`}${back}" fill="${hairy}"/>`;
  if (K.beard === 3) s += `<path d="M20.500 ${r1(my + 3.4)}q3.500-1.400 7 0q-.6 ${r1(low - my)}-3.500 ${r1(low - my + 1)}q-2.900-1-3.500-${r1(low - my + 1)}z" fill="${hairy}"/>`;
  s += brow(-1) + brow(1) + eyes;
  if (n) {
    // the nose: a soft shape with its lower edge drawn, and the bridge where there is much of it
    const nw = r1((n.rx / 0.0185) * 1.9),
      ny = r1(31.6 + (0.906 - n.y) * 60 - 0.6 * Math.max(0, n.size - 1)),
      hump = val(f, 'noseHump'),
      bend = val(f, 'noseBend'),
      up = val(f, 'noseTip');
    s += `<ellipse cx="${r1(24 + bend * 0.5)}" cy="${ny}" rx="${nw}" ry="${r1(1.5 * n.size)}" fill="${css(K.blush)}" opacity=".32"/>`;
    s += `<path d="M${r1(24 - nw + bend * 0.5)} ${r1(ny + 0.2 - up * 0.3)}q${r1(nw * 0.3)} ${r1(1.5 * n.size)} ${nw} ${r1(1.2 * n.size)}q${r1(nw * 0.7)} ${r1(0.3 * n.size)} ${nw} ${r1(-1.2 * n.size)}" stroke="${line}" stroke-width="${r1(0.85 + 0.25 * n.g)}" opacity=".62"/>`;
    if (n.size > 1.12 || hump || bend)
      s += `<path d="M${r1(22.7)} 25.400Q${r1(22.4 - 1.5 * Math.abs(hump) + bend * 2.6)} ${r1(27.6)} ${r1(22.9 + bend)} ${r1(ny - 1.3)}" stroke="${line}" stroke-width=".9" opacity=".42"/>`;
  }
  const full = val(f, 'lips');
  if (full > 0) s += `<path d="M${r1(24 - mw)} ${r1(my)}q${r1(mw * 0.6)} ${r1(0.4 - full * 1.6)} ${r1(mw)} ${r1(1.1 - full * 0.9)}q${r1(mw * 0.4)} ${r1(-full * 0.9)} ${r1(mw)} ${r1(-1.1 + full * 0.9)}q${r1(-mw)} ${r1(3 + full * 3.4)} ${r1(-2 * mw)} 0z" fill="#${new THREE.Color(K.skin).lerp(ROSE, 0.3).getHexString()}"/>`;
  s += `<path d="M${r1(24 - mw)} ${r1(my)}q${r1(mw)} 3.400 ${r1(2 * mw)} 0" stroke="#${new THREE.Color(K.skin).multiplyScalar(0.4).lerp(new THREE.Color(0x8a2a28), 0.55).getHexString()}" stroke-width="${r1(1.5 + 0.5 * Math.min(0, full))}"/>`;
  if (K.beard > 1) {
    const mr = K.beard === 2 ? 6.4 : 5.2,
      t = my - 1.7;
    s += `<path d="M24 ${r1(t - 0.8)}q-3.500-1.600-${mr} 2.400q3 .900 ${mr}-.2q${r1(mr - 3)} 1.100 ${mr} .2q-2.900-4-${mr}-2.400z" fill="${hairy}"/>`;
  }
  s += p.freckles;
  if (p.frame) s += `<g stroke="${p.frame[0]}" stroke-width="1.700">${p.frame[1](r1(24 - gap))}${p.frame[1](r1(24 + gap))}<path d="M${r1(29 - gap)} 27.500q${r1(gap - 5)}-1 ${r1(2 * gap - 10)} 0M${r1(24 - W)} 26.500l${r1(Math.max(0.5, W - gap - 5))} .800M${r1(24 + W)} 26.500l${r1(-Math.max(0.5, W - gap - 5))} .800"/></g>`;
  // how the hair lies: a fringe is drawn over the forehead, more forehead over the hair
  const hair = css(K.hairC),
    t = K.top,
    side = t === 2 ? 1 : -1;
  let top = '';
  if (K.hair !== 'fuzz' || K.len) {
    if (t === 1) top = `<path d="M11 21C12 12 18 9.500 24 9.500S36 12 37 21q-1.500 1-3 0-2 1.300-4 .2-2 1.200-4 .1-2 1.200-4 0-2 1.100-4 0-2 1-4-.300-1.500 1-3 0z" fill="${hair}"/>`;
    if (t === 2 || t === 3) top = `<path d="M${24 + side * 5} 8l${side * 0.8} 7" stroke="${skin}" stroke-width="1.300"/>`;
    if (t === 4) top = `<path d="M14.500 21C15 15.500 19 13 24 13s9 2.500 9.500 8z" fill="${skin}"/><path d="M18 13q1.500-3 4-4.500M23 12.300q1-2.500 3-4M28 13q.500-2 2-3.500" stroke="${darker(K.hairC, 0.6)}" stroke-width="1" opacity=".55"/>`;
    if (t === 5) top = `<path d="M13.500 21C13 13 16.500 10.500 19 11.500q5-2 10 0c2.500-1 6 1.500 5.500 9.500z" fill="${skin}"/>`;
  }
  return s + hairG(p.front + top);
}
