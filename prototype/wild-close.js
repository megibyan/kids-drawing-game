// One friend comes close and stands still: the child moves its eyes and its mouth with the finger, or presses its own drawn stamp onto it.
import { PIC, pic, crayon, badge } from './worldkit.js';
import { stampOver } from './creatures.js';

const TAU = Math.PI * 2,
  SIZE = 0.3, // of one stamp, in units of the drawing
  MOST = 60;
export const BLANK =
  '<path d="M10 36c-3-9 2-15 9-16 2-7 7-10 12-9 6 1 7 8 3 11-1 4 0 9 0 14h-5l-1-7h-8l-1 7z" fill="#fff" stroke="#1b2a63" stroke-width="2.400"/>';
const heart = (x, y, k, c = '#ff6fa8') =>
  `<path transform="translate(${x} ${y}) scale(${k})" d="M0 5C-7 0-5-5-2-5-1-5 0-4 0-3 0-4 1-5 2-5 5-5 7 0 0 5z" fill="${c}"/>`;
const HEARTS = BLANK + heart(17, 28, 0.62) + heart(27, 24, 0.62, '#57b8ff') + heart(30, 15, 0.55, '#ffc02e') + crayon(33, 45, '#e8408a', 0.8);
const FACE =
  '<path d="M7 40c-3-14 5-27 18-27 12 0 19 12 16 27z" fill="#8fdc8a" stroke="#1b2a63" stroke-width="2.400"/>' +
  '<g stroke="#1b2a63" stroke-width="1.800" fill="#fff"><circle cx="16" cy="29" r="4.600" stroke-dasharray="2 2.400" fill="none"/>' +
  '<circle cx="22" cy="13" r="6.600"/><circle cx="35" cy="13" r="6.600"/></g><circle cx="23.500" cy="13.500" r="3.300" fill="#1b2a63"/><circle cx="36.500" cy="13.500" r="3.300" fill="#1b2a63"/>' +
  '<path d="M15 23c-1-4 0-7 2-9" stroke="#ff7a1f" stroke-width="2.600" fill="none"/><path d="M21 33c3 4 9 4 12 0" stroke="#1b2a63" stroke-width="2.600" fill="none"/>';
const FACE0 =
  '<path d="M7 40c-3-14 5-27 18-27 12 0 19 12 16 27z" fill="#8fdc8a" stroke="#1b2a63" stroke-width="2.400"/>' +
  '<g stroke="#1b2a63" stroke-width="1.800" fill="#fff"><circle cx="18" cy="22" r="5"/><circle cx="31" cy="22" r="5"/></g>' +
  '<circle cx="19" cy="22.500" r="2.500" fill="#1b2a63"/><circle cx="32" cy="22.500" r="2.500" fill="#1b2a63"/><path d="M20 31c2 3 7 3 9 0" stroke="#1b2a63" stroke-width="2.600" fill="none"/>';
// the white creature carrying the child's own stamp, once or many times
const worn = (img, spots) =>
  `<span style="position:relative;display:block;width:88px;height:88px">${pic(BLANK, 88)}` +
  spots
    .map(
      ([x, y, s]) => `<img alt="" draggable="false" src="${img}" style="position:absolute;left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px">`,
    )
    .join('') +
  '</span>';
const ALL = [
  [30, 54, 19],
  [45, 46, 19],
  [59, 30, 19],
  [54, 62, 19],
  [38, 66, 16],
];

export const isClose = (kit, t) => kit.stage === 'close' && !!kit.state.dress && kit.state.dress.id === t.id;
export function comeClose(kit, t, how) {
  kit.state.dress = { id: t.id, how };
  kit.mode('close');
  kit.ding(4);
}
/** The two doors into it, for the tools of a chosen friend. */
export function closeTools(kit, t) {
  const b = kit.body(t),
    s = t.parts.stamp,
    l = [];
  if (b && b.friend) {
    // the face of a snake lies at the end of a rope and has no flat side to push it about on
    if (b.friend.plan.view !== 'snake') l.push({ id: 'face', name: 'Move its eyes and mouth', pic: pic(FACE), tap: () => comeClose(kit, t, 'face') });
    l.push({
      id: 'stamp',
      name: 'Press your own stamp on it',
      pic: s ? worn(kit.thumb(s), ALL.slice(0, 3)) : pic(HEARTS),
      tap: () => (s ? comeClose(kit, t, 'stamp') : kit.begin({ kind: 'friend', id: t.id, part: 'stamp' })),
    });
  }
  return l;
}
export function closeRow(kit) {
  const d = kit.state.dress,
    t = d && kit.find(d.id),
    b = t && kit.body(t);
  if (!b || !b.friend) return null;
  const D = t.data,
    s = t.parts.stamp,
    ready = { id: 'close-done', name: 'Ready', bg: '#1f9d57', gap: 1, pic: PIC.check, tap: () => (kit.mode('play'), kit.choose(t)) };
  if (d.how === 'face' || !s)
    return [
      {
        id: 'face-again',
        name: 'The first face again',
        pic: badge(
          `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${FACE0}</svg>`)}`,
          PIC.undo.replace(/width="70" height="70"/, 'width="40" height="40"'),
        ),
        off: !D.looks,
        tap: () => {
          D.looks = null;
          b.friend.setFace(b.first);
          b.recoat();
          kit.ding(2);
          kit.save();
          kit.say();
        },
      },
      ready,
    ];
  const put = (q) => {
    add(kit, t, b, q);
    b.friend.wish('spin');
    [4, 6, 8, 10].forEach((n, i) => kit.ding(n, i * 0.06, 0.07));
    kit.play('puff');
    kit.say();
  };
  return [
    { id: 'stamp-all', name: 'Stamps all over', pic: worn(kit.thumb(s), ALL), tap: () => put(over(b)) },
    {
      id: 'stamp-draw',
      name: 'Draw another stamp',
      pic: badge(kit.thumb(s), `<svg width="40" height="40" viewBox="0 0 48 48">${crayon(16, 40, '#e8408a')}</svg>`),
      tap: () => kit.begin({ kind: 'friend', id: t.id, part: 'stamp' }),
    },
    {
      id: 'stamp-undo',
      name: 'Take the last stamp back',
      pic: PIC.undo,
      off: !(D.stamps && D.stamps.length),
      tap: () => {
        D.stamps.pop();
        b.recoat();
        kit.ding(1);
        kit.save();
        kit.say();
      },
    },
    ready,
  ];
}
let seq = 0;
const over = (b) => ({ all: 1 + ((Math.random() * 9999) | 0), x: b.friend.plan.c[0], y: b.friend.plan.c[1] });
/** Every stamp has an id of its own, so that two devices can join what was pressed on each. */
function add(kit, t, b, q) {
  const l = (t.data.stamps = t.data.stamps || []);
  l.push({ id: `s${Date.now().toString(36)}${(seq++).toString(36)}`, ...q });
  if (l.length > MOST) l.shift();
  b.recoat();
  kit.save();
}
export const firstStamp = (kit, t) => {
  const b = kit.body(t);
  if (b && b.friend && !(t.data.stamps && t.data.stamps.length))
    add(kit, t, b, b.friend.plan.view === 'snake' ? over(b) : { x: b.friend.plan.c[0], y: b.friend.plan.c[1], r: 0 });
};

/** The fingers while a friend stands close. */
export function closeHands(kit, X) {
  let grab = null,
    last = 'eye',
    off = [0, 0],
    at = null,
    tick = 0;
  const now = () => {
    const d = kit.state.dress,
      t = d && kit.find(d.id),
      b = t && kit.body(t);
    return b && b.friend ? { how: d.how, t, b, c: b.friend } : null;
  };
  function face(o, q) {
    o.c.setFace({ [grab]: [q[0] + off[0], q[1] + off[1]] });
    const first = !o.t.data.looks;
    o.t.data.looks = o.c.face();
    if (first) {
      o.b.recoat();
      kit.say();
    }
    if (kit.now - tick > 0.09) {
      tick = kit.now;
      kit.ding(Math.max(0, Math.min(11, Math.round(5 + q[1] * 6))), 0, 0.04, 0.4);
    }
  }
  function stamp(o, q, p) {
    if (!o.c.hit(kit.ray(p), 0.03)) return;
    if (at && Math.hypot(q[0] - at[0], q[1] - at[1]) < SIZE * 1.02) return;
    at = q;
    const n = (o.t.data.stamps || []).length;
    add(kit, o.t, o.b, { x: +q[0].toFixed(3), y: +q[1].toFixed(3), r: +(((n * 0.7) % 1) * 0.7 - 0.35).toFixed(2) });
    kit.play('step');
    kit.ding(3 + ((n * 2) % 8), 0, 0.06);
    kit.sparkle(p, 4);
    if (!n) kit.say();
  }
  return {
    down(p) {
      const o = now(),
        q = o && o.c.flat(kit.ray(p));
      kit.sparkle(p, 3);
      if (!q) {
        // a snake: every tap winds some more stamps round it
        if (o && o.how === 'stamp' && o.c.hit(kit.ray(p), 0.1) && (o.t.data.stamps || []).filter((s) => s.all).length < 4) add(kit, o.t, o.b, over(o.b));
        kit.ding(6, 0, 0.05);
        if (o) kit.say();
        return;
      }
      at = null;
      if (o.how === 'stamp' && o.t.parts.stamp) {
        grab = 'stamp';
        stamp(o, q, p);
        return;
      }
      const f = o.c.face(),
        far = (a) => (a ? Math.hypot(a[0] - q[0], a[1] - q[1]) : 9),
        e = far(f.eye),
        m = far(f.mouth);
      kit.ding(5, 0, 0.05);
      // near the eyes or the mouth: that is taken; anywhere else: what was moved last comes to the finger
      grab = Math.min(e, m) < 0.38 ? (e <= m ? 'eye' : 'mouth') : last;
      off = Math.min(e, m) < 0.38 ? [f[grab][0] - q[0], f[grab][1] - q[1]] : [0, 0];
      if (Math.min(e, m) >= 0.38 && o.c.hit(kit.ray(p), 0.05)) face(o, q);
      last = grab;
    },
    move(p) {
      const o = grab && now(),
        q = o && o.c.flat(kit.ray(p));
      if (!q) return;
      if (grab === 'stamp') stamp(o, q, p);
      else face(o, q);
    },
    up(p) {
      const o = grab && now();
      if (o && grab !== 'stamp' && o.t.data.looks) {
        o.c.wish('giggle');
        kit.sparkle(p, 8);
        kit.save();
      }
      grab = null;
    },
  };
}

// ---- the coat: the child's painting, with the stamps on it
function stampPic(a) {
  const xs = a.points.map((p) => p[0]),
    ys = a.points.map((p) => p[1]),
    x0 = Math.min(...xs),
    y1 = Math.max(...ys),
    w = Math.max(...xs) - x0,
    h = y1 - Math.min(...ys),
    k = 150 / Math.max(w, h, 0.05),
    c = document.createElement('canvas'),
    g = c.getContext('2d');
  c.width = Math.ceil(w * k) + 6;
  c.height = Math.ceil(h * k) + 6;
  g.beginPath();
  a.points.forEach((p) => g.lineTo((p[0] - x0) * k + 3, (y1 - p[1]) * k + 3));
  g.closePath();
  g.save();
  g.clip();
  g.drawImage(a.tex, (-1.15 - x0) * k + 3, (y1 - 1.15) * k + 3, 2.3 * k, 2.3 * k);
  g.restore();
  g.lineWidth = 5;
  g.lineJoin = 'round';
  g.strokeStyle = 'rgba(74,58,110,.4)';
  g.stroke();
  return c;
}
/** One canvas per friend. Returns what the creature wears: the painting itself while there is nothing on it. */
export function makeCoat() {
  let c = null,
    pic9 = null,
    from = null,
    skins = null,
    tones = [];
  const cover = (e) => Math.max(e.r, 0.05) * 1.3 + 0.05; // the thick line round it as well
  return (t, plan) => {
    const s = t.parts.stamp,
      l = (s && t.data.stamps) || [],
      own = t.data.looks && plan.face && plan.face.eyes ? plan.face.eyes : [];
    if (!l.length && !own.length) return t.art.tex;
    if (!c) {
      c = document.createElement('canvas');
      c.width = c.height = 512;
    }
    const g = c.getContext('2d'),
      k = 512 / 2.3,
      X = (x) => (x + 1.15) * k,
      Y = (y) => (1.15 - y) * k;
    g.globalCompositeOperation = 'copy';
    g.drawImage(t.art.tex, 0, 0);
    g.globalCompositeOperation = 'source-over';
    // eyes the child drew and then moved do not stay behind as a second pair: the colour beside them closes over them
    if (own.length && skins !== t.art.tex) {
      skins = t.art.tex;
      tones = own.map((e) => {
        const l9 = [];
        for (let i = 0; i < 12; i++) {
          const x = e.x + Math.cos((i / 12) * TAU) * (cover(e) + 0.04),
            y = e.y + Math.sin((i / 12) * TAU) * (cover(e) + 0.04);
          if (own.some((o) => Math.hypot(o.x - x, o.y - y) < cover(o))) continue;
          const q = g.getImageData(Math.round(X(x)), Math.round(Y(y)), 1, 1).data;
          l9.push([q[0], q[1], q[2]]);
        }
        l9.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]);
        return `rgb(${(l9[Math.floor(l9.length * 0.6)] || [255, 255, 255]).join()})`;
      });
    }
    own.forEach((e, i) => {
      g.fillStyle = tones[i];
      g.beginPath();
      g.arc(X(e.x), Y(e.y), cover(e) * k, 0, TAU);
      g.fill();
    });
    if (s && l.length) {
      if (from !== s) {
        pic9 = stampPic(s);
        from = s;
      }
      const z = (SIZE * k) / Math.max(pic9.width, pic9.height);
      for (const q of l)
        if (q.all) stampOver(g, plan, pic9, { size: SIZE * 0.92, gap: 1.2, by: 'loose', seed: q.all, at: [q.x, q.y] });
        else {
          g.save();
          g.translate(X(q.x), Y(q.y));
          g.rotate(q.r || 0);
          g.drawImage(pic9, (-pic9.width * z) / 2, (-pic9.height * z) / 2, pic9.width * z, pic9.height * z);
          g.restore();
        }
    }
    return c;
  };
}
