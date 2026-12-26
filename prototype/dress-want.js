// "What shall it be?" Dotted shapes to draw along, right on the child, and the help that makes a real crown of a few open lines.
// Paper units as in worldkit.js: -1..1, y up, the middle of the paper lies at the middle of the child.

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  ring = (x, y, rx, ry) => Array.from({ length: 25 }, (_, i) => [x + Math.sin((i / 24) * Math.PI * 2) * rx, y + Math.cos((i / 24) * Math.PI * 2) * ry]),
  both = (half) => [...half, ...half.map(([x, y]) => [-x, y]).reverse()], // from the middle on top round the left side to the middle below, and back
  star = (x, y, r) => Array.from({ length: 11 }, (_, i) => [x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r), y + Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)]);

/** slot: where it is worn; focus: [x, y, half height] of the part of the child that is looked at closely; c: colour of the little picture. */
export const WANTS = {
  dress: { slot: 'body', c: '#ff7eb6', focus: [0, -0.3, 0.72], lines: [both([[0, 0.03], [-0.12, 0.08], [-0.3, 0.02], [-0.32, -0.09], [-0.17, -0.07], [-0.15, -0.22], [-0.4, -0.64], [0, -0.68]])] },
  crown: { slot: 'head', c: '#ffc93d', focus: [0, 0.48, 0.56], lines: [both([[0, 0.86], [-0.15, 0.62], [-0.31, 0.8], [-0.26, 0.44], [0, 0.42]])] },
  trousers: { slot: 'body', c: '#4a8cff', focus: [0, -0.46, 0.5], lines: [both([[0, -0.2], [-0.17, -0.2], [-0.22, -0.74], [-0.045, -0.75], [0, -0.42]])] },
  top: { slot: 'body', c: '#3dbb7a', focus: [0, -0.12, 0.52], lines: [both([[0, 0.03], [-0.11, 0.08], [-0.42, -0.02], [-0.38, -0.16], [-0.18, -0.08], [-0.18, -0.34], [0, -0.35]])] },
  skirt: { slot: 'body', c: '#a56bea', focus: [0, -0.42, 0.5], lines: [both([[0, -0.2], [-0.16, -0.2], [-0.38, -0.56], [0, -0.61]])] },
  hat: { slot: 'head', c: '#6a55d8', focus: [0, 0.55, 0.62], lines: [both([[0, 1.02], [-0.2, 0.52], [-0.38, 0.43], [0, 0.38]])] },
  mask: { slot: 'face', c: '#ff8a1f', focus: [0, 0.3, 0.5], lines: [both([[0, 0.34], [-0.12, 0.38], [-0.3, 0.42], [-0.25, 0.21], [-0.11, 0.17], [0, 0.23]])] },
  shoes: { slot: 'body', c: '#e8505a', focus: [0, -0.7, 0.34], lines: [ring(-0.12, -0.83, 0.085, 0.075), ring(0.12, -0.83, 0.085, 0.075)] },
  wand: { slot: 'hand', c: '#ffc93d', focus: [0.2, 0, 0.62], one: 1, lines: [star(0.46, 0.2, 0.15), [[0.46, 0.13], [0.45, -0.4]]] },
  cape: { slot: 'back', view: 'back', c: '#e8505a', focus: [0, -0.32, 0.72], lines: [both([[0, 0.07], [-0.14, 0.07], [-0.3, -0.35], [-0.44, -0.74], [-0.2, -0.68], [0, -0.78]])] },
  wings: { slot: 'wings', view: 'back', c: '#63c7ff', focus: [0, 0, 0.72], lines: [both([[0, -0.05], [-0.25, 0.3], [-0.58, 0.35], [-0.55, 0.05], [-0.36, -0.05], [-0.5, -0.3], [-0.25, -0.36], [0, -0.13]])] },
};
export const wantsFor = (view) => Object.keys(WANTS).filter((k) => (WANTS[k].view || 'front') === view);

/** The little picture of a button is the same shape that will lie dotted on the child. */
export function wantPic(pic, id) {
  const w = WANTS[id],
    all = w.lines.flat(),
    xs = all.map((p) => p[0]),
    ys = all.map((p) => p[1]),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys),
    k = 36 / Math.max(x1 - x0, y1 - y0),
    d = (l) => 'M' + l.map(([x, y]) => (24 + (x - (x0 + x1) / 2) * k).toFixed(1) + ' ' + (24 - (y - (y0 + y1) / 2) * k).toFixed(1)).join('L');
  return pic([...w.lines].reverse().map((l) => (l.length > 2 ? `<path d="${d(l)}z" fill="${w.c}" stroke="#1b2a63" stroke-width="2.600" stroke-linejoin="round"/>` : `<path d="${d(l)}" stroke="#1b2a63" stroke-width="5" stroke-linecap="round"/>`)).join(''));
}

const area = (p) => {
    let a = 0;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1];
    return Math.abs(a / 2);
  },
  box = (p) => {
    let a = 1e9,
      b = -1e9,
      c = 1e9,
      d = -1e9;
    for (const [x, y] of p) {
      a = Math.min(a, x);
      b = Math.max(b, x);
      c = Math.min(c, y);
      d = Math.max(d, y);
    }
    return { x0: a, x1: b, y0: c, y1: d, w: b - a, h: d - c };
  };
/**
 * Nobody sews with wire: lines that were left open are closed, the way the child surely meant it. Ends that lie near each other are joined,
 * the open side gets a straight edge, and a zigzag on the head gets a band under it, so that it is a crown and not a row of wires.
 * What is inside a finished shape, and small signs, letters and sticks, stay as they were drawn.
 */
export function mend(strokes, want) {
  if (want === 'wand') return strokes;
  const S = strokes.filter((s) => s.length > 1);
  if (!S.length) return strokes;
  const B = box(S.flat()),
    size = Math.max(B.w, B.h),
    shut = (s) => {
      const b = box(s);
      return gap(s[0], s[s.length - 1]) < 0.3 * Math.max(b.w, b.h) && area(s) > 0.2 * b.w * b.h;
    };
  if (size < (want ? 0.1 : 0.26)) return strokes;
  if (S.some((s) => shut(s) && box(s).w * box(s).h > 0.7 * B.w * B.h)) return strokes;
  const done = strokes.filter((s) => s.length < 2 || shut(s)),
    open = S.filter((s) => !shut(s)).map((s) => s.slice());
  // ends that lie near each other, the nearest first
  for (;;) {
    let best = [0.17 * size];
    for (let i = 0; i < open.length; i++)
      for (let j = i + 1; j < open.length; j++)
        for (const a of [0, 1])
          for (const b of [0, 1]) {
            const d = gap(a ? open[i][open[i].length - 1] : open[i][0], b ? open[j][open[j].length - 1] : open[j][0]);
            if (d < best[0]) best = [d, i, j, a, b];
          }
    if (best.length < 2) break;
    const [, i, j, a, b] = best,
      p = a ? open[i] : open[i].slice().reverse(),
      q = b ? open[j].slice().reverse() : open[j];
    open.splice(j, 1);
    open[i] = [...p, ...q];
    if (shut(open[i])) done.push([...open[i], open[i][0]]), open.splice(i, 1);
  }
  for (const s of open) {
    const b = box(s),
      a = s[0],
      z = s[s.length - 1];
    if (b.w * b.h < 0.3 * B.w * B.h || b.w < 0.12 || b.h < 0.05 || area(s) < 0.16 * b.w * b.h) {
      done.push(s);
      continue;
    }
    const foot = b.y0 + 0.3 * b.h,
      onHead = want ? want === 'crown' : (b.y0 + b.y1) / 2 > 0.3 && gap(a, z) > 0.6 * b.w;
    let dips = 0;
    for (let i = 3; i < s.length - 3; i++) if (s[i][1] < foot && s[i][1] <= s[i - 3][1] && s[i][1] < s[i + 3][1]) dips++, (i += 3);
    if (onHead && dips && a[1] < foot && z[1] < foot) {
      const y = b.y0 - Math.max(0.05, 0.32 * b.h);
      done.push([...s, [z[0], y], [a[0], y], a]);
    } else done.push([...s, a]);
  }
  return done;
}

/** Along the dotted line a shaky hand is drawn to it, further away the child's own idea stays. t: how much help the grown-ups have set. */
export function magnet(points, t, frame, want) {
  const w = WANTS[want];
  if (!w || t <= 0) return points;
  const h = t < 0.06 ? (t / 0.06) * 0.5 : 0.5 + (0.5 * (t - 0.06)) / 0.94, // .06 is 'a little help' for clothes
    reach = 0.05 + 0.15 * h,
    pull = Math.min(1, h * 1.5),
    segs = [];
  for (const l of w.lines) for (let i = 1; i < l.length + (l.length > 2 ? 1 : 0); i++) segs.push([l[i - 1], l[i % l.length]]);
  return points.map(([u, v]) => {
    const x = frame.x + u * frame.s,
      y = frame.y + v * frame.s;
    let d = 9,
      bx = x,
      by = y;
    for (const [[x1, y1], [x2, y2]] of segs) {
      const dx = x2 - x1,
        dy = y2 - y1,
        k = clamp(((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1e-9)),
        qx = x1 + k * dx,
        qy = y1 + k * dy,
        g = Math.hypot(x - qx, y - qy);
      if (g < d) [d, bx, by] = [g, qx, qy];
    }
    const f = clamp((1 - d / reach) * 2) * pull;
    return [u + ((bx - x) * f) / frame.s, v + ((by - y) * f) / frame.s];
  });
}
/** The dotted shape on the child. */
export function drawGuide(x, P, want, now = 0) {
  const w = WANTS[want];
  if (!w) return;
  x.lineCap = x.lineJoin = 'round';
  for (const [c, n] of [
    ['rgba(27,42,99,.55)', 11],
    ['#fff', 7],
  ]) {
    x.strokeStyle = c;
    x.lineWidth = n;
    x.setLineDash([0.1, 17]);
    x.lineDashOffset = -now * 9;
    for (const l of w.lines) {
      x.beginPath();
      l.forEach(([a, b]) => x.lineTo(P.x + a * P.r, P.y - b * P.r));
      if (l.length > 2) x.closePath();
      x.stroke();
    }
  }
  x.setLineDash([]);
}
