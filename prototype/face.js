// The camera for the magic mirror (dress-mirror.js). It exists only in the app: ios/App/Face.swift looks at the child and tells where the face is.
// Off until a grown-up switches it on. Pictures are shown and forgotten: they are in no save, no cookie and no message to anybody.
//
//   faceCan()        this app has the camera part             faceStart(f)   f({ img, f }) for every picture; -> true when the camera runs
//   faceOn()         a grown-up allowed it                    faceStop()     camera off
//   faceSwitch(v)    from a grown-up's hand -> real state     faceLook()     -> what the child looks like, or null
//   faceLive()       the camera runs now                      faceWhy()      why the last faceLook() knew nothing, or not the skin: '' or
//                                                             'none' nobody there, 'far', 'turned', 'dark' the light tells nothing, 'slow' ask again
//
// f = null (nobody there) or { x, y, w, h, roll, yaw, pitch, smile, open, pucker, blinkL, blinkR, brow }: see Face.swift. Every promise settles.
const KEY = 'face-on',
  WAIT = 9000,
  BEAT = 2000;
const store = (v) => {
  try {
    if (v === undefined) return localStorage.getItem(KEY) === '1';
    if (v) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch (e) {
    /* then it holds until the game is closed */
  }
  return !!v;
};
const port = () => {
  const h = window.webkit && window.webkit.messageHandlers;
  return (h && h.face) || null;
};
const ask = (go, more, wait = WAIT) =>
  new Promise((done) => {
    const p = port(),
      t = setTimeout(() => done(null), wait);
    if (!p) return done(null);
    let q = null;
    try {
      q = p.postMessage({ go, ...more }); // at once: when the page is being hidden there is no later
    } catch (e) {
      /* no camera */
    }
    Promise.resolve(q)
      .catch(() => null)
      .then((v) => {
        clearTimeout(t);
        done(v);
      });
  });
let on = store(),
  live = null, // { f, beat, busy }
  turn = 0;

export const faceCan = () => !!port();
export const faceOn = () => on && window.FACE !== false && faceCan();
export const faceLive = () => !!live;
let asked = 0;
export async function faceSwitch(v) {
  const my = ++asked; // only the last word of the grown-up counts, however late the answer comes
  if (!v) {
    faceStop();
    return (on = store(false));
  }
  // the question of the system may stay open as long as the grown-up reads it
  const ok = (await ask('allow', {}, 120000)) === true;
  window.FACE = ok;
  if (my !== asked) return faceOn();
  return (on = store(ok));
}
const picture = async (j) => {
  const s = atob(j),
    b = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
  return createImageBitmap(new Blob([b], { type: 'image/jpeg' }));
};
/** The picture is only good while f runs: draw it at once. */
export async function faceStart(f) {
  if (!faceOn() || live || document.hidden) return false;
  const my = ++turn,
    me = (live = { f, busy: false, beat: setInterval(() => ask('beat', {}, BEAT), BEAT) });
  window.faceIn = (m) => {
    if (live !== me || me.busy || !m || typeof m.j !== 'string') return;
    me.busy = true;
    picture(m.j)
      .then((img) => {
        if (live === me) me.f({ img, f: sound(m.f) });
        img.close(); // it was drawn; WebKit keeps pictures with a data address, about 8 MB a minute
      })
      .catch(() => {})
      .then(() => (me.busy = false));
  };
  const ok = (await ask('start', { size: 384 })) === true;
  if (my !== turn) return false; // it was left meanwhile
  if (!ok) faceStop();
  return ok;
}
export function faceStop() {
  turn++;
  if (!live) return;
  clearInterval(live.beat);
  live = null;
  window.faceIn = () => {};
  ask('stop');
}
let why = '';
/** The word says something about light and place, never about the child. */
export const faceWhy = () => why;
export async function faceLook() {
  const m = live && (await ask('look', {}, 4000)); // the app answers within 2.2 s, with whatever it knows by then
  why = m && typeof m === 'object' ? (typeof m.why === 'string' ? m.why : '') : 'slow';
  return m && typeof m === 'object' && ('skin' in m || 'shape' in m) ? m : null; // a part is better than nothing
}
const NEED = ['x', 'y', 'w', 'h', 'roll', 'yaw', 'pitch', 'smile', 'open', 'pucker', 'blinkL', 'blinkR', 'brow'];
const sound = (f) => (f && NEED.every((k) => Number.isFinite(f[k])) && f.w > 0.03 ? f : null);
if (typeof document !== 'undefined')
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) faceStop();
  });
