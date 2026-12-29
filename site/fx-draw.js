// The effect "the next scene is drawn in": a felt marker scribbles the old scene away with the blank page of the next one;
// the sheets change places underneath; then the headings are written and the pictures coloured in. A finger does the
// scribbling itself: what it has pulled is how far the marker has got. The interface is written at the top of fx.js.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const token = (n) => getComputedStyle(document.documentElement).getPropertyValue(`--${n}`).trim();
const COVER = 420;
const NS = 'http://www.w3.org/2000/svg';

// ---------------------------------------------------------------- the blank page of the next scene
function blank(c, leaf, w, h, dpr) { // the grounds of the sheet reached, as they will lie
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const paint = (el, colour, radius = 0) => {
    const r = el.getBoundingClientRect();
    if (r.bottom <= 0 || r.top >= innerHeight) return;
    g.fillStyle = colour;
    g.beginPath(); g.roundRect(r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr + 1, radius * dpr); g.fill();
  };
  g.fillStyle = leaf.style.getPropertyValue('--leaf') || token('paper'); g.fillRect(0, 0, w, h);
  const band = leaf.querySelector('.band');
  if (band) paint(band, token('ink'));
  const sheet = leaf.querySelector('#surface:not([hidden]):not(.away)');
  if (sheet) paint(sheet, token('paper'), 6);
  const foot = leaf.querySelector('footer');
  if (foot) paint(foot, token('ink'));
  return c;
}

// ---------------------------------------------------------------- the marker over the whole screen
let cover = null, under = null;
function host() {
  if (cover) return;
  cover = document.createElement('canvas');
  cover.id = 'draw-cover';
  cover.setAttribute('aria-hidden', 'true');
  under = document.createElement('canvas');
}
function scribblePath(w, h, dir) { // a child colouring in: to and fro, climbing (next) or coming down (back)
  const step = h / 8, m = w * 0.14, pts = [];
  const rows = Math.ceil((h + step * 1.6) / step);
  for (let k = 0; k <= rows; k++) {
    const wob = Math.sin(k * 2.7) * step * 0.16;
    const y = h + step * 0.35 - k * step + wob;
    pts.push([k % 2 ? w + m - Math.abs(wob) * 0.6 : -m + Math.abs(wob) * 0.6, dir > 0 ? y : h - y]);
  }
  // each pass bows a little, as an arm does
  const fine = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    for (let j = 0; j < 8; j++) {
      const t = j / 8;
      fine.push([ax + (bx - ax) * t, ay + (by - ay) * t + Math.sin(Math.PI * t) * step * 0.16 * (i % 2 ? 1 : -1) * dir]);
    }
  }
  fine.push(pts[pts.length - 1]);
  const lengths = [0];
  for (let i = 1; i < fine.length; i++) lengths.push(lengths[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  return { pts: fine, lengths, width: step * 1.9 };
}
function drawMarker(g, x, y, k) {
  g.save();
  g.translate(x, y); g.rotate(0.7); g.scale(k, k);
  g.fillStyle = token('ink'); g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, -18); g.lineTo(7, -18); g.fill();
  g.fillStyle = token('pop'); g.strokeStyle = token('ink'); g.lineWidth = 3;
  g.beginPath(); g.roundRect(-12, -86, 24, 68, 6); g.fill(); g.stroke();
  g.fillStyle = token('ink'); g.beginPath(); g.roundRect(-12, -98, 24, 18, 6); g.fill();
  g.restore();
}
function paintCover(job, p) {
  const g = cover.getContext('2d'), { path, dpr, fill, edge } = job, W = cover.width, H = cover.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, W, H);
  if (p <= 0) return;
  const want = path.lengths[path.lengths.length - 1] * p;
  let i = 1;
  while (i < path.pts.length - 1 && path.lengths[i] < want) i++;
  const [ax, ay] = path.pts[i - 1], [bx, by] = path.pts[i];
  const f = clamp((want - path.lengths[i - 1]) / (path.lengths[i] - path.lengths[i - 1] || 1));
  const tip = [ax + (bx - ax) * f, ay + (by - ay) * f];
  // pass by pass, each with its own rim in the marker's pink lying on the one before (the page painted on may have the
  // very colour of the page it covers: the rim is then all there is to see), so that it reads as scribbling and not as a
  // blind being drawn; the rims are gone by the time the page is full
  g.lineCap = g.lineJoin = 'round';
  const rim = clamp((1 - p) * 2.4), side = clamp(Math.min(innerWidth, innerHeight) * 0.022, 9, 22);
  const all = new Path2D();
  for (let start = 0; start < i; start += 8) {
    const pass = new Path2D(), end = Math.min(start + 8, i - 1);
    pass.moveTo(path.pts[start][0] * dpr, path.pts[start][1] * dpr);
    for (let j = start + 1; j <= end; j++) pass.lineTo(path.pts[j][0] * dpr, path.pts[j][1] * dpr);
    if (start + 8 >= i) pass.lineTo(tip[0] * dpr, tip[1] * dpr);
    g.lineCap = 'butt'; g.globalAlpha = rim; g.strokeStyle = job.rim; g.lineWidth = (path.width + 2 * side) * dpr; g.stroke(pass);
    g.lineCap = 'round'; g.globalAlpha = 1; g.strokeStyle = fill; g.lineWidth = path.width * dpr; g.stroke(pass);
    all.addPath(pass);
  }
  // the streaks a felt tip leaves
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.strokeStyle = edge; g.lineWidth = 2.5 * dpr;
  for (const [off, a] of [[-0.27, 0.16], [0.08, 0.1], [0.31, 0.14]]) {
    g.globalAlpha = a * clamp((1 - p) * 2.2);
    g.setTransform(1, 0, 0, 1, 0, off * path.width * dpr);
    g.stroke(all);
  }
  g.restore();
  if (p < 0.985) drawMarker(g, clamp(tip[0], 18, innerWidth - 40) * dpr, clamp(tip[1], 70, innerHeight - 6) * dpr, dpr * (innerWidth < 640 ? 0.95 : 1.3));
}

function fillCover({ fill }) { // the last corners between the strokes
  const g = cover.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = fill; g.fillRect(0, 0, cover.width, cover.height);
}

// ---------------------------------------------------------------- what is written and coloured in once it is there
let drawn = []; // { anim, el }
function clearDrawn() {
  for (const d of drawn) { d.anim?.cancel(); d.el?.remove(); }
  drawn = [];
}
const seen = (el) => {
  const r = el.getBoundingClientRect();
  return r.width > 2 && r.height > 2 && r.bottom > 4 && r.top < innerHeight - 4 && getComputedStyle(el).visibility !== 'hidden';
};
function play(el, frames, opts) {
  const anim = el.animate(frames, { fill: 'backwards', easing: 'linear', ...opts });
  drawn.push({ anim });
  return anim;
}
function lines(el) { // the lines of its text, in its own pixels
  const box = el.getBoundingClientRect(), range = document.createRange();
  range.selectNodeContents(el);
  const out = [];
  for (const r of [...range.getClientRects()].sort((a, b) => a.top - b.top)) {
    if (r.width < 2) continue;
    const mid = r.top + r.height / 2 - box.top, last = out[out.length - 1];
    if (last && Math.abs(mid - last.mid) < r.height * 0.5) { last.x0 = Math.min(last.x0, r.left - box.left); last.x1 = Math.max(last.x1, r.right - box.left); }
    else out.push({ mid, x0: r.left - box.left, x1: r.right - box.left });
  }
  return out;
}
function nib() {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', 'draw-nib'); s.setAttribute('viewBox', '-13 -100 26 100'); s.setAttribute('aria-hidden', 'true');
  const part = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); s.append(e); };
  part('path', { d: 'M0 0L-7-18H7Z', fill: token('ink') });
  part('rect', { x: -12, y: -86, width: 24, height: 68, rx: 6, fill: token('pop'), stroke: token('ink'), 'stroke-width': 3 });
  part('rect', { x: -12, y: -98, width: 24, height: 18, rx: 6, fill: token('ink') });
  document.body.append(s);
  drawn.push({ el: s });
  return s;
}
// Written: line after line, left to right, with a ragged front; `pen` gives it a marker that does the writing.
function write(el, delay, ms, pen) {
  const rows = lines(el);
  if (!rows.length) return wipe(el, delay, ms);
  const box = el.getBoundingClientRect(), n = rows.length, lh = box.height / n, E = Math.max(24, lh * 0.45), j = lh * 0.22;
  const left = -E, right = box.width + E;
  const shape = (xs) => {
    const p = [`${left}px ${-E}px`];
    xs.forEach((x, i) => {
      const y0 = i ? i * lh : -E, y1 = i === n - 1 ? box.height + E : (i + 1) * lh;
      p.push(`${x}px ${y0}px`, `${x + j}px ${y0 + (y1 - y0) * 0.3}px`, `${x - j}px ${y0 + (y1 - y0) * 0.65}px`, `${x}px ${y1}px`);
    });
    p.push(`${left}px ${box.height + E}px`);
    return `polygon(${p.join(',')})`;
  };
  const widths = rows.map((r) => r.x1 - r.x0), all = widths.reduce((a, b) => a + b, 0);
  const frames = [{ offset: 0, clipPath: shape(rows.map(() => left - j)) }];
  let done = 0;
  rows.forEach((r, i) => {
    const at = done / all;
    done += widths[i];
    if (i) frames.push({ offset: at + 0.001, clipPath: shape(rows.map((q, k) => (k < i ? right : k === i ? r.x0 - j : left - j))) });
    frames.push({ offset: Math.min(1, done / all), clipPath: shape(rows.map((q, k) => (k < i ? right : k === i ? (i === n - 1 ? right : r.x1 + j) : left - j))) });
  });
  play(el, frames, { delay, duration: ms });
  if (pen) {
    const m = nib(), path = [];
    done = 0;
    rows.forEach((r, i) => {
      const at = done / all, span = widths[i] / all;
      done += widths[i];
      for (let k = 0; k <= 6; k++) {
        const x = box.left + r.x0 + (r.x1 - r.x0) * (k / 6), y = box.top + lh * i + lh * (k % 2 ? 0.25 : 0.78);
        path.push({ offset: clamp(at + span * (k / 6) * 0.999 + (i ? 0.001 : 0)), transform: `translate(${x - 13}px, ${y - 100}px) rotate(38deg)` });
      }
    });
    path[path.length - 1].offset = 1;
    const a = play(m, path, { delay, duration: ms, fill: 'both' });
    a.finished.then(() => m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: 'forwards' }).finished).then(() => m.remove()).catch(() => {});
  }
}
function wipe(el, delay, ms) {
  play(el, [{ clipPath: 'inset(-30% 104% -30% -4%)' }, { clipPath: 'inset(-30% -4% -30% -4%)' }], { delay, duration: ms, easing: 'cubic-bezier(.3,.6,.4,1)' });
}
// A picture: its outline is drawn first, then it is coloured in, corner to corner, with a jagged front.
function colourIn(el, delay, ms) {
  const r = el.getBoundingClientRect(), w = r.width, h = r.height, teeth = 9, T = Math.min(w, h) * 0.13;
  const front = (s) => {
    const p = [`${-T}px ${-T}px`];
    for (let i = 0; i <= teeth * 2; i++) {
      const u = i / (teeth * 2), along = -T + u * (w + h), bite = i % 2 ? T : -T;
      p.push(`${s - along + bite}px ${along + bite}px`);
    }
    return `polygon(${p.join(',')})`;
  };
  play(el, [{ clipPath: front(-2 * T) }, { clipPath: front(w + h + 3 * T) }], { delay: delay + ms * 0.2, duration: ms * 0.8, easing: 'cubic-bezier(.35,.4,.5,1)' });
  const svg = document.createElementNS(NS, 'svg'), path = document.createElementNS(NS, 'path');
  svg.setAttribute('class', 'draw-frame'); svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', `M14 3C${w * 0.35} -3 ${w * 0.65} 7 ${w - 12} 2Q${w + 2} 3 ${w - 2} 18C${w + 4} ${h * 0.4} ${w - 6} ${h * 0.7} ${w - 1} ${h - 14}Q${w - 2} ${h + 1} ${w - 18} ${h - 2}C${w * 0.6} ${h + 4} ${w * 0.3} ${h - 6} 12 ${h - 1}Q-1 ${h - 2} 3 ${h - 17}C-3 ${h * 0.6} 6 ${h * 0.3} 1 15Q2 1 24 4`);
  path.setAttribute('pathLength', '1');
  path.style.strokeDasharray = '1 1';
  svg.append(path);
  svg.style.transform = `translate(${r.left}px, ${r.top}px)`;
  document.body.append(svg);
  drawn.push({ el: svg });
  play(path, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { delay, duration: ms * 0.55, fill: 'both' });
  svg.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { delay, duration: ms * 1.2, fill: 'forwards' }).finished.then(() => svg.remove()).catch(() => {});
}
function drawIn(leaf) {
  clearDrawn();
  const s = leaf.querySelector('.scene');
  const pick = (sel) => [...leaf.querySelectorAll(sel)].filter(seen);
  const heads = s.matches('.hero') ? pick('.word') : pick('h2, .proof');
  heads.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
  heads.forEach((el, i) => write(el, i * 80, i ? 200 : 240, i === 0 && !s.matches('.hero')));
  pick('img:not(.still)').forEach((el, i) => colourIn(el, 20 + i * 35, 300));
  pick('h3, .point, .pay .no, .points li.on p').forEach((el, i) => write(el, 60 + Math.min(i, 6) * 30, 200));
  pick(s.matches('.hero') ? '.pitch > *' : 'p:not(.proof, .no, .points p), .store, .social, .foot nav, .brand').forEach((el, i) => wipe(el, 80 + Math.min(i, 6) * 25, 210));
}

export default {
  change(from, to, direction, onProgress) {
    host();
    clearDrawn(); // what the last change was still writing is simply there now
    const dpr = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
    cover.width = w; cover.height = h;
    blank(under, to, w, h, dpr);
    const dark = to.querySelector('.close');
    const job = { dpr, path: scribblePath(innerWidth, innerHeight, direction), fill: cover.getContext('2d').createPattern(under, 'no-repeat'), edge: token(dark ? 'pop' : 'ink'), rim: token('pop') };
    document.body.append(cover);
    let p = 0, raf = 0, answer = null, arrived = false;
    const set = (v) => { p = v; paintCover(job, ease(p)); onProgress(p); };
    const stop = () => { cancelAnimationFrame(raf); answer?.(false); answer = null; };
    return {
      // the finger scribbles most of the page; letting go finishes it
      drag(k) { stop(); set(clamp(k) * 0.8); },
      run(goal) {
        stop();
        const start = p, ms = Math.max(120, COVER * Math.abs(goal - start));
        return new Promise((resolve) => {
          let t0 = 0, held = false;
          answer = resolve;
          const frame = (now) => {
            t0 ||= now;
            const k = clamp((now - t0) / ms);
            set(start + (goal - start) * k);
            if (k < 1) { raf = requestAnimationFrame(frame); return; }
            if (goal && !held) { held = true; fillCover(job); raf = requestAnimationFrame(frame); return; } // one picture of a full page
            answer = null;
            if (goal) { // the sheets change places under the full page, and the drawing begins
              arrived = true;
              from.classList.remove('on');
              to.classList.add('on');
              cover.remove();
              drawIn(to);
            }
            resolve(true);
          };
          raf = requestAnimationFrame(frame);
        });
      },
      destroy() { stop(); cover.remove(); if (!arrived) clearDrawn(); },
    };
  },
};
