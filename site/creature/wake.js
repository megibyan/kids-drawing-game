// What the home page's sheet needs of the game: a drawn line in, a creature out. site/build.mjs bundles this with the
// game's own code from prototype/ and three.js into site/out/creature.js. Everything in that file is readable by anyone.
import * as THREE from 'three';
import { bodyFromStrokes, tidyShape } from '../../prototype/lab.js';
import { readInside, inkRelief } from '../../prototype/relief.js';
import { readCreature, animalOf, isAnimal, makeCreature } from '../../prototype/creatures.js';

export { THREE };
const FILLS = ['#ffd23d', '#ff9a3c', '#ffe066', '#ff8fb0'];

const bounds = (s) => {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x0, x1, y0, y1, big: Math.max(x1 - x0, y1 - y0) };
};

/** strokes: [[[x,y],...]] in world units, y up. -> { creature, floor, cx, size, plan }
 *  In steps: it yields between the heavy parts, so that the page can let a picture through in between. */
export function* waking(strokes, { color = '#1fc59f', kind = 'dino', calm = false, want = null, ink: INK = '#000' } = {}) {
  const B = bodyFromStrokes(strokes.map((s) => s.map(([x, y]) => [x * 300, y * 300])), 0);
  yield;
  const f = B.fit, q = 1 / (f.k * 300), at = { x: -f.x * q, y: -f.y * q, s: q };
  const points = tidyShape(B.points, 0.1);
  // the sheet's own demonstration (want) keeps its three circles as plain circles: no raised relief over them
  const relief = B.inside.length && !want ? readInside(B.inside, B.own, points, false) : null;
  const tex = document.createElement('canvas');
  tex.width = tex.height = 512;
  const g = tex.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, 512, 512);
  const px = ([u, v]) => [(u / 2.3 + 0.5) * 512, (0.5 - v / 2.3) * 512];
  // closed shapes drawn inside get a colour of their own, as a child would fill them
  let n = 0;
  for (const s of B.inside) {
    if (s.length < 6) continue;
    const a = s[0], b = s[s.length - 1], { big } = bounds(s);
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.45 * big || big > 1) continue;
    g.fillStyle = FILLS[n++ % FILLS.length];
    g.beginPath(); s.forEach((p) => g.lineTo(...px(p))); g.closePath(); g.fill();
  }
  g.strokeStyle = INK;
  g.lineWidth = 9;
  g.lineCap = g.lineJoin = 'round';
  for (const s of B.inside) { g.beginPath(); s.forEach((p) => g.lineTo(...px(p))); g.stroke(); }
  if (relief) { try { inkRelief(g, relief, INK); } catch {} }
  // Small marks high up are meant as eyes; anything else drawn inside stays where it was drawn, and the face goes on the head.
  const body = bounds(points);
  const eyes = B.inside.length > 0 && B.inside.length <= 3 && B.inside.every((s) => {
    const b = bounds(s);
    return b.big < 0.2 && (b.y0 + b.y1) / 2 > body.y0 + (body.y1 - body.y0) * 0.55;
  });
  yield;
  // the drawing first (side on for an animal), then the animal made of it: the same plan as readCreature(..., { want })
  const animal = !!want && isAnimal(want);
  let plan = readCreature(points, eyes ? relief : null, tex, { view: animal ? 'side' : null });
  yield;
  if (animal) { plan = animalOf(plan, want); yield; }
  const creature = makeCreature(plan, { kind, size: at.s, texture: tex, calm, want, look: want ? undefined : { coat: 2 } });
  return { creature, size: at.s, cx: at.x + creature.ox * at.s, floor: at.y + plan.box.y0 * at.s, plan };
}
