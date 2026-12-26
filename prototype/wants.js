// "What shall it be?" for every world: dotted shapes to draw along, and the help that makes a real thing of a few open lines. No imports: tests load it in node.
// Paper units as in worldkit.js: -1..1, y up.
//
//   const W = makeWants({ crown: WANT, ... }, { names: { crown: 'A crown' }, free: '<svg>', more: '<svg>', head: 0.3 })
//   WANT  { lines: [[[x, y], ...], ...] dotted lines (a line of 2 points is a stick), c: colour of the little picture, focus: [x, y, half height] looked at
//           closely, one: 1 no other half, view: 'back' group for the tray, band: 1 a zigzag gets a band under it, as: 'as drawn', never closed }
//   W.table  W.for(view)  W.pic(pic, id)  W.of(job, kit) -> id | null (kept in data.want)  W.tray(kit, view, start)  start(id | null)
//   In a PART of the kit: twin: true, mend: W.mend, focus: W.focus, under: W.guide, neat: (p, t, f, job, kit) => tidyShape(W.pull(p, t, f, job, kit), t).
//   Begin the job with { twin: W.twin(id), data: { want: id } }
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]),
  ring = (x, y, rx, ry) => Array.from({ length: 25 }, (_, i) => [x + Math.sin((i / 24) * Math.PI * 2) * rx, y + Math.cos((i / 24) * Math.PI * 2) * ry]),
  both = (half) => [...half, ...half.map(([x, y]) => [-x, y]).reverse()], // from the middle on top round the left side to the middle below, and back
  star = (x, y, r) => Array.from({ length: 11 }, (_, i) => [x + Math.sin((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r), y + Math.cos((i * Math.PI) / 5) * (i % 2 ? r * 0.45 : r)]);


/** The little picture of a button is the same shape that will lie dotted on the child. */
export function wantPic(pic, w) {
  const all = w.lines.flat(),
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
/** w: the WANT, or nothing for the free pencil; head: above this height a free zigzag gets a band as well. */
export function mend(strokes, w = null, head = 9) {
  if (w && w.as) return strokes;
  const S = strokes.filter((s) => s.length > 1);
  if (!S.length) return strokes;
  const B = box(S.flat()),
    size = Math.max(B.w, B.h),
    shut = (s) => {
      const b = box(s);
      return gap(s[0], s[s.length - 1]) < 0.3 * Math.max(b.w, b.h) && area(s) > 0.2 * b.w * b.h;
    };
  if (size < (w ? 0.1 : 0.26)) return strokes;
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
      onHead = w ? w.band : (b.y0 + b.y1) / 2 > head && gap(a, z) > 0.6 * b.w;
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
export function magnet(points, t, frame, w) {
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
/** The dotted shape on the paper. */
export function drawGuide(x, P, w, now = 0) {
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

/** How many buttons stand side by side; the same sums as in the style sheet of the kit. */
export const perRow = (kit) => Math.floor(kit.port ? (kit.W - 1) / 111 : kit.H < 720 ? (kit.W - 215) / 95 : (kit.W - 11) / 113);

export function makeWants(table, { names = {}, free = '', more = '', pic = (s) => s, head = 9 } = {}) {
  const of = (job, kit) => (job && job.data && job.data.want) || (job && job.id && kit && ((kit.find(job.id) || {}).data || {}).want) || null,
    at = (job, kit) => table[of(job, kit)] || null;
  const list = (view = 'front') => Object.keys(table).filter((k) => (table[k].view || 'front') === view);
  /** The free pencil comes first; every other picture lies dotted on the paper to draw along, or to draw differently. */
  function tray(kit, view, start, page = 0) {
    const n = perRow(kit),
      cells = (kit.port ? n * 2 : n) - 1, // the way back takes one
      all = [
        { id: 'want-free', name: 'Draw whatever you like', pic: free, bg: '#fff1c4', tap: () => start(null) },
        ...list(view).map((id) => ({ id: 'want-' + id, name: names[id], pic: wantPic(pic, table[id]), tap: () => start(id) })),
      ];
    if (all.length <= cells) return kit.tray(all);
    const size = cells - 1,
      at9 = page > Math.ceil(all.length / size) - 1 ? 0 : page;
    kit.tray([...all.slice(at9 * size, (at9 + 1) * size), { id: 'want-more', name: 'More to draw', pic: more, bg: '#fff1c4', tap: () => tray(kit, view, start, at9 + 1) }]);
  }
  return {
    table,
    for: list,
    of,
    tray,
    twin: (id) => !!table[id] && !table[id].one,
    pic: (id) => wantPic(pic, table[id]),
    /** For a PART whose own `neat` does more, use these three. */
    pull: (p, t, f, job, kit) => magnet(p, t, f, at(job, kit)),
    mend: (s, job, kit) => mend(s, at(job, kit), head),
    guide: (x, P, job, kit) => drawGuide(x, P, at(job, kit), kit.calm ? 0 : performance.now() / 1000),
    focus: (job, kit) => (at(job, kit) || {}).focus,
  };
}
