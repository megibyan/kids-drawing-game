// Runs inside the page of the real game (shoot.mjs sends it there). Helpers to draw like a child, and the six scenes. No names, no photos.
// Everything goes through the game's own artFrom / kit.add, so what is seen is what the game makes of these lines.
window.ST = (() => {
  const TAU = Math.PI * 2;
  /** A line as a small hand draws it: many points, a slow wander and a little tremble. */
  const wob = (p, a = 0.018, seed = 0) => {
    const o = [];
    let j = seed * 7;
    for (let i = 1; i < p.length; i++) {
      const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.max(1, Math.round(d / 0.03));
      for (let k = 0; k < n; k++, j++) o.push([p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / n, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / n]);
    }
    o.push(p.at(-1));
    return o.map(([x, y], i) => [x + a * Math.sin(i * 0.23 + seed) + a * 0.35 * Math.sin(i * 0.9 + seed * 2), y + a * Math.cos(i * 0.19 + seed * 3) + a * 0.35 * Math.cos(i * 1.1)]);
  };
  const shut = (p) => [...p, p[0]],
    ring = (x, y, r, ry = r, n = 26, gap = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = gap + (i / n) * (TAU - gap); return [x + Math.sin(a) * r, y + Math.cos(a) * ry]; });
  const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
  /** Crayon: strokes to and fro that do not quite reach the edges. */
  const crayon = (g, c, x, y, w, h, { ang = 0.6, step = 0.07, wide = 0.075, seed = 5, alpha = 1 } = {}) => {
    const R = rnd(seed + 11);
    g.save();
    g.translate(x, y); g.rotate(ang); g.strokeStyle = c; g.globalAlpha = alpha; g.lineWidth = wide; g.lineCap = g.lineJoin = 'round';
    g.beginPath();
    for (let t = -h, i = 0; t <= h; t += step, i++) { const q = w * Math.sqrt(Math.max(0, 1 - (t / h) ** 2)) * (0.82 + R() * 0.25); g.lineTo(i % 2 ? q : -q, t); }
    g.stroke(); g.restore();
  };
  const spots = (c, l, r = 0.09, seed = 3) => (g) => { const R = rnd(seed); g.fillStyle = c; for (const [x, y, k = 1] of l) { g.beginPath(); for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU, q = r * k * (0.86 + 0.25 * R()); g.lineTo(x + Math.sin(a) * q, y + Math.cos(a) * q); } g.fill(); } };
  const bars = (c, l, w = 0.07) => (g) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; for (const [a, b, d, e] of l) { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + d) / 2 + 0.03, (b + e) / 2 + 0.02, d, e); g.stroke(); } };
  const all = (...f) => (g) => f.forEach((q) => q(g));
  const kit = () => G.kit;
  function art(lines, base, paint, o = {}) {
    const a = kit().artFrom(lines, { tidy: 0.03, fine: 0.5, base, ...o });
    if (paint) { const g = a.tex.getContext('2d'); g.save(); g.translate(256, 256); g.scale(512 / 2.3, -512 / 2.3); paint(g, a); g.restore(); }
    return a;
  }
  const clear = () => [...kit().things].forEach((t) => kit().remove(t));
  const quiet = (bare) => {
    const k = kit(), s = document.createElement('style');
    k.choose(null); k.tray(null);
    s.id = 'st'; s.textContent = `.xt .g,[data-sign]{visibility:hidden!important}` + (bare ? '.xt [data-act],.xt .row,.xt .time,.xt [data-time],.xt button{visibility:hidden!important}' : '');
    document.head.append(s);
  };
  /** The glass shows this part of the picture: middle x, middle y, share of the height. */
  const crop = ([x, y, z]) => { const W = innerWidth, H = innerHeight; kit().cam.setViewOffset(W, H, W * x - (W * z) / 2, H * y - (H * z) / 2, W * z, H * z); };
  const pads = matchMedia('(min-width:700px)').matches;
  /** For the picture the place is drawn as sharp as the glass is; a busy Mac must not make it poorer. */
  const sharp = () => { const k = kit(); if (k && k.view) k.view.resize(k.W, k.H, (devicePixelRatio * innerWidth) / k.W); };
  /** Stands still here, turned so (0 = to the right, PI / 2 = to the viewer), and looks at the viewer. */
  const stand = (t, x, z, h, pose = 'photo') => {
    const k = kit(), b = k.body(t), c = b.friend || b.c;
    if (!c.free9) { // nobody pushes it from here
      const u = c.update.bind(c), own = { bounds: { value: { x0: -9, x1: 9, z0: -9, z1: 9 } }, avoid: { value: [] }, others: { value: [] }, finger: { value: null }, viewer: { get: () => c.eye9 } };
      c.free9 = 1; c.update = (dt, w) => { [c.x, c.z, c.heading] = c.at9; c.go = null; u(dt, Object.create(w, own)); };
    }
    c.at9 = [x, z, h];
    const q = h + (Math.PI / 2 - h) * 0.35; // the head turns a little towards us, not all the way
    c.eye9 = { x: x + Math.cos(q) * 9, y: 1.6, z: z + Math.sin(q) * 9 };
    c.hold = true; c.go = null; t.x = x; t.z = z;
    c.place(x, z, h); c.pose(pose);
    return c;
  };
  return { stand, wob, shut, ring, crayon, spots, bars, all, art, clear, quiet, crop, sharp, pad: pads, rnd, TAU };
})();
