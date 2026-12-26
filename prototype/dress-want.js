// "What shall it be?" for clothes: the shapes that lie dotted on the child. How they are drawn and helped is in wants.js.
// Paper units as in worldkit.js: -1..1, y up, the middle of the paper lies at the middle of the child.

const ring = (x, y, rx, ry) => Array.from({ length: 25 }, (_, i) => [x + Math.sin((i / 24) * Math.PI * 2) * rx, y + Math.cos((i / 24) * Math.PI * 2) * ry]),
  both = (half) => [...half, ...half.map(([x, y]) => [-x, y]).reverse()], // from the middle on top round the left side to the middle below, and back
  star = (x, y, r) => Array.from({ length: 11 }, (_, i) => [x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r), y + Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)]);

/** slot: where it is worn; focus: [x, y, half height] of the part of the child that is looked at closely; c: colour of the little picture. */
export const WANTS = {
  dress: { slot: 'body', c: '#ff7eb6', focus: [0, -0.3, 0.72], lines: [both([[0, 0.03], [-0.12, 0.08], [-0.3, 0.02], [-0.32, -0.09], [-0.17, -0.07], [-0.15, -0.22], [-0.4, -0.64], [0, -0.68]])] },
  crown: { slot: 'head', band: 1, c: '#ffc93d', focus: [0, 0.48, 0.56], lines: [both([[0, 0.86], [-0.15, 0.62], [-0.31, 0.8], [-0.26, 0.44], [0, 0.42]])] },
  trousers: { slot: 'body', c: '#4a8cff', focus: [0, -0.46, 0.5], lines: [both([[0, -0.2], [-0.17, -0.2], [-0.22, -0.74], [-0.045, -0.75], [0, -0.42]])] },
  top: { slot: 'body', c: '#3dbb7a', focus: [0, -0.12, 0.52], lines: [both([[0, 0.03], [-0.11, 0.08], [-0.42, -0.02], [-0.38, -0.16], [-0.18, -0.08], [-0.18, -0.34], [0, -0.35]])] },
  skirt: { slot: 'body', c: '#a56bea', focus: [0, -0.42, 0.5], lines: [both([[0, -0.2], [-0.16, -0.2], [-0.38, -0.56], [0, -0.61]])] },
  hat: { slot: 'head', c: '#6a55d8', focus: [0, 0.55, 0.62], lines: [both([[0, 1.02], [-0.2, 0.52], [-0.38, 0.43], [0, 0.38]])] },
  mask: { slot: 'face', c: '#ff8a1f', focus: [0, 0.3, 0.5], lines: [both([[0, 0.34], [-0.12, 0.38], [-0.3, 0.42], [-0.25, 0.21], [-0.11, 0.17], [0, 0.23]])] },
  shoes: { slot: 'body', c: '#e8505a', focus: [0, -0.7, 0.34], lines: [ring(-0.12, -0.83, 0.085, 0.075), ring(0.12, -0.83, 0.085, 0.075)] },
  wand: { slot: 'hand', c: '#ffc93d', focus: [0.2, 0, 0.62], one: 1, as: 1, lines: [star(0.46, 0.2, 0.15), [[0.46, 0.13], [0.45, -0.4]]] },
  cape: { slot: 'back', view: 'back', c: '#e8505a', focus: [0, -0.32, 0.72], lines: [both([[0, 0.07], [-0.14, 0.07], [-0.3, -0.35], [-0.44, -0.74], [-0.2, -0.68], [0, -0.78]])] },
  wings: { slot: 'wings', view: 'back', c: '#63c7ff', focus: [0, 0, 0.72], lines: [both([[0, -0.05], [-0.25, 0.3], [-0.58, 0.35], [-0.55, 0.05], [-0.36, -0.05], [-0.5, -0.3], [-0.25, -0.36], [0, -0.13]])] },
};
