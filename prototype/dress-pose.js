// How a child of the dress-up stage moves. A pose is a list of numbers worked out from time; when something changes, the difference to
// what was last shown is faded out, so nothing ever snaps. Feet are placed on the ground and the legs follow them.
import * as THREE from 'three';
import { DOLL as D, clamp, lerp, smooth, rand } from './dress-body.js';

const TAU = Math.PI * 2,
  PI = Math.PI,
  bell = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(PI * t));
const smoother = (t) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// arms: Lo = out from hanging (0) to straight up (PI), Lf = swing to the front, Lb = bend of the elbow, Lt = where the hand goes (0 front, 1 up and in)
const CH = [
  'bx',
  'by',
  'bz',
  'hrx',
  'hry',
  'hrz',
  'crx',
  'cry',
  'crz',
  'hx',
  'hy',
  'hz',
  'Lo',
  'Lf',
  'Lb',
  'Lt',
  'Ro',
  'Rf',
  'Rb',
  'Rt',
  'lx',
  'ly',
  'lz',
  'lp',
  'lw',
  'rx',
  'ry',
  'rz',
  'rp',
  'rw',
  'lidL',
  'lidR',
  'joy',
  'wide',
  'open',
  'smile',
  'round',
  'brow',
  'spin',
  'fly',
  'up',
];
const C = Object.fromEntries(CH.map((n, i) => [n, i])),
  N = CH.length;
export const ACTS = { wave: 1.9, joy: 1.35, wow: 1.2, giggle: 1.2, bow: 2.3, twirl: 2.5, pose: 2.6, admire: 2.6, clap: 1.5, wand: 2.0, fly: 6.2, flap: 2.6, sway: 4.2 };
const REST_OUT = Math.acos(-D.armDir[1]); // how far the arms are out in the rest pose
const Z = new THREE.Vector3(),
  Z2 = new THREE.Vector3(),
  Z3 = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  E = new THREE.Euler(0, 0, 0, 'YXZ'),
  M = new THREE.Matrix4();
const HIP = [D.legX, D.hip - 0.02],
  THIGH = Math.hypot(0.003, D.hip - 0.02 - D.knee),
  SHIN = D.knee - D.ankle;

class Loose {
  constructor(f, d) {
    this.x = 0;
    this.v = 0;
    this.k = (TAU * f) ** 2;
    this.c = 2 * d * TAU * f;
  }
  step(goal, h) {
    this.v += ((goal - this.x) * this.k - this.v * this.c) * h;
    this.x = clamp(this.x + this.v * h, -1.2, 1.2);
  }
}

export class Mover {
  constructor(body, { seed = 1, calm = false } = {}) {
    Object.assign(this, {
      body,
      calm,
      R: rand(seed * 7919 + 13),
      P: new Float32Array(N),
      shown: new Float32Array(N),
      off: new Float32Array(N),
      mixT: 1,
      mixD: 0.3,
      fresh: true,
      act: null,
      actT: 0,
      actLen: 1,
      mode: 'stand',
      yaw: 0,
      go: null,
      clear: 0.32,
      stride: 0,
      height: 0,
    });
    this.clock = this.R() * 20;
    this.blinkAt = 1 + this.R() * 3;
    this.blinkT = 9;
    this.glT = 1;
    this.gx = this.gy = this.vx = this.vy = this.sx = this.sy = this.glx = this.gly = 0;
    this.target = null;
    this.tilt = this.tiltGoal = 0;
    this.loose = { hx: new Loose(2.1, 0.22), hz: new Loose(2.3, 0.22) };
    this.last = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.lastYaw = 0;
    this.yawRate = 0;
    this.held = [null, null];
    this.root = body.root;
  }
  blend(d) {
    this.mixD = this.mixGo ? Math.max(this.mixD, d) : d;
    this.mixGo = true;
  }
  play(a, len) {
    if (!ACTS[a]) return;
    this.act = a;
    this.small = false;
    this.actT = 0;
    this.actLen = len || ACTS[a];
    this.blend(a === 'giggle' ? 0.15 : 0.28);
  }
  /** Something small of their own: a tap may always interrupt it. */
  idle(a) {
    this.play(a);
    this.small = true;
  }
  get busy() {
    return !!((this.act && !this.small) || this.go);
  }
  /** 'draw' stands quite still with the arms out, 'stand' is alive, 'show' is on the stage. */
  setMode(m) {
    if (m !== this.mode) {
      this.mode = m;
      if (m === 'draw') this.act = null;
      this.blend(0.45);
    }
  }
  lookAt(v) {
    this.target = v ? (this.tv || (this.tv = new THREE.Vector3())).copy(v) : null;
  }
  walkTo(x, z, face = 0, speed = 0.62) {
    const g = this.root.position,
      dx = x - g.x,
      dz = z - g.z,
      L = Math.hypot(dx, dz);
    if (L < 0.02) {
      this.yaw = face;
      return;
    }
    this.go = {
      x0: g.x,
      z0: g.z,
      dx: dx / L,
      dz: dz / L,
      L,
      t: 0,
      d: 0,
      dir: Math.atan2(dx, dz),
      y0: this.yaw,
      face,
      speed: speed * this.root.scale.x,
      n: Math.max(2, Math.round(L / (0.21 * this.root.scale.x))),
    };
    this.blend(0.22);
  }
  stop() {
    this.go = this.arrived = null;
    this.act = null;
    this.blend(0.3);
  }

  feet(P, w = D.legX + 0.006) {
    P[C.lx] = w;
    P[C.rx] = -w;
    P[C.ly] = P[C.ry] = P[C.lz] = P[C.rz] = P[C.lp] = P[C.rp] = 0;
    P[C.lw] = 0.16;
    P[C.rw] = -0.16;
  }

  step(dt) {
    dt = Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0;
    this.clock += dt;
    const P = this.P,
      T = this.clock,
      br = Math.sin(T * 2.05);
    this.look(dt);
    P.fill(0);
    this.feet(P);
    const rest = Math.max(0.3, this.clear);
    P[C.smile] = 1;
    P[C.Lo] = P[C.Ro] = rest + br * 0.012;
    P[C.Lb] = P[C.Rb] = 0.28;
    P[C.Lt] = P[C.Rt] = 0.05;
    P[C.by] = -0.006 + br * 0.0025;
    P[C.crx] = br * 0.012;
    if (this.mode === 'draw') {
      P[C.Lo] = P[C.Ro] = REST_OUT;
      P[C.Lb] = P[C.Rb] = 0;
      P[C.by] = 0;
      P[C.crx] = 0;
      P[C.hy] = this.gx * 0.25;
      P[C.hx] = this.gy * 0.2;
      P[C.lw] = P[C.rw] = 0;
    } else {
      const sw = Math.sin(T * 0.8),
        s2 = Math.sin(T * 0.8 + 0.5);
      P[C.bx] = sw * 0.012;
      P[C.hrz] = -sw * 0.03;
      P[C.crz] = sw * 0.035;
      P[C.hz] = this.tilt + s2 * 0.02;
      P[C.hry] = Math.sin(T * 0.47) * 0.05;
      P[C.Lf] = 0.08 + sw * 0.04;
      P[C.Rf] = 0.08 - sw * 0.04;
      P[C.hy] = this.gx * 0.8;
      P[C.hx] = this.gy * 0.75 + br * 0.008;
      P[C.cry] = this.gx * 0.14;
    }
    if (this.go) this.walk(dt, P);
    else {
      P[C.spin] = this.yaw;
    }
    if (this.act) {
      this.actT += dt;
      const f = this.actT / this.actLen;
      if (f >= 1) {
        this.act = null;
        this.height = 0;
        this.blend(0.4);
        this.shown[C.spin] = wrap(this.shown[C.spin]);
      } else this[this.act](P, clamp(f), this.actT);
    }
    this.hold(P);
    const k = this.blinkT < 0.15 ? Math.sin((PI * this.blinkT) / 0.15) : 0;
    P[C.lidL] = Math.max(P[C.lidL], k);
    P[C.lidR] = Math.max(P[C.lidR], k);
    if (this.mirror) this.copy(P);
    const S = this.shown,
      O = this.off;
    if (this.fresh) {
      O.fill(0);
      this.mixT = 1;
      this.mixGo = false;
      this.fresh = false;
    }
    if (this.mixGo) {
      for (let i = 0; i < N; i++) O[i] = S[i] - P[i];
      O[C.spin] = wrap(O[C.spin]);
      O[C.lidL] = O[C.lidR] = 0;
      this.mixT = 0;
      this.mixGo = false;
    }
    this.mixT = Math.min(1, this.mixT + dt / this.mixD);
    const m = 1 - smoother(this.mixT);
    for (let i = 0; i < N; i++) {
      const v = P[i] + O[i] * m;
      S[i] = Number.isFinite(v) ? v : 0;
    }
    this.apply(S, dt);
  }
  /** The face and the head do what the child before the camera does: mirror = { x, y, roll, yaw, ... } as in face.js. */
  copy(P) {
    const m = this.mirror;
    P[C.bx] = m.x * 0.1;
    P[C.crz] = -m.roll * 0.3;
    P[C.cry] = m.yaw * 0.25;
    P[C.hz] = clamp(-m.roll * 0.75, -0.55, 0.55);
    P[C.hy] = clamp(m.yaw * 0.85, -0.8, 0.8);
    // a face that was measured has a profile worth seeing: while the child looks straight ahead the head turns a little by itself
    if (this.body.K.f && !this.calm) P[C.hy] += Math.sin(this.clock * 0.9) * 0.3 * (1 - smooth(Math.abs(m.yaw) / 0.35)) * (1 - 0.7 * clamp(m.open + m.pucker));
    P[C.hx] = clamp(m.pitch * 0.8, -0.45, 0.45);
    P[C.lidR] = smooth((m.blinkL - 0.35) / 0.4);
    P[C.lidL] = smooth((m.blinkR - 0.35) / 0.4);
    P[C.open] = clamp(m.open * 1.25);
    P[C.round] = smooth((m.pucker - 0.3) / 0.4);
    P[C.smile] = lerp(0.35, 1.45, clamp(m.smile * 1.3));
    P[C.brow] = clamp(m.brow, -0.6, 1);
    P[C.wide] = clamp(m.brow * 0.8 - 0.2);
    P[C.joy] = 0;
    this.sx *= 0.3; // the eyes look into the glass
    this.sy *= 0.3;
  }
  look(dt) {
    let yaw = 0,
      pitch = 0;
    const g = this.root;
    if (this.target) {
      Z.copy(this.target);
      g.updateWorldMatrix(true, false);
      g.worldToLocal(Z);
      yaw = clamp(wrap(Math.atan2(Z.x, Math.max(Z.z, -0.5) + 0.3) - this.yaw), -0.8, 0.8);
      pitch = clamp(-Math.atan2(Z.y - 0.95, Math.hypot(Z.x, Z.z) + 0.25), -0.5, 0.5);
    } else {
      this.glT -= dt;
      if (this.glT <= 0) {
        this.glT = 1.2 + this.R() * 2.6;
        const home = this.R() < 0.55;
        this.glx = home ? 0 : (this.R() * 2 - 1) * 0.5;
        this.gly = home ? 0 : this.R() * 0.35 - 0.2;
        this.tiltGoal = this.R() < 0.4 ? (this.R() * 2 - 1) * 0.13 : 0;
      }
      yaw = this.glx;
      pitch = this.gly;
    }
    const h = Math.min(dt, 0.05) / 2;
    for (let i = 0; i < 2; i++) {
      this.vx += ((yaw - this.gx) * 46 - this.vx * 12.5) * h;
      this.gx += this.vx * h;
      this.vy += ((pitch - this.gy) * 46 - this.vy * 12.5) * h;
      this.gy += this.vy * h;
    }
    const k = 1 - Math.exp(-dt * 16);
    this.sx += (clamp((yaw - this.gx) * 1.6 + yaw * 0.5, -1, 1) - this.sx) * k;
    this.sy += (clamp(-(pitch - this.gy) * 1.8 - pitch * 0.7, -1, 1) - this.sy) * k;
    this.tilt += (this.tiltGoal - this.tilt) * (1 - Math.exp(-dt * 3));
    this.blinkAt -= dt;
    if (this.blinkAt <= 0) {
      this.blinkT = 0;
      this.blinkAt = this.R() < 0.18 ? 0.26 : 2.4 + this.R() * 3.4;
    }
    this.blinkT += dt;
  }
  /** Goes after a finger that keeps moving. Call it as often as you like; without a new place it arrives and turns to the front. */
  follow(x, z) {
    if (!this.go || !this.go.after) {
      this.act = null;
      this.arrived = null;
      this.go = { after: 1, t: 0, q: 0, v: 0, life: 0 };
      this.blend(0.2);
    }
    this.go.x = x;
    this.go.z = z;
    this.go.still = 0;
  }
  after(dt, P) {
    const w = this.go,
      g = this.root.position,
      s = this.root.scale.x,
      dx = w.x - g.x,
      dz = w.z - g.z,
      L = Math.hypot(dx, dz);
    w.t += dt;
    w.v = lerp(w.v, Math.min(1.9 * s, L * 5), 1 - Math.exp(-dt * 9));
    const d = Math.min(L, w.v * dt);
    if (L > 1e-4) {
      g.x += (dx / L) * d;
      g.z += (dz / L) * d;
    }
    const st = 0.21;
    w.q += d / (st * s);
    w.life = lerp(w.life, clamp(w.v / 0.35), 1 - Math.exp(-dt * 10));
    const to = w.v > 0.12 ? Math.atan2(dx, dz) : 0;
    this.yaw += wrap(to - this.yaw) * (1 - Math.exp(-dt * (w.v > 0.12 ? 11 : 6)));
    P[C.spin] = this.yaw;
    this.legs(P, w.q, w.life, st);
    w.still = L < 0.02 ? w.still + dt : 0;
    if (w.still > 0.6) {
      this.yaw = 0;
      this.go = null;
      this.blend(0.3);
    }
  }
  walk(dt, P) {
    if (this.go.after) return this.after(dt, P);
    const w = this.go,
      g = this.root,
      s = g.scale.x;
    w.t += dt;
    const T = w.L / w.speed + 0.5,
      f = clamp(w.t / T),
      ease = f < 0.15 ? (f * f) / 0.3 : f > 0.85 ? 1 - 0.075 - (1 - f) ** 2 / 0.3 + 0.0 : f - 0.075,
      d = w.L * clamp(ease / 0.85);
    w.d = d;
    g.position.x = w.x0 + w.dx * d;
    g.position.z = w.z0 + w.dz * d;
    const turn = smooth(w.t / 0.45),
      back = smooth((f - 0.86) / 0.14);
    this.yaw = lerp(w.y0 + wrap(w.dir - w.y0) * turn, w.dir + wrap(w.face - w.dir), back);
    P[C.spin] = this.yaw;
    const q = (d / w.L) * w.n,
      life = Math.min(1, w.t / 0.3, (T - w.t) / 0.3),
      st = w.L / w.n / s;
    this.legs(P, q, life, st);
    if (w.t >= T) {
      g.position.set(w.x0 + w.dx * w.L, g.position.y, w.z0 + w.dz * w.L);
      this.yaw = wrap(w.face);
      P[C.spin] = this.yaw;
      this.go = null;
      this.blend(0.3);
      if (this.arrived) this.arrived();
    }
  }
  legs(P, q, life, st) {
    for (const [i, x, y, z, p, side] of [
      [0, C.lx, C.ly, C.lz, C.lp, 1],
      [1, C.rx, C.ry, C.rz, C.rp, -1],
    ]) {
      const u = (((q + i) % 2) + 2) % 2,
        sw = u < 1 ? u : 0,
        pos = u < 1 ? lerp(-st, st, smooth(u)) : lerp(st, -st, u - 1);
      P[z] = pos * life;
      P[y] = u < 1 ? Math.sin(PI * sw) * 0.062 * life : 0;
      P[p] = u < 1 ? Math.sin(PI * sw) * lerp(0.7, -0.35, sw) * life : 0;
      P[x] = side * D.legX * 0.86;
    }
    const c = Math.cos(PI * q),
      b = Math.abs(Math.sin(PI * q));
    P[C.by] += (b * 0.024 - 0.02) * life;
    P[C.Lf] = 0.06 + c * 0.5 * life * (this.clear > 0.55 ? 0.5 : 1);
    P[C.Rf] = 0.06 - c * 0.5 * life * (this.clear > 0.55 ? 0.5 : 1);
    P[C.Lb] = P[C.Rb] = 0.5;
    P[C.hrz] = Math.sin(PI * q) * 0.05 * life;
    P[C.crz] = -Math.sin(PI * q) * 0.04 * life;
    P[C.hry] = c * 0.1 * life;
    P[C.cry] -= c * 0.16 * life;
    P[C.hy] = this.gx * 0.35 * life + P[C.hy] * (1 - life);
    P[C.hx] -= 0.03;
    P[C.smile] = 1.1;
    P[C.open] = 0.12;
  }
  // ---- what the children do. f runs from 0 to 1
  wave(P, f, t) {
    const k = smooth(f / 0.16) * smooth((1 - f) / 0.18),
      w = Math.sin(t * 10);
    P[C.Lo] = lerp(P[C.Lo], 1.95, k);
    P[C.Lb] = lerp(P[C.Lb], 0.7 + w * 0.34, k);
    P[C.Lt] = lerp(P[C.Lt], 1, k);
    P[C.hz] += 0.12 * k;
    P[C.crz] -= 0.05 * k;
    P[C.open] = 0.5 * k;
    P[C.joy] = smooth((f - 0.25) / 0.1) * smooth((0.8 - f) / 0.1);
    P[C.brow] = 0.6 * k;
  }
  sway(P, f, t) {
    // from one foot to the other, as to a tune
    const k = smooth(f / 0.15) * smooth((1 - f) / 0.15),
      a = t * 3.6,
      s = Math.sin(a),
      l = Math.max(0, s),
      r = Math.max(0, -s);
    P[C.bx] += s * 0.03 * k;
    P[C.by] -= 0.012 * k * Math.abs(s);
    P[C.hrz] -= s * 0.07 * k;
    P[C.crz] += s * 0.1 * k;
    P[C.hz] += s * 0.1 * k;
    P[C.cry] += Math.sin(a + 0.6) * 0.16 * k;
    P[C.lp] = r * 0.45 * k;
    P[C.rp] = l * 0.45 * k;
    P[C.Lo] += (0.1 + 0.1 * s) * k;
    P[C.Ro] += (0.1 - 0.1 * s) * k;
    P[C.Lf] += s * 0.22 * k;
    P[C.Rf] -= s * 0.22 * k;
    P[C.smile] = 1.2;
  }
  joy(P, f) {
    const j = f * 2,
      u = j % 1,
      air = j < 2 ? 4 * u * (1 - u) : 0,
      k = smooth(f / 0.12) * smooth((1 - f) / 0.2);
    if (!this.calm) {
      P[C.up] = air * 0.13 * k;
      P[C.by] -= (1 - air) * 0.035 * k;
    }
    P[C.lp] = P[C.rp] = 0.5 * air * k;
    P[C.Lo] = P[C.Ro] = lerp(P[C.Lo], 2.12, k);
    P[C.Lb] = P[C.Rb] = lerp(0.3, 0.4, k);
    P[C.Lt] = P[C.Rt] = 1;
    P[C.joy] = k;
    P[C.open] = 0.8 * k;
    P[C.brow] = k;
  }
  wow(P, f) {
    const k = smooth(f / 0.14) * smooth((1 - f) / 0.25);
    P[C.wide] = k;
    P[C.brow] = k;
    P[C.open] = 0.75 * k;
    P[C.round] = k;
    P[C.Lo] = P[C.Ro] = lerp(P[C.Lo], 0.75, k);
    P[C.Lb] = P[C.Rb] = lerp(0.3, 1.9, k);
    P[C.Lt] = P[C.Rt] = lerp(0, 0.75, k);
    P[C.hx] -= 0.1 * k;
    P[C.crx] -= 0.06 * k;
  }
  giggle(P, f, t) {
    const k = smooth(f / 0.12) * smooth((1 - f) / 0.3),
      w = Math.sin(t * 19);
    P[C.joy] = k;
    P[C.open] = (0.45 + w * 0.12) * k;
    P[C.by] += (w * 0.006 - 0.01) * k;
    P[C.hz] += Math.sin(t * 7) * 0.09 * k;
    P[C.hx] += 0.07 * k;
    P[C.Lb] = lerp(P[C.Lb], 1.75, k);
    P[C.Lt] = 0.45 * k;
    P[C.Lf] += 0.45 * k;
    P[C.Lo] = lerp(P[C.Lo], Math.max(0.45, this.clear), k);
  }
  clap(P, f, t) {
    const k = smooth(f / 0.14) * smooth((1 - f) / 0.2),
      w = 0.5 + 0.5 * Math.sin(t * 17);
    P[C.Lo] = P[C.Ro] = lerp(P[C.Lo], 0.62 + w * 0.18, k);
    P[C.Lf] = P[C.Rf] = lerp(P[C.Lf], 1.0, k);
    P[C.Lb] = P[C.Rb] = lerp(P[C.Lb], 1.25, k);
    P[C.Lt] = P[C.Rt] = lerp(0, 0.42, k);
    P[C.joy] = k * 0.9;
    P[C.open] = 0.55 * k;
    P[C.by] += (w - 0.5) * 0.012 * k;
    P[C.hz] += Math.sin(t * 8) * 0.05 * k;
  }
  bow(P, f) {
    const k = smooth(f / 0.3) * smooth((1 - f) / 0.3);
    P[C.crx] += 0.5 * k;
    P[C.hrx] += 0.24 * k;
    P[C.hx] += 0.3 * k;
    P[C.bz] -= 0.05 * k;
    P[C.by] -= 0.015 * k;
    P[C.rz] = -0.06 * k;
    P[C.rp] = 0.3 * k;
    P[C.Lo] = lerp(P[C.Lo], 1.25, k);
    P[C.Ro] = lerp(P[C.Ro], Math.max(0.55, this.clear), k);
    P[C.Rb] = lerp(0.3, 1.9, k);
    P[C.Rf] = 0.5 * k;
    P[C.Rt] = 0.35 * k;
    P[C.lidL] = P[C.lidR] = 0.75 * smooth((k - 0.4) / 0.4);
    P[C.smile] = 1.2;
  }
  twirl(P, f) {
    const turns = this.calm ? 0 : 2,
      k = smooth(f / 0.12) * smooth((1 - f) / 0.16),
      u = smoother(clamp((f - 0.1) / 0.74));
    P[C.spin] = this.yaw + u * turns * TAU;
    const q = clamp((f - 0.1) / 0.74);
    P[C.by] -= 0.025 * (bell(f / 0.2) + bell((f - 0.82) / 0.18));
    P[C.up] = this.calm ? 0 : 0.03 * bell(q);
    P[C.lp] = P[C.rp] = 0.55 * bell(q);
    P[C.rx] = lerp(P[C.rx], -0.045, k);
    P[C.lx] = lerp(P[C.lx], 0.045, k);
    P[C.Lo] = P[C.Ro] = lerp(P[C.Lo], 1.5, k);
    P[C.Lb] = P[C.Rb] = lerp(0.3, 0.22, k);
    P[C.Lt] = P[C.Rt] = 0.8;
    P[C.hx] -= 0.07 * k;
    P[C.joy] = k * smooth((f - 0.15) / 0.1);
    P[C.open] = 0.5 * k;
    P[C.hy] = 0;
    if (this.calm) {
      P[C.crz] += Math.sin(f * TAU * 1.5) * 0.12 * k;
      P[C.hrz] -= Math.sin(f * TAU * 1.5) * 0.08 * k;
    }
  }
  pose(P, f) {
    const k = smooth(f / 0.13) * smooth((1 - f) / 0.2),
      over = 1 + 0.12 * bell((f - 0.08) / 0.16);
    P[C.lx] = lerp(P[C.lx], 0.135, k);
    P[C.rx] = lerp(P[C.rx], -0.135, k);
    P[C.lw] = lerp(P[C.lw], 0.45, k);
    P[C.rw] = lerp(P[C.rw], -0.45, k);
    P[C.by] -= 0.024 * k;
    const sh = this.held[1] === 'shield' || this.held[0] === 'shield';
    P[C.Ro] = lerp(P[C.Ro], this.held[0] ? 0.8 : Math.max(0.85, this.clear), k);
    P[C.Rb] = lerp(0.3, this.held[0] ? 1.2 : 1.75, k);
    P[C.Rt] = lerp(0.05, this.held[0] ? 0.1 : 0.5, k);
    P[C.Rf] = (this.held[0] ? 0.5 : -0.25) * k;
    P[C.Lo] = lerp(P[C.Lo], 2.2 * over, k);
    P[C.Lb] = lerp(0.3, 0.12, k);
    P[C.Lt] = 1;
    P[C.crx] -= 0.1 * k;
    P[C.hx] -= 0.05 * k;
    P[C.hy] = lerp(P[C.hy], sh ? 0.1 : 0.2, k);
    P[C.brow] = 0.5 * k;
    P[C.open] = 0.35 * k;
    P[C.smile] = 1.25;
  }
  admire(P, f) {
    const k = smooth(f / 0.15) * smooth((1 - f) / 0.18),
      s = Math.sin(f * TAU * 1.25);
    P[C.hx] += 0.34 * k * (0.6 + 0.4 * Math.abs(s));
    P[C.hy] = s * 0.55 * k;
    P[C.cry] = s * 0.42 * k;
    P[C.hry] = s * 0.28 * k;
    P[C.crz] += s * 0.05 * k;
    P[C.Lo] = P[C.Ro] = lerp(P[C.Lo], Math.max(0.8, this.clear + 0.1), k);
    P[C.Lb] = P[C.Rb] = lerp(0.3, 0.15, k);
    P[C.brow] = 0.7 * k;
    P[C.open] = 0.4 * k * smooth((f - 0.5) / 0.2);
    P[C.joy] = smooth((f - 0.62) / 0.1) * smooth((0.95 - f) / 0.1);
  }
  wand(P, f, t) {
    const k = smooth(f / 0.16) * smooth((1 - f) / 0.2),
      a = f * TAU * 1.6,
      r = this.held[1] ? 'L' : 'R';
    P[C[r + 'o']] = lerp(P[C[r + 'o']], 1.75 + 0.45 * Math.sin(a), k);
    P[C[r + 'f']] = lerp(P[C[r + 'f']], 0.65 + 0.35 * Math.cos(a), k);
    P[C[r + 'b']] = lerp(P[C[r + 'b']], 0.4, k);
    P[C[r + 't']] = 0.5;
    P[C.hy] = (r === 'L' ? 0.3 : -0.3) * k;
    P[C.hx] -= 0.1 * k;
    P[C.wide] = 0.5 * k;
    P[C.open] = 0.4 * k;
    P[C.brow] = 0.8 * k;
  }
  flap(P, f, t) {
    this.fly(P, f, t, 0.34);
  }
  fly(P, f, t, low = 0) {
    // with a cape: off the ground, once round the stage lying on the air, and down again. With wings: hover
    const k = smooth(f / 0.16) * smooth((1 - f) / 0.16),
      sw = Math.sin(t * 5);
    if (this.calm) {
      this.pose(P, f);
      return;
    }
    if (low) {
      P[C.up] = k * (0.24 + 0.03 * sw);
      P[C.Lo] = P[C.Ro] = lerp(P[C.Lo], 1.45 - 0.1 * sw, k);
      P[C.Lb] = P[C.Rb] = 0.25;
      P[C.Lt] = P[C.Rt] = 0.8;
      P[C.lp] = P[C.rp] = 0.9 * k;
      P[C.lz] = -0.03 * k;
      P[C.rz] = -0.09 * k;
      P[C.ry] = 0.05 * k;
    } else {
      const u = smoother(clamp((f - 0.1) / 0.8)),
        a = u * TAU,
        R = this.flyR || 0.75,
        s = this.root.scale.x;
      this.flight = [Math.sin(a) * R * 1.5, -(1 - Math.cos(a)) * R * 0.8];
      const lie = smooth((f - 0.06) / 0.14) * smooth((0.95 - f) / 0.14);
      P[C.up] = (k * (0.42 + 0.16 * Math.sin(a) ** 2 + 0.02 * sw)) / Math.max(0.5, s);
      const face = Math.atan2(Math.cos(a) * 1.5, -Math.sin(a) * 0.8);
      this.faceA = this.faceA === undefined || f < 0.02 ? 0 : this.faceA;
      const want = f < 0.9 ? face : 0;
      this.faceA += wrap(want - this.faceA) * 0.12;
      P[C.spin] = this.yaw + this.faceA * lie;
      P[C.fly] = lie;
      P[C.hrz] = 0.22 * Math.sin(a * 2) * lie;
      P[C.Lo] = lerp(P[C.Lo], 2.3, k);
      P[C.Lf] = 0.1;
      P[C.Lb] = lerp(0.3, 0.05, k);
      P[C.Lt] = 1;
      P[C.Ro] = lerp(P[C.Ro], 0.75, k);
      P[C.Rb] = lerp(0.3, 1.8, k);
      P[C.Rt] = 0.5;
      P[C.lz] = -0.05 * k;
      P[C.rz] = -0.1 * k;
      P[C.ry] = 0.06 * k;
      P[C.lp] = P[C.rp] = 1.0 * k;
      P[C.hx] -= 0.62 * lie;
    }
    P[C.open] = 0.6 * k;
    P[C.joy] = smooth((f - 0.3) / 0.08) * smooth((0.75 - f) / 0.08);
    P[C.brow] = 0.8 * k;
    P[C.smile] = 1.2;
  }
  hold(P) {
    // an arm that carries something keeps it in front of the body, not inside a skirt
    [
      ['R', this.held[0]],
      ['L', this.held[1]],
    ].forEach(([s, h]) => {
      if (!h || this.mode === 'draw') return;
      const free = this.act && this.act !== 'admire' && this.act !== 'giggle' && !(h === 'shield' && this.act === 'fly');
      if (free) return;
      P[C[s + 'o']] = Math.max(P[C[s + 'o']], h === 'shield' ? 0.62 : 0.72);
      P[C[s + 'f']] = h === 'shield' ? 0.55 : 0.3;
      P[C[s + 'b']] = h === 'shield' ? 1.15 : 0.8;
      P[C[s + 't']] = h === 'shield' ? 0.12 : 0.2;
    });
  }

  arm(P, s, bo, bf) {
    const L = s > 0,
      o = P[L ? C.Lo : C.Ro],
      f = P[L ? C.Lf : C.Rf],
      b = P[L ? C.Lb : C.Rb],
      t = P[L ? C.Lt : C.Rt];
    const y = -Math.cos(o),
      r = Math.sin(o);
    Z.set(s * r, y * Math.cos(f), -y * Math.sin(f));
    if (o > 1.2) Z.z = Math.sin(f) * 0.5 * Math.max(0, 1 - Math.abs(y));
    Z.normalize();
    Q.setFromUnitVectors(Z2.set(s * D.armDir[0], D.armDir[1], 0), Z);
    bo.quaternion.copy(Q);
    Z2.set(s * 0.22 * t, t * 1.15, 1 - t * 0.85);
    Z2.addScaledVector(Z, -Z2.dot(Z)).normalize();
    Z3.copy(Z).multiplyScalar(Math.cos(b)).addScaledVector(Z2, Math.sin(b)); // where the lower arm points
    Q2.copy(Q).invert();
    Z3.applyQuaternion(Q2);
    bf.quaternion.setFromUnitVectors(Z2.set(s * D.armDir[0], D.armDir[1], 0), Z3);
  }
  leg(P, s, up) {
    const b = this.body.bones,
      a = this.body.at,
      L = s > 0,
      x = P[L ? C.lx : C.rx],
      y = P[L ? C.ly : C.ry] + D.ankle,
      z = P[L ? C.lz : C.rz],
      p = P[L ? C.lp : C.rp],
      w = P[L ? C.lw : C.rw],
      thigh = b[a[L ? 'legL' : 'legR']],
      shin = b[a[L ? 'shinL' : 'shinR']],
      foot = b[a[L ? 'footL' : 'footR']],
      hips = b[a.hips];
    Z.set(x, y + Math.sin(Math.max(p, 0)) * 0.055 * (1 - P[C.fly]), z);
    Z.y += P[C.by] * P[C.fly];
    hips.updateMatrix();
    M.copy(hips.matrix).invert();
    Z.applyMatrix4(M); // the ankle as the hips see it
    if (P[C.fly] > 0) Z.lerp(Z2.set(s * HIP[0] * 0.8, D.ankle - D.hip + (L ? 0 : 0.06), L ? 0 : -0.07), P[C.fly]);
    Z.sub(thigh.position);
    const full = (THIGH + SHIN) * 0.9995,
      d = Math.min(Z.length(), full),
      dir = Z.normalize(),
      k = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1)),
      k2 = PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
    const rest = Z2.set(0, -1, 0);
    Q.setFromUnitVectors(rest, dir);
    Q2.setFromAxisAngle(Z3.set(1, 0, 0), -k);
    thigh.quaternion.copy(Q).multiply(Q2);
    shin.quaternion.setFromAxisAngle(Z3, k2);
    Q.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert();
    E.set(p, w, 0, 'YXZ');
    Q2.setFromEuler(E);
    if (P[C.fly] > 0) Q2.slerp(Q.clone().invert(), P[C.fly]);
    foot.quaternion.copy(Q).multiply(Q2);
    if (P[C.fly] > 0) {
      Q.setFromAxisAngle(Z3, 1.0);
      foot.quaternion.slerp(Q, P[C.fly]);
    }
  }
  apply(P, dt) {
    const b = this.body.bones,
      a = this.body.at,
      g = this.root,
      hips = b[a.hips],
      rest = hips.userData.rest,
      fl = this.act === 'fly' && this.flight && !this.calm ? this.flight : null;
    if (!this.home || !fl) this.home = this.home || new THREE.Vector3();
    if (fl) {
      if (!this.away) {
        this.home.copy(g.position);
        this.away = true;
      }
      g.position.x = this.home.x + fl[0];
      g.position.z = this.home.z + fl[1];
    } else if (this.away) {
      g.position.x = this.home.x;
      g.position.z = this.home.z;
      this.away = false;
      this.flight = null;
    }
    this.height = P[C.up];
    E.set(P[C.fly] * 1.25, P[C.spin], 0, 'YXZ');
    g.quaternion.setFromEuler(E);
    g.position.y = (this.ground || 0) + (P[C.up] + (P[C.fly] > 0 ? P[C.fly] * 0.22 : 0)) * g.scale.x;
    hips.position.set(rest.x + P[C.bx], rest.y + P[C.by], rest.z + P[C.bz]);
    E.set(P[C.hrx], P[C.hry], P[C.hrz], 'YXZ');
    hips.quaternion.setFromEuler(E);
    E.set(P[C.crx], P[C.cry], P[C.crz], 'YXZ');
    b[a.chest].quaternion.setFromEuler(E);
    E.set(P[C.hx], P[C.hy], P[C.hz], 'YXZ');
    b[a.head].quaternion.setFromEuler(E);
    this.arm(P, 1, b[a.armL], b[a.foreL]);
    this.arm(P, -1, b[a.armR], b[a.foreR]);
    this.leg(P, 1);
    this.leg(P, -1);
    // hair and everything loose lags behind
    const yaw = P[C.spin],
      rate = dt > 0 ? wrap(yaw - this.lastYaw) / dt : 0;
    this.yawRate += (clamp(rate, -14, 14) - this.yawRate) * (1 - Math.exp(-dt * 14));
    this.lastYaw = yaw;
    if (dt > 0) {
      Z.copy(g.position).sub(this.last).divideScalar(dt);
      if (Z.length() > 6) Z.setScalar(0);
      this.vel.lerp(Z, 1 - Math.exp(-dt * 12));
    }
    this.last.copy(g.position);
    const L = this.loose,
      h = Math.min(dt, 0.05) / 2,
      vy = this.vel.y;
    for (let i = 0; i < 2; i++) {
      L.hx.step(clamp(-P[C.hx] * 0.8 + vy * 0.22, -0.6, 0.6), h);
      L.hz.step(clamp(-(P[C.hz] + P[C.crz]) - P[C.hy] * 0.1, -0.6, 0.6), h);
    }
    const fan = clamp(Math.abs(this.yawRate) * 0.06, 0, 0.75);
    b[a.hairL].rotation.set(L.hx.x, 0, L.hz.x + fan);
    b[a.hairR].rotation.set(L.hx.x, 0, L.hz.x - fan);
    b[a.hairB].rotation.set(L.hx.x + fan * 0.8, 0, L.hz.x);
    const F = this.body.face;
    F.uEye.value.set(clamp(P[C.lidL]), clamp(P[C.lidR]), clamp(P[C.joy]), clamp(P[C.wide]));
    F.uLook.value.set(this.sx * (this.mode === 'draw' ? 0.6 : 1), this.sy);
    F.uMouth.value.set(clamp(P[C.open]), P[C.smile], clamp(P[C.round]), P[C.brow]);
  }
}
