// "This shall be a horse": the build of the fourteen animals and how a child's drawing is given it (data.want).
// The drawing stays: its colours, its line, its size, which way it looks, how high the head is, how fat it is. The animal gives what makes it one: legs with
// knees and the right feet, neck, head, ears, beak, tail, mane, plates, wings, and the way it walks.
//
// How: every animal is a chain of circles (back, neck, head) and legs, all in units of its own, looking to the right, the ground at y = 0.
// fit() lays that chain over the drawing and moves it until both cover each other best. The skin then follows the child's line as long as that stays near the chain.
import { LOOKS, makeBag, foot, horn, featherWing, skinWing, TONES } from './creature-parts.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  step = (a, b, x) => {
    const t = clamp((x - a) / (b - a || 1e-6));
    return t * t * (3 - 2 * t);
  },
  L = (k, name) => LOOKS[k].indexOf(name);

/**
 * back, neck, head: [x, y, r] from the tail to the nose. legs: { at: [hind x, front x], y: hip, r: [thigh, knee, ankle], foot, h: height of the ankle, z: how far apart, knee: bend }
 * eye, mouth: [x, y, r] from the middle of the head; ear, tail: [x, y, size]; walk: gait, pace: speed, bend: how much the three joints of the neck turn.
 * look: what it wears by nature (numbers of LOOKS); weight 1: like a cat.
 */
const deer = {
  back: [[-0.46, 1.0, 0.25], [-0.05, 0.98, 0.225], [0.32, 1.03, 0.255]],
  neck: [[0.42, 1.16, 0.2], [0.56, 1.42, 0.145], [0.64, 1.6, 0.125]],
  head: [[0.7, 1.7, 0.165], [0.95, 1.53, 0.105]],
  legs: { at: [-0.5, 0.36], y: 0.92, r: [0.135, 0.07, 0.05], foot: 'hoof', h: 0.1, z: 0.13, knee: 0.05 },
  eye: [0.03, 0.03, 0.068],
  mouth: [0.25, -0.2, 0.075],
  ear: [-0.06, 0.13, 0.17],
  tail: [-0.66, 1.12, 0.52],
  walk: 'walk',
  run: 'gallop',
  pace: 1.5,
  bend: [0.8, 0.7, 0.55],
  acts: ['rear', 'shake', 'gallop'],
};
export const ANIMALS = {
  cat: {
    back: [[-0.42, 0.55, 0.2], [0, 0.54, 0.19], [0.28, 0.57, 0.2]],
    neck: [[0.35, 0.66, 0.15], [0.44, 0.78, 0.125]],
    head: [[0.56, 0.99, 0.28], [0.75, 0.9, 0.15]],
    legs: { at: [-0.45, 0.32], y: 0.5, r: [0.115, 0.075, 0.062], foot: 'paw', h: 0.09, z: 0.11, knee: 0.04 },
    eye: [0.12, 0.05, 0.088],
    mouth: [0.24, -0.125, 0.1],
    ear: [-0.02, 0.21, 0.24],
    tail: [-0.58, 0.62, 0.52],
    look: { eye: L('eye', 'round'), mouth: L('mouth', 'cat'), ear: L('ear', 'point'), tail: L('tail', 'cat'), coat: L('coat', 'fur'), mark: 0, mane: 0 },
    walk: 'walk',
    run: 'bound',
    pace: 1.1,
    bend: [0.3, 0.35, 0.5],
    acts: ['pounce', 'bow', 'shake'],
    more: (q) => whiskers(q),
  },
  dog: {
    back: [[-0.45, 0.68, 0.2], [0, 0.67, 0.2], [0.32, 0.7, 0.23]],
    neck: [[0.4, 0.82, 0.18], [0.52, 1.0, 0.155]],
    head: [[0.62, 1.14, 0.235], [0.9, 1.03, 0.135]],
    legs: { at: [-0.48, 0.34], y: 0.62, r: [0.13, 0.08, 0.066], foot: 'paw', h: 0.1, z: 0.12, knee: 0.05 },
    eye: [0.1, 0.055, 0.074],
    mouth: [0.28, -0.165, 0.11],
    ear: [-0.06, 0.14, 0.3],
    tail: [-0.62, 0.78, 0.36],
    look: { eye: 0, mouth: L('mouth', 'tongue'), ear: L('ear', 'flop'), tail: L('tail', 'cat'), coat: L('coat', 'fur'), mark: 0, mane: 0 },
    walk: 'walk',
    run: 'bound',
    pace: 1.35,
    bend: [0.35, 0.4, 0.5],
    acts: ['bow', 'chasetail', 'shake'],
    more: (q) => q.nose(0.4, 0.03, 0.058),
  },
  rabbit: {
    back: [[-0.3, 0.38, 0.29], [0.02, 0.38, 0.255], [0.22, 0.42, 0.2]],
    neck: [[0.27, 0.52, 0.17], [0.36, 0.66, 0.155]],
    head: [[0.45, 0.8, 0.23], [0.62, 0.74, 0.13]],
    legs: { at: [-0.26, 0.26], y: 0.32, r: [0.17, 0.085, 0.062], front: [0.085, 0.062, 0.055], foot: 'paw', long: 1.75, h: 0.07, z: 0.14, knee: 0.05 },
    eye: [0.1, 0.05, 0.078],
    mouth: [0.215, -0.105, 0.085],
    ear: [-0.05, 0.18, 0.27],
    tail: [-0.55, 0.45, 0.32],
    look: { eye: 0, mouth: L('mouth', 'teeth'), ear: L('ear', 'long'), tail: L('tail', 'puff'), coat: L('coat', 'fur'), mark: 0, mane: 0 },
    walk: 'hop',
    pace: 1.2,
    bend: [0.3, 0.35, 0.5],
    acts: ['binky', 'stand', 'shake'],
    more: (q) => (q.nose(0.295, -0.005, 0.036, TONES.pink), whiskers(q, 0.7)),
  },
  duck: {
    back: [[-0.44, 0.52, 0.17], [-0.1, 0.48, 0.29], [0.18, 0.5, 0.27]],
    neck: [[0.3, 0.66, 0.16], [0.37, 0.84, 0.135]],
    head: [[0.42, 1.02, 0.205]],
    legs: { two: 1, at: [0], y: 0.32, r: [0.075, 0.04, 0.036], foot: 'web', h: 0.05, z: 0.13, knee: 0.015, tone: TONES.bill },
    eye: [0.08, 0.05, 0.062],
    ear: [-0.04, 0.17, 0.17],
    tail: [-0.52, 0.6, 0.27],
    look: { eye: L('eye', 'round'), mouth: 0, ear: L('ear', 'none'), tail: L('tail', 'feather'), coat: L('coat', 'feathers'), mark: 0, mane: 0 },
    walk: 'waddle',
    pace: 0.9,
    bend: [0.5, 0.5, 0.5],
    acts: ['flap', 'tailwag', 'shake'],
    noMouth: 1,
    more(q) {
      const { bag } = q;
      // the bill: broad and flat, the lower half a little shorter
      for (const [y, l, r] of [
        [-0.02, 0.27, 0.115],
        [-0.075, 0.22, 0.092],
      ])
        bag.tube([q.head(0.12, y, 0, r * 0.75), q.head(0.24, y - 0.005, 0, r), q.head(0.18 + l * 0.75, y + 0.008, 0, r * 0.95)], q.o({ up: [0, 1, 0], flat: 0.42, n: 10, m: 8, col: () => (y < -0.05 ? [0.86, 0.3, 0.02, 0] : TONES.bill), bone: q.headBone }));
      q.sideWings([-0.02, 0.56], 0.42);
    },
  },
  hedgehog: {
    back: [[-0.34, 0.4, 0.31], [0.02, 0.43, 0.345], [0.27, 0.38, 0.26]],
    neck: [[0.38, 0.35, 0.22], [0.45, 0.34, 0.2]],
    head: [[0.52, 0.33, 0.19], [0.74, 0.28, 0.085]],
    legs: { at: [-0.3, 0.3], y: 0.2, r: [0.09, 0.075, 0.062], foot: 'paw', h: 0.055, z: 0.17, knee: 0.01 },
    eye: [0.08, 0.055, 0.056],
    mouth: [0.18, -0.095, 0.07],
    ear: [-0.06, 0.13, 0.15],
    tail: [-0.62, 0.32, 0.1],
    look: { eye: 0, mouth: 0, ear: L('ear', 'round'), tail: L('tail', 'none'), coat: 0, mark: 0, mane: 0 },
    walk: 'walk',
    pace: 0.75,
    bend: [0.25, 0.25, 0.5],
    acts: ['ball', 'shake', 'stand'],
    more(q) {
      q.nose(0.305, -0.03, 0.045);
      q.quills();
    },
  },
  horse: {
    ...deer,
    look: { eye: 0, mouth: 0, ear: L('ear', 'small'), tail: L('tail', 'horse'), coat: 0, mark: 0, mane: L('mane', 'horse') },
    more: (q) => q.nostrils(0.31, -0.13, 0.021),
  },
  unicorn: {
    ...deer,
    look: { eye: L('eye', 'lashes'), mouth: 0, ear: L('ear', 'small'), tail: L('tail', 'horse'), coat: 0, mark: 0, mane: L('mane', 'horse') },
    hair: 'pastel',
    hair9: 1,
    acts: ['sparkle', 'rear', 'gallop'],
    more(q) {
      q.nostrils(0.31, -0.13, 0.021);
      if (!q.own.horn) horn(q.bag, { p: q.head(0.05, 0.14, 0), d: q.dirTo(0.42, 0.9), l: 0.46 * q.s, r: 0.062 * q.s, twist: true, bone: q.headBone, paint: q.paint });
    },
  },
  pegasus: {
    ...deer,
    look: { eye: L('eye', 'big'), mouth: 0, ear: L('ear', 'small'), tail: L('tail', 'horse'), coat: 0, mark: 0, mane: L('mane', 'horse') },
    wings: { at: [0.16, 1.17], size: 0.98, kind: 'feather' },
    acts: ['flight', 'rear', 'flap'],
    more: (q) => q.nostrils(0.31, -0.13, 0.021),
  },
  longneck: {
    back: [[-0.4, 0.66, 0.27], [-0.05, 0.69, 0.3], [0.24, 0.66, 0.255]],
    neck: [[0.34, 0.8, 0.19], [0.5, 1.08, 0.135], [0.58, 1.4, 0.108], [0.64, 1.64, 0.1]],
    head: [[0.71, 1.78, 0.155], [0.89, 1.73, 0.105]],
    legs: { at: [-0.36, 0.24], y: 0.56, r: [0.16, 0.125, 0.112], foot: 'stump', h: 0.11, z: 0.15, knee: 0.02 },
    eye: [0.05, 0.045, 0.068],
    mouth: [0.17, -0.075, 0.085],
    ear: [-0.07, 0.11, 0.16],
    tail: [-0.55, 0.66, 0.5],
    look: { eye: 0, mouth: 0, ear: L('ear', 'none'), tail: 8, coat: L('coat', 'scales'), mark: 0, mane: 0 },
    walk: 'walk',
    weight: 1.7,
    pace: 0.85,
    bend: [0.95, 0.75, 0.5],
    acts: ['reach', 'swing', 'stomp'],
    more: (q) => q.nostrils(0.245, 0.02, 0.016),
  },
  threehorn: {
    back: [[-0.44, 0.58, 0.28], [-0.05, 0.62, 0.315], [0.26, 0.6, 0.29]],
    neck: [[0.4, 0.62, 0.25], [0.5, 0.64, 0.23]],
    head: [[0.62, 0.64, 0.245], [0.87, 0.5, 0.145]],
    legs: { at: [-0.4, 0.26], y: 0.46, r: [0.165, 0.13, 0.118], foot: 'stump', h: 0.1, z: 0.16, knee: 0.02 },
    eye: [0.13, 0.055, 0.07],
    mouth: [0.2, -0.185, 0.09],
    ear: [-0.02, 0.2, 0.17],
    tail: [-0.62, 0.55, 0.38],
    look: { eye: 0, mouth: 0, ear: L('ear', 'none'), tail: 8, coat: L('coat', 'scales'), mark: 0, mane: 0 },
    walk: 'walk',
    weight: 1.8,
    pace: 0.8,
    bend: [0.25, 0.3, 0.5],
    acts: ['charge', 'stomp', 'shake'],
    more(q) {
      const { bag } = q,
        H = q.headBone;
      // the frill behind the head: a leaning plate with a row of knobs
      const F9 = (r, a, u = 0) => q.head(-0.12 - 0.62 * Math.max(0, Math.sin(a)) * r - 0.06 + u, 0.08 + 0.86 * Math.sin(a) * r + 0.05, Math.cos(a) * r * 1.02);
      // a bowl of rings, the hollow side to the front
      const rings = [0.1, 0.24, 0.36, 0.44, 0.45, 0.36, 0.2],
        o0 = bag.n,
        n9 = 20;
      rings.forEach((r, i) => {
        for (let k = 0; k <= n9; k++) {
          const a = -0.55 + (k / n9) * 4.24,
            p = F9(r * (1 + (i > 1 && i < 5 ? 0.035 * Math.cos(k * 1.885) : 0)), a, i < 3 ? 0.035 : i === 3 ? 0.02 : -0.03),
            c = i === 2 ? 0.72 : i < 2 ? 0.8 : 0.95;
          bag.put(...p.slice(0, 3), 0, 0, 0, ...q.paint(...p), [c, c, c, 1], [[2, 1]]);
        }
      });
      const t0 = bag.tri.length;
      for (let i = 0; i < rings.length - 1; i++)
        for (let k = 0; k < n9; k++) {
          const p = o0 + i * (n9 + 1) + k,
            w = p + n9 + 1;
          q.dir > 0 ? bag.tri.push(p, p + 1, w, p + 1, w + 1, w) : bag.tri.push(p, w, p + 1, p + 1, w, w + 1);
        }
      bag.even(o0, t0);
      for (let i = 0; i < 9; i++) {
        const a = -0.45 + (i / 8) * 4.04,
          at = (r, w) => [...F9(r, a).slice(0, 3), w * q.s];
        bag.tube([at(0.42, 0.045), at(0.475, 0.04), at(0.54, 0.008)], q.o({ n: 6, m: 4, bone: H, col: () => TONES.horn }));
      }
      for (const z of q.own.horn ? [] : [-1, 1])
        horn(bag, { p: q.head(0.1, 0.17, z * 0.12), d: q.dirTo(0.78, 0.62, z * 0.22), l: 0.4 * q.s, r: 0.062 * q.s, bend: 0.12, bone: H, paint: q.paint });
      if (!q.own.horn) horn(bag, { p: q.head(0.31, 0.0, 0), d: q.dirTo(0.5, 0.85), l: 0.19 * q.s, r: 0.055 * q.s, bone: H, paint: q.paint });
      bag.tube([q.head(0.27, -0.13, 0, 0.1), q.head(0.38, -0.17, 0, 0.085), q.head(0.41, -0.26, 0, 0.02)], q.o({ n: 8, m: 6, bone: H, up: [0, 0, 1], flat: 0.8, col: () => TONES.horn }));
    },
  },
  plateback: {
    back: [[-0.44, 0.55, 0.25], [-0.08, 0.64, 0.325], [0.25, 0.52, 0.24]],
    neck: [[0.38, 0.47, 0.17], [0.52, 0.45, 0.13]],
    head: [[0.66, 0.47, 0.15], [0.84, 0.43, 0.09]],
    legs: { at: [-0.38, 0.24], y: 0.44, r: [0.155, 0.115, 0.105], foot: 'stump', h: 0.1, z: 0.15, knee: 0.02 },
    eye: [0.05, 0.05, 0.064],
    mouth: [0.17, -0.07, 0.07],
    ear: [-0.06, 0.12, 0.13],
    tail: [-0.6, 0.55, 0.42],
    look: { eye: 0, mouth: 0, ear: L('ear', 'none'), tail: 8, coat: L('coat', 'scales'), mark: 0, mane: L('mane', 'plates') },
    maneSize: 1.35,
    walk: 'walk',
    weight: 1.7,
    pace: 0.75,
    bend: [0.4, 0.45, 0.5],
    acts: ['swing', 'stomp', 'shake'],
    more(q) {
      // the thorns at the end of its own tail
      if (q.tailName !== 'dino') return;
      for (const [u, z] of [
        [1.42, 1],
        [1.42, -1],
        [1.75, 1],
        [1.75, -1],
      ])
        horn(q.bag, { p: q.tailAt(u, -0.12 + (u - 1.42) * 0.3, z * 0.03), d: [-q.dir * 0.34, 0.8, z * 0.5], l: 0.17 * q.s, r: 0.032 * q.s, bone: q.tailBone, paint: q.paint });
    },
  },
  bigjaw: {
    back: [[-0.24, 0.76, 0.235], [0.02, 0.9, 0.265], [0.18, 1.06, 0.225]],
    neck: [[0.24, 1.18, 0.165], [0.3, 1.34, 0.155]],
    head: [[0.42, 1.52, 0.235], [0.72, 1.52, 0.165], [0.92, 1.5, 0.14]],
    legs: { two: 1, at: [-0.05], y: 0.72, r: [0.2, 0.105, 0.078], foot: 'claw', h: 0.12, z: 0.16, knee: -0.1 },
    eye: [0.08, 0.12, 0.07],
    mouth: [0.16, -0.1, 0.1],
    ear: [-0.08, 0.2, 0.16],
    tail: [-0.38, 0.72, 0.54],
    look: { eye: 0, mouth: L('mouth', 'fangs'), ear: L('ear', 'none'), tail: 8, coat: L('coat', 'scales'), mark: 0, mane: 0 },
    walk: 'biped',
    weight: 1.8,
    pace: 0.95,
    bend: [0.35, 0.35, 0.45],
    acts: ['roar', 'stomp', 'swing'],
    more(q) {
      q.nostrils(0.535, 0.085, 0.02);
      // the lower jaw, and between the two a row of round little teeth: friendly, but a big mouth
      q.bag.tube([q.head(0.06, -0.12, 0, 0.13), q.head(0.3, -0.2, 0, 0.115), q.head(0.52, -0.185, 0, 0.09)], q.o({ up: [0, 1, 0], flat: 0.62, n: 12, m: 9, bone: q.headBone, col: () => [0.8, 0.78, 0.78, 1] }));
      for (const z of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const u = 0.3 + i * 0.068,
            w = lerp(0.15, 0.085, i / 4);
          q.bag.tube([q.head(u, -0.085, z * w, 0.026), q.head(u, -0.13, z * w, 0.022), q.head(u + 0.005, -0.172, z * w, 0.004)], q.o({ n: 6, m: 4, bone: q.headBone, col: () => TONES.white }));
        }
      for (const z of [-1, 1]) {
        // two short arms
        const c = (t) => q.torso(0.27 + t[0], 0.98 + t[1], z * (0.2 + t[2]), t[3]);
        q.bag.tube([c([-0.05, 0.02, -0.04, 0.075]), c([0.07, -0.08, 0.02, 0.06]), c([0.17, -0.04, 0.02, 0.045])], q.o({ n: 7, m: 7, bone: () => [[1, 1]] }));
        for (const d of [-0.03, 0.03]) q.bag.tube([c([0.17, -0.04, 0.02 + d, 0.026]), c([0.235, -0.05, 0.02 + d * 1.6, 0.008])], q.o({ n: 5, m: 3, bone: () => [[1, 1]], col: () => TONES.horn }));
      }
    },
  },
  flyer: {
    back: [[-0.3, 0.5, 0.13], [-0.05, 0.52, 0.17], [0.13, 0.56, 0.16]],
    neck: [[0.2, 0.66, 0.11], [0.29, 0.82, 0.095]],
    head: [[0.38, 0.94, 0.15], [0.54, 0.9, 0.09]],
    legs: { two: 1, at: [-0.16], y: 0.42, r: [0.07, 0.045, 0.04], foot: 'claw', h: 0.05, z: 0.09, knee: 0.03 },
    eye: [0.06, 0.03, 0.064],
    ear: [-0.06, 0.12, 0.13],
    tail: [-0.4, 0.48, 0.2],
    look: { eye: 0, mouth: 0, ear: L('ear', 'none'), tail: 8, coat: 0, mark: 0, mane: 0 },
    wings: { at: [0.06, 0.62], size: 1.02, kind: 'skin', long: 1.15 },
    walk: 'fly',
    weight: 0.8,
    pace: 1.5,
    bend: [0.4, 0.4, 0.5],
    noMouth: 1,
    acts: ['loop', 'flap'],
    more(q) {
      const H = q.headBone;
      q.bag.tube([q.head(0.08, -0.0, 0, 0.1), q.head(0.3, -0.03, 0, 0.068), q.head(0.72, -0.07, 0, 0.008)], q.o({ n: 9, m: 8, up: [0, 0, 1], flat: 0.75, round: 0.3, bone: H, col: () => TONES.bill }));
      q.bag.tube([q.head(0.08, -0.06, 0, 0.075), q.head(0.28, -0.085, 0, 0.045), q.head(0.6, -0.1, 0, 0.006)], q.o({ n: 8, m: 6, up: [0, 0, 1], flat: 0.75, round: 0.3, bone: H, col: () => [0.86, 0.3, 0.02, 0] }));
      q.bag.tube([q.head(0.02, 0.06, 0, 0.09), q.head(-0.22, 0.2, 0, 0.075), q.head(-0.5, 0.33, 0, 0.012)], q.o({ n: 8, m: 8, up: [0, 0, 1], flat: 0.45, round: 0.3, bone: H, col: () => q.hair(0.3) }));
    },
  },
  dragon: {
    back: [[-0.34, 0.5, 0.24], [0, 0.54, 0.265], [0.24, 0.56, 0.225]],
    neck: [[0.32, 0.72, 0.17], [0.42, 0.92, 0.145]],
    head: [[0.52, 1.1, 0.235], [0.76, 1.0, 0.15]],
    legs: { at: [-0.34, 0.24], y: 0.42, r: [0.135, 0.09, 0.076], foot: 'paw', h: 0.09, z: 0.14, knee: 0.04 },
    eye: [0.09, 0.055, 0.085],
    mouth: [0.27, -0.14, 0.115],
    ear: [-0.08, 0.15, 0.16],
    tail: [-0.5, 0.48, 0.46],
    look: { eye: L('eye', 'round'), mouth: L('mouth', 'fangs'), ear: L('ear', 'none'), tail: L('tail', 'spade'), coat: L('coat', 'scales'), mark: 0, mane: L('mane', 'spikes') },
    wings: { at: [0.1, 0.74], size: 0.74, kind: 'skin' },
    walk: 'walk',
    pace: 1,
    bend: [0.45, 0.45, 0.5],
    acts: ['flight', 'puff', 'flap'],
    more(q) {
      q.nostrils(0.375, -0.02, 0.022);
      for (const z of q.own.horn ? [] : [-1, 1]) horn(q.bag, { p: q.head(-0.06, 0.18, z * 0.11), d: q.dirTo(-0.55, 0.8, z * 0.25), l: 0.24 * q.s, r: 0.05 * q.s, bend: 0.1, bone: q.headBone, paint: q.paint });
    },
  },
};
export const isAnimal = (id) => Object.hasOwn(ANIMALS, id);

function whiskers(q, k = 1) {
  if (k === 1) q.nose(0.325, -0.05, 0.034, TONES.pink);
  for (const z of [-1, 1])
    for (const y of [-0.03, 0.03])
      q.bag.tube([q.head(0.25 * k, (-0.09 + y * 0.5) * k, z * 0.09, 0.009), q.head(0.17 * k, (-0.09 + y * 1.7) * k, z * (0.31 * k + 0.04), 0.0055)], q.o({ n: 4, m: 2, round: 0, bone: q.headBone, col: () => TONES.white }));
}

// ===================================================================== laying the animal over the drawing
const pill = (x, y, a, b, k = 1) => {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9));
  const ex = x - a[0] - dx * t,
    ey = y - a[1] - dy * t;
  return (a[2] + (b[2] - a[2]) * t) * k - Math.sqrt(ex * ex + ey * ey); // hypot() is many times slower
};
const chain = (x, y, l, k = 1, m = -9) => {
  if (l.length === 1) return Math.max(m, l[0][2] * k - Math.hypot(x - l[0][0], y - l[0][1]));
  for (let i = 1; i < l.length; i++) m = Math.max(m, pill(x, y, l[i - 1], l[i], k));
  return m;
};
/** What a child draws of this animal, as chains of [x, y, r, h]: h 0 stays with the body, 1 goes with the head. */
function outlineOf(S) {
  const [hx, hy] = S.head[0],
    T = S.tail,
    E = S.ear,
    nl = S.neck.length,
    head = S.head.map((p) => [...p, 1]),
    l = [S.back, [S.back.at(-1), ...S.neck.map((p, i) => [...p, (i + 0.4) / (nl + 0.4)]), head[0]], head],
    n = S.look;
  for (const x of S.legs.at) l.push([[x, S.legs.y, S.legs.r[0]], [x, 0.05, S.legs.r[2] * 1.3]]);
  const tl = LOOKS.tail[n.tail],
    t = (u, y, r) => [T[0] - u * T[2], T[1] + y * T[2], r * T[2]];
  if (tl === 'cat') l.push([t(0, 0, 0.12), t(0.7, 0.4, 0.12), t(1, 1.3, 0.1)]);
  else if (tl === 'horse') l.push([t(0, 0, 0.12), t(0.55, 0, 0.17), t(0.55, -1.2, 0.1)]);
  else if (tl === 'dino' || tl === 'spade') l.push([t(-0.3, 0, 0.35), t(0.85, -0.14, 0.17), t(1.9, 0.1, 0.04)]);
  else if (tl !== 'none') l.push([t(0, 0, 0.3), t(0.5, 0.2, 0.2)]);
  const er = LOOKS.ear[n.ear],
    k = { long: 2, point: 0.9, small: 0.8, round: 0.6 }[er] || 0;
  if (k) l.push([[hx + E[0], hy + E[1], 0.25 * E[2], 1], [hx + E[0], hy + E[1] + E[2] * k, 0.12 * E[2], 1]]);
  if (S.wings) {
    const [x, y] = S.wings.at,
      s = S.wings.size;
    l.push([[x, y, 0.1], [x - 0.12 * s, y + 0.5 * s, 0.24 * s], [x - 0.3 * s, y + 0.85 * s, 0.1 * s]]);
  }
  return l;
}
/**
 * plan: of readCreature. Returns { dir, map(x, y, h) -> [x, y], s, back, neck, head } in units of the drawing; h: 0 body .. 1 head, which the child may have drawn higher or lower.
 */
export function fit(plan, id) {
  const S = ANIMALS[id],
    B = plan.box,
    parts = outlineOf(S),
    all = parts.flat(),
    neck0 = S.neck[0],
    nl = S.neck.length;
  const n = 34,
    cells = [];
  let area = 0;
  const pad = 0.12;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = lerp(B.x0 - pad, B.x1 + pad, i / (n - 1)),
        y = lerp(B.y0 - pad, B.y1 + pad, j / (n - 1)),
        on = plan.at(x, y) > 0 ? 1 : 0;
      area += on;
      cells.push(x, y, on);
    }
  const box = (l) => {
    const b = [9, -9, 9, -9];
    for (const [x, y, r] of l) (b[0] = Math.min(b[0], x - r)), (b[1] = Math.max(b[1], x + r)), (b[2] = Math.min(b[2], y - r)), (b[3] = Math.max(b[3], y + r));
    b[2] = Math.max(0, b[2]);
    return b;
  };
  const eyes = plan.face.eyes;
  // q: [middle x, ground, width, height, head forward, head up, fatness]
  const lift = (q, h) => [q[4] * h, q[5] * h];
  const place = (q, dir, h, [x, y, r]) => {
    const [a, b] = lift(q, h),
      s = Math.sqrt(q[2] * q[3]);
    return [q[0] + dir * q[2] * (x + a), q[1] + q[3] * (y + b), r * s];
  };
  const laid = (q, dir) =>
    parts.map((l, k) =>
      l.map((p) => {
        const c = place(q, dir, p[3] || 0, p);
        if (!k) c[2] *= q[6];
        return c;
      }),
    );
  const start = [];
  for (const dir of plan.facing ? [plan.facing] : [1, -1])
    for (const b of [box(all), box([...parts[0], ...parts[1], ...parts[2], ...parts[3]])]) {
      let sx = B.w / (b[1] - b[0]),
        sy = B.h / (b[3] - b[2]);
      const s = Math.sqrt(sx * sy);
      sx = clamp(sx, s * 0.82, s * 1.2);
      sy = clamp(sy, s * 0.82, s * 1.2);
      start.push({ dir, q: [(B.x0 + B.x1) / 2 - (dir * sx * (b[0] + b[1])) / 2, B.y0, sx, sy, 0, 0, 1], s });
    }
  const score = ({ dir, s }, q) => {
    const l = laid(q, dir);
    let both = 0,
      mine = 0;
    for (let i = 0; i < cells.length; i += 3) {
      let m = -9;
      for (const p of l) {
        m = chain(cells[i], cells[i + 1], p, 1, m);
        if (m > 0) break;
      }
      if (m > 0) {
        mine++;
        both += cells[i + 2];
      }
    }
    let e = both / (area + mine - both || 1);
    if (eyes.length) {
      const h = place(q, dir, 1, [S.head[0][0] + S.eye[0], S.head[0][1] + S.eye[1], 0]);
      e -= 0.22 * Math.min(1, Math.min(...eyes.map((o) => Math.hypot(o.x - h[0], o.y - h[1]))) / B.w);
    }
    // the build of the animal is kept: every pull away from it costs a little
    const g = Math.sqrt(q[2] * q[3]);
    return e - 0.35 * Math.log(q[2] / q[3]) ** 2 - 0.3 * Math.log(g / s) ** 2 - 0.16 * (q[4] ** 2 + q[5] ** 2) - 0.12 * Math.log(q[6]) ** 2;
  };
  let best = null;
  for (const a of start) {
    a.e = score(a, a.q);
    // whoever reads the drawing alone says where the head is; that counts, but the animal decides
    if (plan.view === 'side' && a.dir === plan.dir) a.e += 0.03;
    if (!best || a.e > best.e) best = a;
  }
  let q = best.q,
    e = score(best, q);
  const s = best.s,
    range = [0.1 * B.w, 0.06 * B.h, 0.1 * s, 0.1 * s, 0.12, 0.14, 0.14],
    long = clamp(S.head[0][1] - neck0[1], 0.12, 0.6);
  for (let t = 0; t < 4; t++)
    for (let k = 0; k < 7; k++)
      for (const w of [1, -1]) {
        const p = q.slice();
        p[k] += (w * range[k]) / 1.7 ** t;
        p[4] = clamp(p[4], -0.35 * long, 0.45 * long);
        p[5] = clamp(p[5], -0.45 * long, 0.4 * long);
        p[6] = clamp(p[6], 0.86, 1.3);
        p[2] = clamp(p[2], s * 0.75, s * 1.3);
        p[3] = clamp(p[3], p[2] * 0.78, p[2] * 1.25);
        const v = score(best, p);
        if (v > e) {
          e = v;
          q = p;
          break;
        }
      }
  const dir = best.dir,
    map = (x, y, h = 0) => place(q, dir, h, [x, y, 0]).slice(0, 2),
    put = (l, h, fat = 1) => l.map((p, i) => ((p = place(q, dir, typeof h === 'function' ? h(i) : h, p)), [p[0], p[1], p[2] * fat]));
  return {
    id,
    S,
    dir,
    score: e,
    s: Math.sqrt(q[2] * q[3]),
    fat: q[6],
    floor: q[1],
    map,
    back: put(S.back, 0, q[6]),
    neck: put(S.neck, (i) => (i + 0.4) / (nl + 0.4), Math.sqrt(q[6])),
    head: put(S.head, 1),
  };
}

/** The outline of an animal as one closed line in paper units (-1..1), for tests and for a dotted shape: [[x, y], ...]. */
export function animalLine(id, n = 90) {
  const parts = outlineOf(ANIMALS[id]),
    f = (x, y) => Math.max(...parts.map((l) => chain(x, y, l)));
  // walk round the edge of the silhouette on a fine grid
  const c = 0.03,
    x0 = -1.8,
    y0 = -0.3,
    W = 120,
    H = 90,
    on = (i, j) => f(x0 + i * c, y0 + j * c) > 0;
  let i = 0,
    j = 0;
  find: for (j = 0; j < H; j++) for (i = 0; i < W; i++) if (on(i, j)) break find;
  const out = [],
    D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]],
    a = i,
    b = j;
  let d = 0;
  for (let k = 0; k < 4000; k++) {
    let m = 0;
    for (; m < 8; m++) {
      const q = (d + 6 + m) % 8;
      if (on(i + D[q][0], j + D[q][1])) {
        d = q;
        break;
      }
    }
    if (m === 8) break;
    i += D[d][0];
    j += D[d][1];
    out.push([x0 + i * c, y0 + j * c]);
    if (i === a && j === b) break;
  }
  const xs = out.map((p) => p[0]),
    ys = out.map((p) => p[1]),
    w = Math.max(...xs) - Math.min(...xs),
    h = Math.max(...ys) - Math.min(...ys),
    k = 1.7 / Math.max(w, h),
    mx = (Math.max(...xs) + Math.min(...xs)) / 2,
    my = (Math.max(...ys) + Math.min(...ys)) / 2,
    st = Math.max(1, Math.round(out.length / n));
  return out.filter((_, q) => q % st === 0).map(([x, y]) => [+((x - mx) * k).toFixed(3), +((y - my) * k).toFixed(3)]);
}

// ===================================================================== the plan and the body
/** The plan of a drawing that shall be an animal: the same fields as the plan of a free drawing, so that everything else goes on working. */
export function animalPlan(plan, id) {
  const F = fit(plan, id),
    { S, map, s, dir } = F;
  const G = 0.045 * s,
    smin = (a, b) => {
      const h = Math.max(G - Math.abs(a - b), 0) / G;
      return Math.min(a, b) - h * h * G * 0.25;
    },
    smax = (a, b) => -smin(-a, -b),
    body = (x, y, k) => smax(smax(chain(x, y, F.back, k), chain(x, y, [F.back.at(-1), ...F.neck, F.head[0]], k)), chain(x, y, F.head, k)),
    f = (x, y) => smax(body(x, y, 0.9), smin(body(x, y, 1.16) + 0.012 * s, plan.at(x, y)));
  const p = { ...plan, free: plan, animal: F, skinAt: f, view: 'side', dir, legs: [], ears: null, hipY: null, gait: S.walk };
  p.D = plan.grid(f);
  p.on = p.D.map((v) => (v > 0 ? 1 : 0));
  // eyes: the child's own if they are where the animal has its head, else where they belong
  const e = map(S.head[0][0] + S.eye[0], S.head[0][1] + S.eye[1], 1),
    r = S.eye[2] * s,
    own = plan.face.eyes.filter((o) => Math.hypot(o.x - F.head[0][0], o.y - F.head[0][1]) < F.head[0][2] * 1.05).sort((a, b) => Math.hypot(a.x - e[0], a.y - e[1]) - Math.hypot(b.x - e[0], b.y - e[1]))[0];
  p.eyes = [own ? { x: lerp(own.x, e[0], 0.35), y: lerp(own.y, e[1], 0.35), r: clamp(own.r * 1.05, r, r * 1.45), own: true } : { x: e[0], y: e[1], r }];
  const m = S.mouth && map(S.head[0][0] + S.mouth[0], S.head[0][1] + S.mouth[1], 1);
  p.mouth = m ? { x: m[0], y: m[1], w: S.mouth[2] * s } : null;
  const b = { x0: 9, x1: -9, y0: F.floor, y1: -9 },
    grow = (x, y, q = 0) => {
      b.x0 = Math.min(b.x0, x - q);
      b.x1 = Math.max(b.x1, x + q);
      b.y1 = Math.max(b.y1, y + q);
    };
  for (const l of [F.back, F.neck, F.head]) for (const c of l) grow(...c);
  const t = S.tail,
    tl = { 8: 1.9, [LOOKS.tail.indexOf('spade')]: 1.7, [LOOKS.tail.indexOf('cat')]: 1.1, [LOOKS.tail.indexOf('horse')]: 0.65 }[S.look.tail] || 0.4;
  grow(...map(t[0] - tl * t[2], t[1]));
  if (LOOKS.ear[S.look.ear] === 'long') grow(...map(S.head[0][0], S.head[0][1] + S.ear[1] + 2 * S.ear[2], 1));
  p.box = { ...b, w: b.x1 - b.x0, h: b.y1 - b.y0 };
  p.half = Math.max(...F.back.map((c) => c[2]));
  p.c = [F.back[1] ? F.back[1][0] : 0, F.back[1][1]];
  p.limbs = [];
  return p;
}

/** Skin, bones and joints. h9: puff() of creatures.js; UV: the painting covers UV units. */
export function animalBody(plan, K, { puff, UV }) {
  const F = plan.animal,
    { S, s, dir, map, floor } = F,
    b = plan.box,
    f = plan.skinAt,
    ox = map(S.legs.at.reduce((a, c) => a + c, 0) / S.legs.at.length, 0)[0],
    oy = floor,
    fx = [F.back, F.neck, F.head].flat(),
    x0 = Math.min(...fx.map((c) => c[0] - c[2])) - 0.08,
    x1 = Math.max(...fx.map((c) => c[0] + c[2])) + 0.08,
    y0 = Math.min(...fx.map((c) => c[1] - c[2])) - 0.08,
    y1 = Math.max(...fx.map((c) => c[1] + c[2])) + 0.08,
    deep = K.deep * (S.deep || 0.98);
  const main = puff(f, x0, y0, x1, y1, 0.042, deep),
    rough = puff(f, x0, y0, x1, y1, 0.085, deep);
  // bones: the first three as in every body, then the neck between chest and head
  const bones = ['body', 'chest', 'head', 'n1', 'n2'],
    bag = makeBag(),
    line = [...F.neck, F.head[0]],
    cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const long = cum.at(-1) || 1,
    along = (x, y) => {
      let m = 9,
        t = 0;
      for (let i = 1; i < line.length; i++) {
        const [a, c] = [line[i - 1], line[i]],
          dx = c[0] - a[0],
          dy = c[1] - a[1],
          k = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-9)),
          d = Math.hypot(x - a[0] - dx * k, y - a[1] - dy * k);
        if (d < m) {
          m = d;
          t = (cum[i - 1] + k * (cum[i] - cum[i - 1])) / long;
        }
      }
      return t;
    },
    mid = (F.back[0][0] + F.back.at(-1)[0]) / 2,
    half = Math.abs(F.back.at(-1)[0] - F.back[0][0]) / 2;
  const weights = (x, y) => {
    const dB = chain(x, y, F.back),
      dN = chain(x, y, line),
      dH = chain(x, y, F.head),
      up = step(-0.05 * s, 0.07 * s, Math.max(dN, dH) - dB),
      t = along(x, y),
      h = Math.max(step(0.62, 0.96, t), step(-0.02 * s, 0.06 * s, dH - dN) * step(0.3, 0.7, t)),
      n1 = (1 - h) * (1 - step(0.22, 0.62, t)),
      n2 = (1 - h) * step(0.22, 0.62, t),
      c = step(-0.7, 0.75, ((x - mid) * dir) / half);
    return [
      [0, (1 - up) * (1 - c)],
      [1, (1 - up) * c],
      [2, up * h],
      [3, up * n1],
      [4, up * n2],
    ].filter((q) => q[1] > 0.004);
  };
  const paint = (X, Y) => {
      const p = plan.free.seat(X + ox, Y + oy);
      return [p[0] / UV + 0.5, p[1] / UV + 0.5];
    },
    low = Math.min(...F.back.map((c) => c[1] - c[2])),
    bring = (g, only = 0) => {
      const o = bag.n;
      for (let i = 0; i < g.pos.length; i += 3) {
        const x = g.pos[i],
          y = g.pos[i + 1],
          c = only ? 1 : lerp(0.72, 1, step(low - 0.02, low + 0.34 * s, y));
        bag.put(x - ox, y - oy, g.pos[i + 2], g.nor[i], g.nor[i + 1], g.nor[i + 2], ...paint(x - ox, y - oy), [c, c, c, 1], weights(x, y).sort((p, q) => q[1] - p[1]));
      }
      return o;
    };
  let o = bring(main);
  for (const t of main.tri) bag.tri.push(o + t);
  o = bring(rough, 1);
  const coarse = rough.tri.map((t) => o + t),
    from = bag.tri.length;

  // ---- legs with a knee
  const legs = [],
    G = S.legs,
    H = G.h * s;
  const sides = [1, -1];
  G.at.forEach((lx, k) =>
    sides.forEach((z) => {
      const front = !G.two && k === 1,
        r = (front && G.front ? G.front : G.r).map((v) => v * s),
        [hx, hy] = map(lx, G.y),
        inside = main.height(hx, hy) || G.z * s,
        Z = z * clamp(inside * 0.66, G.z * 0.7 * s, G.z * 1.35 * s),
        x = hx - ox + dir * z * (G.two ? 0.02 : 0.035) * s,
        y = hy - oy,
        bend = (front ? 1 : -1) * Math.abs(G.knee) * (G.knee < 0 ? -1 : 1) * s,
        kn = [x + dir * bend, lerp(H, y, 0.5), Z * 1.02],
        an = [x + (G.two && G.knee < 0 ? -dir * 0.03 * s : 0), H, Z * 1.02],
        l = { h: bones.length, k: bones.length + 1, f: bones.length + 2, hip: [x, y, Z], knee: kn, ankle: an, rest: [an[0], an[2]], tip: 0, side: z, front, w: r[2] * 1.4, bend: Math.sign(bend) || 1 };
      bones.push('hip', 'knee', 'foot');
      const tone = (t) => {
        if (G.tone) return t > 0.3 ? G.tone : [1, 1, 1, 1];
        const c = z * 1 > 0 ? 0.97 : 0.9;
        return [c, c, c, 1];
      };
      bag.tube([[x, y + r[0] * 0.95, Z * 0.42, r[0] * 0.75], [x, y + r[0] * 0.25, Z * 0.84, r[0] * 1.02], [x + dir * bend * 0.3, lerp(y, kn[1], 0.5), Z, r[0] * 0.86], [...kn, r[1]], [an[0], an[1] * (G.foot === 'paw' ? 0.72 : G.foot === 'hoof' ? 0.45 : G.foot === 'claw' ? 0.42 : 1), an[2], r[2] * (G.foot === 'paw' ? 1.12 : 1)]], {
        n: 10,
        m: 13,
        paint,
        up: [0, 0, 1],
        round: 0.55,
        col: tone,
        bone(t) {
          const a = step(0.5, 0.8, t);
          return a <= 0 ? [[l.h, 1]] : a >= 1 ? [[l.k, 1]] : [[l.h, 1 - a], [l.k, a]];
        },
      });
      foot(bag, G.foot, { x: an[0], z: an[2], r: r[2] * (G.foot === 'paw' ? 1.3 : G.foot === 'hoof' ? 1.18 : 1), h: H * 1.15, dir, paint, bone: () => [[l.f, 1]], tone: z > 0 ? 0.9 : 0.84 });
      if (G.long && !front) foot(bag, 'paw', { x: an[0] + dir * r[2] * 1.3, z: an[2], r: r[2] * 1.2, h: H, dir, paint, bone: () => [[l.f, 1]], tone: 0.92 });
      legs.push(l);
    }),
  );
  if (G.two)
    legs.forEach((l, i) => {
      l.group = i;
    });
  else
    legs.forEach((l) => {
      l.group = ((l.front ? 1 : 0) + (l.side > 0 ? 1 : 0)) % 2;
    });

  // ---- tail and ears hang on joints of their own; what they look like is said later
  const at3 = (x, y, h = 0) => {
      const p = map(x, y, h);
      return [p[0], p[1]];
    },
    tb = at3(S.tail[0], S.tail[1]),
    ts = S.tail[2] * s,
    limb = (kind, base, m, end, z) => {
      const l = { kind, base, mid: m, end, z, far: Math.hypot(end[0] - base[0], end[1] - base[1]), a: 0, bone: bones.length, size: 0.1 };
      bones.push('limb', 'limb');
      plan.limbs.push(l);
      return l;
    };
  plan.limbs = [];
  const tailLimb = limb('tail', tb, [tb[0] - dir * 0.8 * ts, tb[1]], [tb[0] - dir * 1.7 * ts, tb[1]], 0),
    hx = F.head[0][0],
    hy = F.head[0][1],
    hr = F.head[0][2],
    eb = map(S.head[0][0] + S.ear[0], S.head[0][1] + S.ear[1], 1),
    es = S.ear[2] * s,
    ez = clamp(hr * 0.56, 0.4 * es, 9);
  const ears = sides.map((z) => limb('ear', [eb[0], eb[1] - 0.04 * s], [eb[0], eb[1] + es * 0.6], [eb[0], eb[1] + es], z * ez));

  // ---- wings
  const wings = [];
  if (S.wings || S === ANIMALS.duck) {
    const w = S.wings || { at: [0.02, 0.56], size: 0.42 },
      p = map(...w.at),
      base = [p[0] - ox, p[1] - oy];
    for (const z of sides) {
      const root = Math.min(main.height(...p) || 0.1 * s, 0.16 * s) * 0.8;
      wings.push({ z, b: bones.length, base: [base[0], base[1], z * root], mid: [base[0], base[1], z * (root + 0.5 * w.size * s)], size: w.size * s, root });
      bones.push('wing', 'wing');
    }
  }

  const headBone = () => [[2, 1]],
    tailBone = (t) => {
      const a = step(0.36, 0.7, t);
      return [
        [tailLimb.bone, 1 - a],
        [tailLimb.bone + 1, a],
      ];
    };
  /** Everything only this animal has, again and again with other colours: more(bag, hair). */
  function more(target, hair, tailName, own = {}) {
    /** How far the snout really reaches at this height: a nose sits on the drawing, not before it or inside. */
    const tipOf = (u, v) => {
      let a = u + 0.16;
      while (a > u - 0.3 && f(hx + dir * a * s, hy + v * s) <= 0.004) a -= 0.01;
      return a > u - 0.3 ? a : u;
    };
    const q = {
      tailName,
      own,
      bag: target,
      s,
      dir,
      hair,
      paint,
      headBone,
      tailBone: () => [[tailLimb.bone + 1, 1]],
      across: [dir * 0.86, 0.5, 0],
      head: (u, v, z = 0, r = 0) => [hx - ox + dir * u * s, hy - oy + v * s, z * s, r * s],
      torso: (x, y, z = 0, r = 0) => {
        const p = map(x, y);
        return [p[0] - ox, p[1] - oy, z * s, r * s];
      },
      tailAt: (u, v, z) => [tb[0] - ox - dir * u * ts, tb[1] - oy + v * ts, z * s],
      dirTo(x, y, z = 0) {
        const l = Math.hypot(x, y, z);
        return [(dir * x) / l, y / l, z / l];
      },
      o: (more9) => ({ paint, n: 8, m: 6, ...more9 }),
      nose: (u, v, r, c = TONES.nose) => ((u = tipOf(u, v) - r * 0.1), target.tube([q.head(u - r * 0.5, v, 0, r * 0.9), q.head(u + r * 0.55, v, 0, r * 0.9)], q.o({ up: [0, 0, 1], n: 9, m: 7, flat: 1.25, bone: headBone, col: () => c }))),
      nostrils(u, v, r) {
        u = tipOf(u, v) - 0.035;
        for (const z of [-1, 1]) target.tube([q.head(u - r * 0.2, v, z * 0.045, r), q.head(u + r * 1.6, v + r * 0.2, z * 0.06, r * 0.8)], q.o({ n: 6, m: 4, bone: headBone, col: () => TONES.ink }));
      },
      sideWings() {
        for (const w of wings) {
          const [X, Y] = w.base,
            g = w.size,
            z = w.z * (main.height(...map(-0.08, 0.5)) * 0.94);
          w.base[2] = z;
          w.mid = [X - dir * 0.3 * g, Y, z];
          for (const [u, v, r] of [
            [0, 0, 0.33],
            [-0.06, -0.18, 0.27],
          ])
            target.tube([[X + dir * 0.22 * g, Y + v * g, z, r * g * 0.8], [X - dir * 0.3 * g, Y + (v - 0.06) * g, z + w.z * 0.02, r * g], [X - dir * (1.0 + u) * g, Y + (v + 0.12) * g, z * 0.86, r * g * 0.2]], q.o({ up: [0, 0, 1], flat: 0.36, n: 10, m: 9, col: () => (v ? [0.72, 0.72, 0.76, 1] : [0.86, 0.86, 0.88, 1]), bone: () => [[w.b, 1]] }));
        }
      },
      quills() {
        // from the brow over the back; thin ones in rows, every row between the last
        const N = 11,
          rows = 6;
        for (let i = 0; i < N; i++)
          for (let j = 0; j < rows; j++) {
            const a = lerp(0.12, 1.06, (i + (j % 2) * 0.5) / N) * Math.PI,
              c = F.back[1],
              rx = half + c[2] * 1.02,
              ry = c[2] * 1.04,
              e = (j + 0.35) / rows, // 0 on the ridge, 1 low at the side
              up = Math.cos(e * 1.42),
              sd = Math.sin(e * 1.42);
            for (const z of j || i % 2 ? [1, -1] : [1]) {
              const nx = Math.cos(a) * dir * 0.95,
                ny = Math.sin(a) * up,
                X = (F.back[0][0] + F.back.at(-1)[0]) / 2 + Math.cos(a) * dir * rx * 0.88 * lerp(1, 0.86, e),
                Y = c[1] + Math.sin(a) * up * ry * 0.95 + 0.02 * s;
              const D = f(X, Y);
              const h = D > 0 ? main.height(X, Y) : 0,
                Z = z * Math.max(0.0, Math.min(h * 0.95, sd * c[2] * 1.02)),
                l = (0.19 + 0.03 * Math.sin(i * 5.1 + j * 2.3)) * s,
                dx = nx * 0.75 - dir * 0.5,
                dy = Math.max(ny, 0.08) * 0.9,
                dz = z * sd * 0.8,
                k = Math.hypot(dx, dy, dz) || 1,
                P = (t) => [X - ox + (dx / k) * l * t, Y - oy + (dy / k) * l * t, Z + (dz / k) * l * t];
              if (D < -0.05 * s) continue;
              const w = weights(X, Y);
              target.tube([[...P(-0.25), 0.036 * s], [...P(0.35), 0.032 * s], [...P(1), 0.003 * s]], { n: 5, m: 2, round: 0, paint, bone: () => w, col: (t) => (t > 0.7 ? [0.95, 0.88, 0.75, 0.5] : hair(((i * 3 + j) % 5) / 5)) });
            }
          }
      },
    };
    if (S.more) S.more(q);
    const feathers = own.shades && own.shades.wings ? own.shades.wings : hair;
    if (S.wings && !own.wings)
      for (const w of wings) {
        const [X, Y] = w.base,
          put = Object.assign((u, v, d = 0) => [X + dir * v, Y + d, w.z * (w.root + u)], { up: [0, 1, 0], flip: w.z * dir < 0 }),
          o9 = {
            put,
            s: w.size,
            side: 1,
            paint,
            long: S.wings.long,
            bone(t) {
              const a = step(0.3, 0.6, t);
              return [
                [w.b, 1 - a],
                [w.b + 1, a],
              ];
            },
          };
        if (S.wings.kind === 'feather') featherWing(target, { ...o9, col: (row, t) => (row === 1 ? [0.96, 0.95, 1, 0.5] : row === 2 ? [1, 1, 1, 1] : feathers(t * 0.8)) });
        else skinWing(target, { ...o9, col: (row, t) => (row === 1 ? feathers(0.9) : [0.92, 0.92, 0.92, 1]) });
      }
  }

  // ---- where things of the look are put on
  const ridge = [],
    P = [F.head[0], ...F.neck.slice().reverse(), F.back.at(-1), ...F.back.slice(0, -1).reverse()];
  const brow = map(S.head[0][0] + S.ear[0] * 0.6, S.head[0][1] + S.head[0][2] * 0.96, 1);
  const surf = (c, a) => {
    // from the middle of a circle outwards to the skin
    let r = c[2] * 0.7;
    while (r < c[2] * 1.5 && f(c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r) > 0) r += 0.012;
    return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
  };
  P.forEach((c, i) => {
    const A = P[Math.max(0, i - 1)],
      B9 = P[Math.min(P.length - 1, i + 1)];
    let nx = -(B9[1] - A[1]) * -dir,
      ny = (B9[0] - A[0]) * -dir;
    const l = Math.hypot(nx, ny) || 1;
    nx = (nx / l) * 1;
    ny /= l;
    if (i === 0) {
      ridge.push([brow[0] - ox, brow[1] - oy, hr * 0.5, 0, 1]);
      return;
    }
    const a = Math.atan2(ny, nx),
      p = surf(c, a);
    ridge.push([p[0] - ox, p[1] - oy, c[2] * 0.55, Math.cos(a), Math.sin(a)]);
  });
  const nk = 1 + F.neck.length;
  const ridgeBone = (t) => {
    const q = clamp(t) * (ridge.length - 1),
      i = Math.min(ridge.length - 2, q | 0),
      x = lerp(ridge[i][0], ridge[i + 1][0], q - i) + ox,
      y = lerp(ridge[i][1], ridge[i + 1][1], q - i) + oy;
    return i === 0 && q < 0.4 ? [[2, 1]] : weights(x, y);
  };
  const N = (p) => ({ x: p[0] - ox, y: p[1] - oy });
  return {
    base: { pos: bag.pos, nor: bag.nor, uv: bag.uv, col: bag.col, si: bag.si, sw: bag.sw, tri: bag.tri, coarse: [...coarse, ...bag.tri.slice(from)] },
    bones,
    legs,
    ox,
    oy,
    paw: 0,
    clear: 0,
    weights,
    height: main.height,
    special: 0,
    chain: 0,
    SNAKE: 0,
    stub: false,
    neck: null,
    hipH: map(0, G.y)[1] - oy,
    top: Math.max(b.y1, F.head[0][1] + hr) - oy,
    mx: mid - ox,
    animal: S,
    s,
    more,
    wings,
    joints: { n1: N(F.neck[0]), n2: N(F.neck[Math.max(1, F.neck.length - 1)] || F.neck[0]), head: N([lerp(F.neck.at(-1)[0], hx, 0.5), lerp(F.neck.at(-1)[1], hy, 0.5)]), chest: N(F.back.at(-1)) },
    neckLong: long,
    anchors: {
      s,
      ears: ears.map((l, i) => ({ at: [eb[0] - ox, eb[1] - oy, sides[i] * ez], out: [-dir * 0.12, 1, sides[i] * 0.34], look: [dir * 0.72, 0.05, sides[i] * 0.7], bone: l.bone })),
      earSize: es,
      tail: { at: [tb[0] - ox, tb[1] - oy, 0], back: [-dir, 0], s: ts, bone: tailBone },
      mane: { line: ridge, neck: ridge.slice(0, nk + 1), bone: ridgeBone, s: s * 0.92, head: [hx - ox, hy - oy, hr], size: S.maneSize || 1 },
    },
  };
}
