// What a child sees until a place is built: the picture of that world from the door, very soft, so that the change is a coming into focus and not
// another picture. No blur filter (older iPads do not know it): the picture is made tiny and drawn big again.
//   cover: softCover('garden', ['#7cc0ea', '#eef3dc', '#8abf4c'])     in a world for worldkit.js; the colours stand there until the picture is decoded
/* global require */
const PHOTO = {
  garden: () => require('./th-garden.jpg'),
  wild: () => require('./th-wild.jpg'),
  dress: () => require('./th-dress.jpg'),
};
const tiny = {};
const url = (id) => {
  try {
    const u = PHOTO[id]();
    return typeof u === 'string' ? u : u.default;
  } catch (e) {
    return null;
  }
};

function paint(c, small, t) {
  const g = c.getContext('2d'),
    k = Math.max(c.width, c.height) / small.width;
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, (c.width - small.width * k) / 2, (c.height - small.height * k) / 2, small.width * k, small.height * k);
  if (t < 0.5) {
    g.fillStyle = `rgba(16,24,80,${0.7 - t})`;
    g.fillRect(0, 0, c.width, c.height);
  }
  g.restore();
}
export const softCover =
  (id, [sky, horizon, ground]) =>
  (g, W, H, t) => {
    const c = g.canvas;
    c.want9 = id + t + W + 'x' + H;
    if (tiny[id]) return paint(c, tiny[id], t);
    const s = g.createLinearGradient(0, 0, 0, H);
    for (const [k, q] of [[0, sky], [0.45, horizon], [0.62, ground], [1, ground]]) s.addColorStop(k, q);
    g.fillStyle = s;
    g.fillRect(0, 0, W, H);
    const src = url(id),
      want = c.want9;
    if (!src) return;
    const i = new Image();
    i.onload = () => {
      // in halves: one big step would leave out most of the picture
      let from = i;
      for (const n of [160, 40, 14]) {
        const q = document.createElement('canvas');
        q.width = q.height = n;
        const x = q.getContext('2d');
        x.imageSmoothingQuality = 'high';
        x.drawImage(from, 0, 0, n, n);
        from = q;
      }
      tiny[id] = from;
      if (c.want9 === want) paint(c, from, t);
    };
    i.src = src;
  };
