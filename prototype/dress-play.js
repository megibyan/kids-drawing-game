// The child's own play: a story has three scenes; each is set up, then played with the fingers (and the voice, if a grown-up allows it), and all of
// it is shown again as a premiere. What is kept are the ways of the fingers, not a film: a play is small, and the children wear in it what they wear.
import { THREE, clamp, lerp, PIC, pic, crayon, badge } from './worldkit.js';
import { setPic, ART } from './dress-pics.js';
import { MOODS, SETS } from './dress-stage.js';
import { voiceOn, voiceRecord, voiceStop, voicePlay, voiceHush, voiceKeep, voiceDrop } from './voice.js';

const PI = Math.PI,
  INK = '#1b2a63',
  LONG = 30, // seconds, the longest scene
  MOST = 6, // plays on the shelf
  r2 = (v) => Math.round(v * 100) / 100;
export const MODES = { studio: 1, scene: 1, rec: 1, premiere: 1 };

// ---------------------------------------------------------------- what a drawn thing can do
export const MOVES = { stand: 'It stands still', walk: 'It hops', fly: 'It flies', swim: 'It swims', sway: 'It sways' };
const arrow = (d, c = '#ff8a1f') => `<path d="${d}" stroke="${c}" stroke-width="3.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  blob = (x, y, extra = '') =>
    `<g transform="translate(${x} ${y})"><path d="M0-10c8 0 11 5 11 10S7 10 0 10-11 6-11 0-8-10 0-10z" fill="#7ad08a" stroke="${INK}" stroke-width="2.200"/><circle cx="-4" cy="-2" r="1.900" fill="${INK}"/><circle cx="4" cy="-2" r="1.900" fill="${INK}"/><path d="M-3 3q3 3 6 0" stroke="${INK}" stroke-width="1.600" fill="none"/>${extra}</g>`;
const MOVE_PIC = {
  stand: pic(blob(24, 24) + `<path d="M8 38h32" stroke="#c98d58" stroke-width="4" stroke-linecap="round"/>`),
  walk: pic(blob(34, 21) + arrow('M5 40q6-16 12-3q5-15 12-1') + `<path d="M4 43h40" stroke="#c98d58" stroke-width="3" stroke-linecap="round"/>`),
  fly: pic(blob(24, 17, '<path d="M-11 0c-9-10-13-1-8 4zM11 0c9-10 13-1 8 4z" fill="#fff" stroke="#1b2a63" stroke-width="1.800"/>') + arrow('M12 41l4-6 4 6M28 41l4-6 4 6')),
  swim: pic(blob(24, 19) + `<path d="M3 33q5-6 10 0t10 0 10 0 11 0M3 41q5-6 10 0t10 0 10 0 11 0" stroke="#2b9be8" stroke-width="3.400" fill="none" stroke-linecap="round"/>`),
  sway: pic(blob(24, 26) + arrow('M9 12q15-10 30 0M9 12l1-6M9 12l6 1M39 12l-1-6M39 12l-6 1')),
};
const FACE_PIC = (on) => pic(on ? blob(24, 24) : blob(24, 24).replace(/<circle.*\/>(?=<\/g>)/, ''));
export const FRIEND_PIC = pic(blob(20, 20, '<path d="M-8-8l-3-7 7 3zM8-8l3-7-7 3z" fill="#7ad08a" stroke="#1b2a63" stroke-width="1.800"/>') + crayon(33, 41, '#e8408a'));

/** A drawn thing on the stage: it stands on the floor or flies, moves in its own way and, if the child wants, has a face. */
export function pieceBody(t, kit) {
  const b = kit.standing(t.art, 0.6, { thick: 0.22 }),
    inner = new THREE.Group(),
    own = [];
  const form = b.body;
  b.root.remove(form);
  inner.add(form);
  b.root.add(inner);
  let face = null;
  const paintFace = () => {
    if (face) {
      face.removeFromParent();
      face = null;
    }
    if (!t.data.face) return;
    inner.updateWorldMatrix(true, true);
    const q = new THREE.Box3().setFromObject(form),
      ray = new THREE.Raycaster(),
      back = new THREE.Matrix4().copy(inner.matrixWorld).invert(),
      hit = (x, y) => {
        ray.set(new THREE.Vector3(x, y, q.max.z + 1), new THREE.Vector3(0, 0, -1));
        const h = ray.intersectObject(form, true)[0];
        return h ? h.point : null;
      };
    // where the drawing is wide enough for two eyes, as high up as it goes
    const w = q.max.x - q.min.x,
      h = q.max.y - q.min.y;
    let best = null;
    for (let i = 0; i < 9; i++) {
      const y = q.max.y - h * (0.2 + i * 0.055);
      let a = null,
        z = null;
      for (let k = 0; k <= 24; k++) {
        const x = q.min.x + (w * k) / 24;
        if (hit(x, y)) {
          if (a === null) a = x;
          z = x;
        }
      }
      if (a === null) continue;
      const room = z - a,
        good = Math.min(room, w * 0.6) - i * w * 0.035;
      if (!best || good > best.good) best = { good, room, y, x: (a + z) / 2 };
    }
    if (!best || best.room < 0.05) return;
    const gap = clamp(best.room * 0.24, 0.03, 0.15),
      R = clamp(gap * 0.62, 0.022, 0.085),
      G = new THREE.Group(),
      M = mats();
    face = G;
    face.userData.eyes = [];
    for (const s of [-1, 1]) {
      const p = hit(best.x + s * gap, best.y) || hit(best.x, best.y);
      if (!p) continue;
      const e = new THREE.Group(),
        ball = new THREE.Mesh(BALL(), M.white),
        dot = new THREE.Mesh(BALL(), M.dark),
        shine = new THREE.Mesh(BALL(), M.white);
      ball.scale.set(R, R * 1.15, R * 0.45);
      dot.scale.set(R * 0.62, R * 0.75, R * 0.3);
      dot.position.z = R * 0.27;
      shine.scale.setScalar(R * 0.2);
      shine.position.set(-R * 0.2, R * 0.32, R * 0.55);
      e.add(ball, dot, shine);
      e.position.copy(p.applyMatrix4(back));
      G.add(e);
      G.userData.eyes.push(e);
    }
    const m = hit(best.x, best.y - R * 2);
    if (m) {
      const mouth = new THREE.Mesh(SMILE(), M.dark);
      mouth.scale.setScalar(R * 0.9);
      mouth.position.copy(m.applyMatrix4(back));
      mouth.position.z += R * 0.12;
      G.add(mouth);
    }
    G.traverse((o) => o.isMesh && ((o.userData.noShadow = 1), (o.castShadow = false)));
    inner.add(G);
  };
  paintFace();
  const st = { t: Math.random() * 6, y: 0, hop: 0, trick: 0, to: null, lean: 0, turn: 0, blink: 2 };
  return {
    ...b,
    inner,
    paintFace,
    tap: () => {
      st.trick = 1;
      kit.play('squeak');
    },
    trick: () => (st.trick = 1),
    /** Goes after a finger: x and z on the floor, y above it. */
    follow(x, z, y) {
      st.to = [x, z, y];
    },
    halt() {
      st.to = null;
    },
    step(dt) {
      const m = t.data.move || 'stand',
        r = b.root.position,
        rest = m === 'fly' ? (st.to && st.to[2] !== null ? st.to[2] : (t.data.y ?? 0.7)) : 0;
      st.t += dt;
      let v = 0;
      if (st.to) {
        const k = 1 - Math.exp(-dt * 7),
          x = r.x + (st.to[0] - r.x) * k;
        v = (x - r.x) / Math.max(dt, 1e-3);
        r.x = x;
        r.z += (st.to[1] - r.z) * k;
      }
      st.lean = lerp(st.lean, clamp(v * 0.16, -0.35, 0.35), 1 - Math.exp(-dt * 8));
      st.y = lerp(st.y, rest, 1 - Math.exp(-dt * 6));
      const T = st.t,
        calm = kit.calm ? 0.35 : 1,
        go = Math.min(1, Math.abs(v) * 1.5);
      let y = st.y,
        rz = 0,
        sy = 1;
      if (m === 'walk') {
        const h = Math.abs(Math.sin(T * (4.5 + go * 4)));
        y += h * (0.03 + go * 0.1) * calm;
        rz = Math.sin(T * (4.5 + go * 4)) * 0.05 * calm;
        sy = 1 + (h - 0.6) * 0.07 * calm;
      } else if (m === 'fly') {
        y += Math.sin(T * 2.2) * 0.06 * calm;
        rz = Math.sin(T * 1.7) * 0.06 * calm;
        sy = 1 + Math.sin(T * 9) * 0.025 * calm;
      } else if (m === 'swim') {
        y += (0.05 + Math.sin(T * 2.4) * 0.05) * calm;
        rz = Math.sin(T * 2.4 + 1) * 0.12 * calm;
      } else if (m === 'sway') rz = Math.sin(T * 1.8) * 0.13 * calm;
      if (st.trick > 0) {
        st.trick = Math.max(0, st.trick - dt / 0.9);
        const f = 1 - st.trick;
        y += Math.sin(PI * f) * 0.34 * calm;
        inner.rotation.y = kit.calm ? 0 : f * PI * 2 * (st.trick ? 1 : 0);
      }
      inner.position.y = y;
      inner.rotation.z = rz - st.lean;
      inner.scale.set(1 / Math.sqrt(sy), sy, 1);
      if (face) {
        st.blink -= dt;
        if (st.blink < -0.13) st.blink = 1.8 + Math.random() * 3;
        const c = st.blink < 0 ? 0.12 : 1;
        for (const e of face.userData.eyes) e.scale.y = lerp(e.scale.y, c, 0.6);
      }
    },
    change: () => false,
    dispose() {
      own.forEach((o) => o.dispose());
      if (b.dispose) b.dispose();
    },
  };
}
let shared = null;
const mats = () =>
    (shared ||= {
      white: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x1b1a2e, roughness: 0.2 }),
      ball: new THREE.SphereGeometry(1, 20, 14),
      smile: new THREE.TorusGeometry(1, 0.16, 8, 18, PI * 0.8).rotateZ(PI * 1.1),
    }),
  BALL = () => mats().ball,
  SMILE = () => mats().smile;
export const pieceSamples = () => [new THREE.Mesh(BALL(), mats().white)];
/** The buttons of a chosen thing on the stage. */
export function pieceTools(t, kit) {
  const m = t.data.move || 'stand';
  return [
    {
      id: 'move',
      name: 'How it moves',
      pic: MOVE_PIC[m],
      tap: () => {
        kit.choose(null);
        moveTray(kit, t);
      },
    },
    {
      id: 'face',
      name: t.data.face ? 'Without a face' : 'Give it a face',
      pic: FACE_PIC(!t.data.face),
      tap: () => {
        t.data.face = t.data.face ? 0 : 1;
        kit.remake(t);
        kit.jump(t);
        kit.play('squeak');
        kit.save();
        kit.say();
      },
    },
  ];
}
function moveTray(kit, t) {
  kit.tray(
    Object.keys(MOVES).map((k) => ({
      id: 'move-' + k,
      name: MOVES[k],
      pic: MOVE_PIC[k],
      on: (t.data.move || 'stand') === k,
      tap: () => {
        t.data.move = k;
        kit.play(k === 'fly' ? 'whoosh' : 'squeak');
        const b = kit.body(t);
        if (b && b.trick) b.trick();
        kit.save();
        moveTray(kit, t);
      },
    })),
  );
}

// ---------------------------------------------------------------- the stories
const heart = 'M0-6C4-14 16-12 14-2 12 6 4 11 0 15-4 11-12 6-14-2-16-12-4-14 0-6z',
  wish = (d, fill, more = '') => `<g transform="translate(24 24)"><path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/>${more}</g>`;
const eye = (x, y) => `<circle cx="${x}" cy="${y}" r="1.900" fill="${INK}"/>`;
/** What a story would like to have drawn: a picture for the button and a way for the ghost finger. */
const WISHES = {
  cake: {
    name: 'Draw a cake',
    move: 'stand',
    pic: wish('M-15 15V2h4V-7h22V2h4v13z', '#ffc9de', '<path d="M-11 2h22" stroke="#fff" stroke-width="3"/><path d="M0-7v-6" stroke="#ff8a1f" stroke-width="3"/>'),
    path: [[-0.6, -0.6], [-0.6, 0], [-0.4, 0], [-0.4, 0.4], [-0.06, 0.4], [-0.06, 0.65], [0.06, 0.65], [0.06, 0.4], [0.4, 0.4], [0.4, 0], [0.6, 0], [0.6, -0.6], [-0.6, -0.6]],
  },
  heart: {
    name: 'Draw a heart',
    move: 'fly',
    pic: wish(heart, '#ff5a7a'),
    path: [[0, 0.3], [-0.2, 0.58], [-0.5, 0.52], [-0.6, 0.2], [-0.35, -0.2], [0, -0.6], [0.35, -0.2], [0.6, 0.2], [0.5, 0.52], [0.2, 0.58], [0, 0.3]],
  },
  swan: {
    name: 'Draw an animal',
    move: 'walk',
    face: 1,
    pic: wish('M-14 12c-3-8 2-13 10-12l5 0c3-4 1-8 1-11l4 3c3-1 5-1 7 1l3-2c1 6-1 9-3 12 1 6-1 8-3 9l0 5h-4l0-4h-9v4h-4l0-5c-3-1-5-1-7 0z', '#ffc06a', eye(7, -4) + eye(12, -4)),
    path: [[-0.65, -0.1], [-0.4, 0.15], [0.1, 0.12], [0.2, 0.55], [0.38, 0.4], [0.62, 0.55], [0.6, 0.1], [0.42, -0.12], [0.42, -0.55], [0.25, -0.55], [0.2, -0.25], [-0.3, -0.25], [-0.32, -0.55], [-0.5, -0.55], [-0.5, -0.2], [-0.65, -0.1]],
  },
  dragon: {
    name: 'Draw a dragon',
    move: 'fly',
    face: 1,
    pic: wish('M-17 8c5 1 7-1 8-5l-7-13 11 6 6-9 3 9c5-3 12-2 14 3-1 4-5 5-9 4 1 6-3 11-9 12-7 1-13-1-17-7z', '#7ad08a', eye(9, -3)),
    path: [[-0.75, -0.35], [-0.4, -0.1], [-0.7, 0.5], [-0.2, 0.25], [0.05, 0.65], [0.2, 0.25], [0.65, 0.25], [0.7, 0], [0.35, -0.05], [0.3, -0.45], [-0.1, -0.6], [-0.5, -0.5], [-0.75, -0.35]],
  },
  tower: {
    name: 'Draw a tower',
    move: 'stand',
    pic: wish('M-9 17V-4h-3v-10h5v4h4v-4h6v4h4v-4h5v10h-3v21z', '#c8b2d0', '<path d="M-3 17V9a3 3 0 0 1 6 0v8" fill="#6a4a86"/>'),
    path: [[-0.32, -0.7], [-0.32, 0.25], [-0.45, 0.25], [-0.45, 0.65], [-0.25, 0.65], [-0.25, 0.48], [-0.1, 0.48], [-0.1, 0.65], [0.1, 0.65], [0.1, 0.48], [0.25, 0.48], [0.25, 0.65], [0.45, 0.65], [0.45, 0.25], [0.32, 0.25], [0.32, -0.7], [-0.32, -0.7]],
  },
  fish: {
    name: 'Draw a fish',
    move: 'swim',
    face: 1,
    pic: wish('M-17-8l8 6C-4-11 9-11 16 0 9 11-4 11-9 2l-8 7c2-6 2-11 0-17z', '#6fd0ff', eye(8, -2)),
    path: [[-0.7, 0.4], [-0.35, 0.1], [0, 0.4], [0.4, 0.32], [0.7, 0], [0.4, -0.32], [0, -0.4], [-0.35, -0.1], [-0.7, -0.4], [-0.58, 0], [-0.7, 0.4]],
  },
  chest: {
    name: 'Draw a treasure',
    move: 'stand',
    pic: wish('M-15 13V-3c0-7 5-10 15-10s15 3 15 10v16z', '#c98d58', '<path d="M-15 0h30" stroke="#1b2a63" stroke-width="2"/><rect x="-3" y="-3" width="6" height="7" rx="1.500" fill="#ffd23f" stroke="#1b2a63" stroke-width="1.400"/>'),
    path: [[-0.6, -0.5], [-0.6, 0.15], [-0.4, 0.45], [0.4, 0.45], [0.6, 0.15], [0.6, -0.5], [-0.6, -0.5]],
  },
  star: {
    name: 'Draw a star',
    move: 'fly',
    pic: wish('M0-16l4.500 10L16-5 7 3l3 12L0 9l-10 6 3-12-9-8 11.500-1z', '#ffd23f'),
    path: [[0, 0.65], [0.18, 0.22], [0.64, 0.2], [0.28, -0.1], [0.4, -0.58], [0, -0.32], [-0.4, -0.58], [-0.28, -0.1], [-0.64, 0.2], [-0.18, 0.22], [0, 0.65]],
  },
};
for (const w of Object.values(WISHES)) w.pic = pic(w.pic);
export const STORIES = {
  ball: { name: 'The ball', scenes: [['castle', 0, 'cake'], ['castle', 1, 'swan'], ['castle', 4, 'heart']] },
  rescue: { name: 'The rescue', scenes: [['city', 0, 'tower'], ['city', 3, 'dragon'], ['castle', 4, 'star']] },
  voyage: { name: 'The treasure voyage', scenes: [['sea', 0, 'fish'], ['sea', 2, 'dragon'], ['sea', 4, 'chest']] },
  own: { name: 'My own story', scenes: [['own', 0, 'swan'], ['castle', 0, 'star'], ['sea', 0, 'heart']] },
};
const over = (base, small, x = 46, y = 46, s = 34) =>
    `<span style="position:relative;display:block;width:78px;height:78px">${base}<span style="position:absolute;left:${x}px;top:${y}px;width:${s}px;height:${s}px">${small}</span></span>`,
  tiny = (p, n) => p.replace(/width="\d+" height="\d+"/, `width="${n}" height="${n}"`),
  dotsOf = (n, on) =>
    `<svg width="34" height="34" viewBox="0 0 34 34"><circle cx="17" cy="17" r="16" fill="${on ? '#1f9d57' : '#fff'}" stroke="${INK}" stroke-width="2"/>${
      on
        ? '<path d="M9 17l6 6 10-12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        : [[[17, 17]], [[11, 17], [23, 17]], [[17, 11], [11, 22], [23, 22]]][n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.400" fill="${INK}"/>`).join('')
    }</svg>`,
  photo = (u, s = 78) => `<img src="${u}" width="${s}" height="${s}" style="border-radius:16px;object-fit:cover;display:block" alt="">`,
  REC = (mic) =>
    pic(
      `<circle cx="24" cy="24" r="17" fill="#fff"/><circle cx="24" cy="24" r="12.500" fill="#ff3b4e"/>${mic ? '<rect x="21" y="16" width="6" height="10" rx="3" fill="#fff"/><path d="M18 23c0 8 12 8 12 0M24 29v3" stroke="#fff" stroke-width="1.800" fill="none"/>' : ''}`,
    ),
  STOP = pic('<rect x="11" y="11" width="26" height="26" rx="6" fill="#fff"/>'),
  GO = pic('<path d="M15 9l24 15-24 15z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>'),
  EYE = pic(`<path d="M14 9l22 15-22 15z" fill="#2b78f0" stroke="${INK}" stroke-width="2.400" stroke-linejoin="round"/>`),
  TICKET = pic(
    `<path d="M5 9h38v9c-4 0-4 8 0 8v13H5V26c4 0 4-8 0-8z" fill="#ffe9a8" stroke="${INK}" stroke-width="2.400" stroke-linejoin="round"/><path d="M24 14l3 6 6.500.6-5 4.400 1.600 6.500L24 28l-6 3.500 1.500-6.500-5-4.400 6.500-.6z" fill="#e8408a"/>`,
  );

function* sleep(s) {
  for (let t = 0; t < s; ) t += yield;
}
function* until(f, most = 9) {
  for (let t = 0; t < most && !f(); ) t += yield;
}

const LIST = Array.isArray,
  obj = (v) => !!v && typeof v === 'object' && !LIST(v);
/** What a damaged save brought is mended or left out, so one bad play cannot close the shelf. */
function mend(p) {
  if (!obj(p) || typeof p.id !== 'string' || !LIST(p.scenes) || !p.scenes.length || !p.scenes.every(obj)) return false;
  for (const s of p.scenes) {
    if (!SETS.includes(s.set)) s.set = 'castle';
    if (!(s.mood >= 0 && s.mood < MOODS.length)) s.mood = 0;
    if (s.len && !(LIST(s.who) && LIST(s.from) && LIST(s.tr) && s.from.length >= s.who.length && s.from.every(LIST) && s.tr.every(LIST))) s.len = 0;
    if (s.voice && typeof s.voice !== 'string') s.voice = 0;
  }
  return true;
}
function tidyUp(st) {
  if (st.plays !== undefined) st.plays = LIST(st.plays) ? st.plays.filter(mend) : [];
  if (st.gone && !mend(st.gone)) st.gone = null;
}

/** help: { kids(kit), figure(kit, id), bring(kit), wall(kit) } */
export function createPlays(kit, help) {
  tidyUp(kit.state);
  let taking = '', // the name of the take that is being recorded or put away
    asleep = false, // the door or a card was before the place
    away = null, // who waits outside while a scene is shown
    play = null, // the one in hand
    at = 0, // its scene
    back = false, // drawing something for a scene: afterwards back to it
    rec = null,
    run = null,
    fresh = false,
    base = 0;
  const hands = new Map(); // finger -> who it holds
  const st = kit.state,
    all = () => (Array.isArray(st.plays) ? st.plays : (st.plays = [])),
    wide = () => (kit.port ? 0.92 : 2.1),
    scene = (i = at) => play.scenes[i],
    done = () => play.scenes.filter((s) => s.len).length,
    actors = () => kit.things.filter((t) => t.kind === 'child' || t.kind === 'piece'),
    get = (id) => {
      const t = kit.find(id);
      return t && (t.kind === 'child' || t.kind === 'piece') ? t : null;
    },
    pos = (t) => {
      const b = kit.body(t);
      return b ? b.root.position : null;
    },
    fig = (t) => (t.kind === 'child' ? help.figure(kit, t.id) : null);
  // Every take has its own name: another device that has the scene but not the sound stays silent instead of playing an old one.
  const save = () => {
    const names = [...all(), ...(st.gone ? [st.gone] : [])].flatMap((p) => p.scenes.map((s) => s.voice).filter(Boolean));
    let old = '';
    try {
      old = localStorage.getItem('world-dress-v1-old') || ''; // a cleared place may be brought back
    } catch (e) {
      /* then there is none */
    }
    for (const m of old.matchAll(/"voice":"([\w-]+)"/g)) names.push(m[1]);
    if (taking) names.push(taking);
    voiceKeep(names);
    kit.save();
  };
  const place = (t, x, z) => {
    const p = pos(t),
      f = fig(t);
    if (!p) return;
    if (f) {
      f.mover.stop();
      f.mover.yaw = 0;
    } else kit.body(t).halt && kit.body(t).halt();
    p.x = x;
    p.z = z;
  };
  const homes = () => {
    for (const t of actors()) if (!t.data.home) t.data.home = [t.x, t.z];
  };
  function goHome() {
    for (const t of actors()) {
      const h = t.data.home;
      if (!h) continue;
      const g = kit.inside(h);
      place(t, g[0], g[1]);
      [t.x, t.z] = g;
      delete t.data.home;
    }
    for (const { thing: t } of kit.bin)
      if (t && t.data && t.data.home) {
        [t.x, t.z] = kit.inside(t.data.home);
        delete t.data.home;
      }
  }
  const setOf = (s) => {
    if (s.set === 'own') help.wall(kit);
    kit.place.set(s.set);
    kit.place.mood(s.mood || 0);
  };
  function lineUp() {
    const A = actors(),
      K = A.filter((t) => t.kind === 'child'),
      Q = A.filter((t) => t.kind !== 'child'),
      w = wide();
    K.forEach((t, i) => place(t, K.length < 2 ? -w * 0.18 : lerp(-w * 0.6, w * 0.6, i / (K.length - 1)), i % 2 ? -0.05 : 0.2));
    Q.forEach((t, i) => place(t, (i % 2 ? -1 : 1) * w * (0.62 - (i >> 1) * 0.2), -0.75 - (i >> 1) * 0.15));
  }
  const start = (g) => {
    run = g;
    fresh = true;
  };
  function show() {
    away = null;
    for (const t of actors()) if (kit.body(t)) kit.body(t).root.visible = true;
  }
  function quiet() {
    run = null;
    show();
    hands.clear();
    voiceHush();
  }

  // ---- from one room to the next
  function leave() {
    quiet();
    play = null;
    back = false;
    kit.place.show(false);
    kit.place.curtain(1);
    kit.place.set(st.set || 'castle');
    kit.place.mood(st.mood || 0);
    goHome();
    kit.mode('play');
    kit.play('close');
    save();
  }
  function studio(p = play) {
    quiet();
    if (!help.kids(kit).length) help.bring(kit);
    homes();
    play = p;
    back = false;
    kit.place.show(true);
    kit.place.curtain(0);
    kit.mode('studio');
  }
  function enter(i) {
    quiet();
    at = i;
    back = false;
    setOf(scene());
    kit.place.show(true);
    kit.place.curtain(1);
    const s = scene();
    if (s.who) s.who.forEach((id, k) => get(id) && place(get(id), s.from[k][0] * wide(), s.from[k][1]));
    else lineUp();
    kit.mode('scene');
    kit.play('open');
  }
  function begin(kind) {
    const story = STORIES[kind],
      p = { id: 'p' + Date.now().toString(36), story: kind, scenes: story.scenes.map(([set, mood, w]) => ({ set, mood, wish: w, len: 0 })) };
    all().unshift(p);
    kit.play('surprise');
    save();
    studio(p);
  }
  function drawFor(w) {
    back = true;
    const W = WISHES[w],
      s = scene();
    if (W) s.got = 1;
    kit.begin({ kind: 'piece', data: { move: W ? W.move : 'walk', face: W ? W.face || 0 : 1 } });
    if (W)
      kit.ghost('wish-' + w, () => {
        const q = kit.paper();
        return W.path.map(([x, y]) => [q.x + x * q.r, q.y - y * q.r]);
      });
  }

  // ---- playing and keeping it
  function record() {
    quiet();
    homes();
    const s = scene(),
      A = actors().filter((t) => pos(t));
    rec = {
      t: 0,
      who: A.map((t) => t.id),
      from: A.map((t) => [r2(pos(t).x / wide()), r2(pos(t).z)]),
      tr: [],
      last: {},
      mic: voiceOn(), // stopped even when it had not begun yet, or it would go on alone
    };
    kit.mode('rec');
    [2, 4, 7].forEach((n, i) => kit.ding(n, i * 0.12));
    const R = rec;
    if (R.mic) voiceRecord((taking = `${play.id}-${at}-${Date.now().toString(36)}`.replace(/[^\w-]/g, '_').slice(-40)));
    s.now = undefined;
  }
  function stopRec() {
    if (!rec) return;
    const R = rec,
      s = scene(),
      p = play,
      i = at;
    rec = null;
    hands.clear();
    if (s.len && R.t < 1 && !R.tr.length) {
      // the red button by accident, twice: the scene that was there stays
      if (R.mic) voiceDrop();
      taking = '';
      kit.play('close');
      return studio(p);
    }
    s.who = R.who;
    s.from = R.from;
    s.tr = R.tr;
    s.len = r2(clamp(R.t, 1, LONG));
    s.pic = snap() || s.pic;
    if (!p.pic || i === 0) p.pic = s.pic;
    const take = taking;
    if (R.mic)
      voiceStop().then((n) => {
        s.voice = n > 0.4 ? take : 0;
        if (taking === take) taking = '';
        save();
        kit.say();
      });
    else s.voice = 0;
    kit.play('applause');
    kit.place.clap(2);
    studio(p);
    save();
  }
  function snap() {
    try {
      const V = kit.view;
      V.shot();
      const c = document.createElement('canvas'),
        q = V.renderer.domElement,
        n = Math.min(q.width, q.height * 0.8);
      c.width = c.height = 170;
      c.getContext('2d').drawImage(q, (q.width - n) / 2, clamp(q.height * 0.42 - n / 2, 0, q.height - n), n, n, 0, 0, 170, 170);
      return c.toDataURL('image/jpeg', 0.78);
    } catch (e) {
      return null;
    }
  }
  const note = (id, a, b, c) => {
    if (!rec) return;
    const k = rec.who.indexOf(id);
    if (k >= 0) rec.tr.push(c === undefined ? [r2(rec.t), k, a, b] : [r2(rec.t), k, a, b, c]);
  };
  function doTrick(t, name) {
    const f = fig(t);
    if (f) {
      f.mover.stop();
      f.mover.yaw = 0;
      f.mover.flyR = kit.port ? 0.5 : 0.95;
      f.mover.play(name);
      kit.play(name === 'fly' || name === 'twirl' || name === 'flap' ? 'whoosh' : 'surprise');
    } else {
      const b = kit.body(t);
      if (b && b.trick) b.trick();
      kit.play('squeak');
    }
    const p = pos(t);
    if (p) kit.burst(p.x, 1.2, p.z + 0.3, 12, 1.2);
  }
  function send(t, x, z, y) {
    const f = fig(t);
    if (f) f.mover.follow(x, z);
    else {
      const b = kit.body(t);
      if (b && b.follow) b.follow(x, z, y ?? null);
    }
  }
  /** One scene, just as it was played. */
  function* again(s) {
    const w = wide(),
      T = s.who.map(get);
    T.forEach((t, k) => t && place(t, s.from[k][0] * w, s.from[k][1]));
    let loud = kit.sound;
    asleep = false;
    if (s.voice && loud) voicePlay(s.voice);
    let n = 0;
    for (let t = 0; t < s.len + 0.4; t += yield) {
      if (s.voice && (asleep || loud !== kit.sound)) {
        asleep = false;
        loud = kit.sound; // the button for the sound holds for the voice as well
        loud ? voicePlay(s.voice, t) : voiceHush();
      }
      for (; n < s.tr.length && s.tr[n][0] <= t; n++) {
        const [, k, a, b, c] = s.tr[n],
          q = T[k];
        if (!q) continue;
        if (a === 'a') doTrick(q, b);
        else send(q, a * w, b, c);
        const p = pos(q);
        if (p) kit.place.aim(p.x, p.z);
      }
    }
    voiceHush();
  }
  function look() {
    quiet();
    kit.mode('scene');
    start(again(scene()));
  }
  function* gala(p) {
    const P = kit.place,
      L = p.scenes.map((s, i) => [s, i]).filter(([s]) => s.len);
    P.curtain(0);
    kit.play('applause');
    P.clap(1.6);
    yield* sleep(kit.calm ? 0.4 : 1.1);
    for (const [s, i] of L) {
      setOf(s);
      yield* until(() => P.now === s.set, 9);
      const w = wide();
      away = actors().filter((t) => !s.who.includes(t.id)); // whoever was made later
      actors().forEach((t) => {
        const k = s.who.indexOf(t.id),
          b = kit.body(t);
        if (b) b.root.visible = k >= 0;
        if (k >= 0) place(t, s.from[k][0] * w, s.from[k][1]);
      });
      yield* sleep(0.25);
      P.curtain(1);
      kit.play('open');
      yield* sleep(0.7);
      yield* again(s);
      P.clap(1.5);
      kit.play('applause');
      yield* sleep(0.5);
      P.curtain(0);
      yield* sleep(kit.calm ? 0.4 : 1.2);
    }
    show();
    lineUp();
    P.mood(4);
    P.curtain(1);
    yield* sleep(0.8);
    actors().forEach((t) => (fig(t) ? fig(t).mover.play('bow') : kit.body(t) && kit.body(t).trick && kit.body(t).trick()));
    kit.play('applause');
    P.clap(3);
    yield* sleep(2.3);
    help.kids(kit).forEach((t) => fig(t) && fig(t).mover.play('joy'));
    for (let k = 0; k < 7; k++) {
      kit.burst(((k * 0.37) % 1 - 0.5) * wide() * 1.6, 1.7 + (k % 3) * 0.35, 0.3, 30, 2);
      kit.ding(2 + k);
      kit.play('boom');
      yield* sleep(0.35);
    }
  }
  function premiere() {
    quiet();
    homes();
    kit.place.show(true);
    kit.mode('premiere');
    start(gala(play));
  }
  function endShow() {
    studio();
  }

  // ---- rows of buttons
  const poster = (p) => (p.pic ? over(photo(p.pic), tiny(BADGE[p.story] || BADGE.own, 40), 42, 42, 40) : STORY_PIC[p.story] || STORY_PIC.own);
  const BADGE = { ball: WISHES.cake.pic, rescue: WISHES.dragon.pic, voyage: WISHES.chest.pic, own: crayonPic() };
  const STORY_PIC = {
    ball: over(setPic('castle'), tiny(WISHES.cake.pic, 46), 36, 36, 46),
    rescue: over(setPic('city'), tiny(WISHES.dragon.pic, 46), 36, 36, 46),
    voyage: over(setPic('sea'), tiny(WISHES.chest.pic, 46), 36, 36, 46),
    own: over(setPic('own'), tiny(crayonPic(), 46), 36, 36, 46),
  };
  function shelf() {
    const L = all();
    kit.tray([
      ...Object.keys(STORIES).map((k) => ({ id: 'story-' + k, name: STORIES[k].name, pic: STORY_PIC[k], off: L.length >= MOST, tap: () => (kit.tray(null), begin(k)) })),
      ...L.map((p) => ({ id: 'play-' + p.id, name: 'A play of yours', pic: poster(p), bg: '#fff1c4', tap: () => (kit.tray(null), studio(p)) })),
      ...(st.gone
        ? [
            {
              id: 'play-back',
              name: 'Bring the play back',
              pic: badge((st.gone.pic || ''), PIC.undo),
              tap: () => {
                L.unshift(st.gone);
                st.gone = null;
                kit.play('surprise');
                save();
                shelf();
              },
            },
          ]
        : []),
    ]);
  }
  function placeTray() {
    const s = scene();
    kit.tray(
      SETS.map((id) => ({
        id: 'at-' + id,
        name: { castle: 'Castle', city: 'Roofs of the city', sea: 'Ship', own: 'My own place' }[id],
        pic: setPic(id),
        on: s.set === id,
        tap: () => {
          s.set = id;
          setOf(s);
          kit.play('whoosh');
          save();
          placeTray();
        },
      })),
    );
  }
  function buttons() {
    const stage = kit.stage;
    if (stage === 'rec') return [{ id: 'rec-stop', name: 'Finished', pic: STOP, bg: '#ff3b4e', big: 1, tap: stopRec }];
    if (stage === 'premiere')
      return [
        { id: 'stop', name: 'Back', pic: PIC.back, tap: endShow },
        { id: 'again', name: 'The play from the start', pic: ART.again, tap: premiere },
        { id: 'magic', name: 'Special effect', pic: ART.special, tap: magic },
      ];
    if (stage === 'scene') {
      const s = scene(),
        W = WISHES[s.wish];
      return [
        { id: 'stop', name: 'Back', pic: PIC.back, tap: () => studio() },
        ...(W ? [{ id: 'wish', name: W.name, pic: over(W.pic, tiny(ART.pen, 34)), on: !s.got, tap: () => drawFor(s.wish) }] : []),
        { id: 'friend', name: 'Draw a friend', pic: FRIEND_PIC, tap: () => drawFor() },
        { id: 'places', name: 'Another place', pic: setPic(s.set), tap: placeTray },
        {
          id: 'light',
          name: MOODS[(s.mood || 0) % MOODS.length][0],
          pic: ART.light(MOODS[(s.mood || 0) % MOODS.length][1]),
          tap: () => {
            s.mood = ((s.mood || 0) + 1) % MOODS.length;
            kit.place.mood(s.mood);
            kit.ding(3 + s.mood);
            save();
            kit.say();
          },
        },
        ...(s.len ? [{ id: 'look', name: 'Look at this scene', pic: EYE, tap: look }] : []),
        { id: 'rec', name: s.len ? 'Play it anew' : 'Play it now', pic: REC(voiceOn()), bg: '#ffd9dd', gap: 1, tap: record },
      ];
    }
    const next = play.scenes.findIndex((s) => !s.len);
    return [
      { id: 'stop', name: 'Back', pic: PIC.back, tap: leave },
      ...play.scenes.map((s, i) => ({
        id: 'scene-' + i,
        name: ['First scene', 'Second scene', 'Third scene'][i],
        pic: over(s.pic ? photo(s.pic) : setPic(s.set), dotsOf(i, s.len)),
        on: i === next,
        tap: () => enter(i),
      })),
      {
        id: 'bin-play',
        name: 'Throw the play away',
        pic: PIC.bin,
        bg: '#ffe3e3',
        tap: () => {
          st.gone = play;
          st.plays = all().filter((p) => p !== play);
          kit.play('puff');
          leave();
          shelf();
        },
      },
      ...(done() ? [{ id: 'premiere', name: 'The premiere', pic: GO, bg: '#1f9d57', gap: 1, tap: premiere }] : []),
    ];
  }
  function magic() {
    const w = wide();
    for (let i = 0; i < 6; i++) kit.burst((Math.random() - 0.5) * w * 1.7, 1 + Math.random() * 1.3, 0.4, 24, 2);
    kit.play('surprise');
    kit.place.clap(1);
  }

  // ---- fingers: as many as there are children
  function touch(type, id, p) {
    const stage = kit.stage;
    if (!MODES[stage] && type !== 'down') hands.delete(id); // the finger let go while something was chosen
    if (!play || (stage !== 'scene' && stage !== 'rec' && stage !== 'premiere' && stage !== 'studio')) return false;
    if (type === 'down') {
      const t = stage === 'scene' || stage === 'rec' ? kit.at(p) : null,
        a = t && get(t.id);
      if (stage === 'scene' && run) quiet();
      const h = { p, q: p, a, moved: false, w: 0 };
      hands.set(id, h);
      if (a) {
        const g = kit.px(pos(a).clone());
        h.off = [g[0] - p[0], g[1] - p[1]];
        const inner = kit.body(a).inner;
        h.y0 = inner ? inner.position.y : 0;
        kit.ding(5, 0, 0.05);
      } else {
        const f = kit.floorAt(p);
        kit.sparkle(p, 10);
        if (f) kit.burst(clamp(f[0], -3, 3), 0.5, clamp(f[1], -1, 1), 10, 1.1);
        kit.ding(1 + ((Math.random() * 6) | 0), 0, 0.05);
      }
      return true;
    }
    const h = hands.get(id);
    if (!h) return false;
    if (type === 'move') {
      h.q = p;
      if (Math.hypot(p[0] - h.p[0], p[1] - h.p[1]) > 12) h.moved = true;
      if (h.a && h.moved) h.go = true;
      return true;
    }
    hands.delete(id);
    const a = h.a;
    if (a && kit.find(a.id) && !h.moved && type === 'up') {
      if (a.kind === 'piece' && stage === 'scene') {
        back = true;
        kit.body(a).trick && kit.body(a).trick();
        kit.choose(a); // how it moves, its face, bigger, away
        return true;
      }
      const f = fig(a),
        list = f ? [f.special(), 'wave', 'joy', 'twirl'] : ['trick'],
        name = list[(h.n = a.n9 = ((a.n9 ?? -1) + 1) % list.length)];
      Object.defineProperty(a, 'n9', { value: a.n9, writable: true, enumerable: false, configurable: true });
      doTrick(a, name);
      note(a.id, 'a', name);
    }
    return true;
  }
  const reach = (h) => {
    const a = h.a,
      w = wide(),
      q = [h.q[0] + h.off[0], h.q[1] + h.off[1]];
    if (a.kind === 'piece' && a.data.move === 'fly') {
      const z = pos(a).z,
        v = kit.plane([h.q[0], h.q[1]], z);
      return [clamp(v[0], -w, w), z, clamp(v[1] - 0.35, 0, 1.75)];
    }
    const f = kit.floorAt(q) || [pos(a).x, -1.1];
    return [clamp(f[0], -w, w), clamp(f[1], -1.1, 0.75)];
  };

  return {
    shelf,
    buttons,
    touch,
    leave,
    button: () => ({ id: 'plays', name: 'Your own play', pic: TICKET, bg: '#fff1c4', tap: shelf }),
    /** The page was closed in the middle of a play: everybody goes home. */
    wake() {
      goHome();
      if (MODES[kit.stage]) kit.mode('play');
    },
    /** The door or a photo card stands before the place. */
    rest() {
      if (kit.stage === 'rec' && rec) return stopRec();
      asleep = true;
      hands.clear();
      voiceHush();
    },
    /** The world is left, or another save has arrived. */
    close() {
      if (rec) voiceDrop();
      rec = null;
      play = null;
      run = null;
      voiceHush();
    },
    ready() {
      if (!play || !MODES[kit.stage]) return;
      if (kit.stage === 'premiere') return premiere(); // the place was built anew
      kit.place.show(true);
      if (kit.stage !== 'studio') setOf(scene());
      kit.place.curtain(kit.stage === 'studio' ? 0 : 1);
    },
    turned() {
      if (kit.stage === 'rec') return stopRec();
      if (!MODES[kit.stage]) return;
      if (kit.stage === 'premiere') premiere();
      else for (const t of actors()) if (pos(t)) place(t, clamp(pos(t).x, -wide(), wide()), pos(t).z);
    },
    get on() {
      return !!play;
    },
    step(dt) {
      if (!play) return;
      if (back && kit.stage === 'play' && !kit.job && !kit.hasTray) {
        back = false;
        hands.clear();
        homes();
        kit.mode('scene');
      }
      if (kit.stage === 'rec' && rec) {
        rec.t += dt;
        if (rec.t >= LONG) return stopRec();
      }
      if (kit.stage === 'scene' || kit.stage === 'rec')
        for (const h of hands.values()) {
          if (!h.a || !h.go || !kit.find(h.a.id) || !pos(h.a)) continue;
          const g = reach(h);
          send(h.a, g[0], g[1], g[2]);
          kit.place.aim(pos(h.a).x, pos(h.a).z);
          h.w -= dt;
          const k = h.a.id,
            l = rec && rec.last[k];
          if (rec && h.w <= 0 && (!l || Math.abs(l[0] - g[0]) + Math.abs(l[1] - g[1]) + Math.abs((l[2] || 0) - (g[2] || 0)) > 0.03)) {
            h.w = 0.12;
            rec.last[k] = g;
            note(k, r2(g[0] / wide()), r2(g[1]), g[2] === undefined ? undefined : r2(g[2]));
          }
        }
      if (away) for (const t of away) if (kit.body(t)) kit.body(t).root.visible = false;
      if (run) {
        const r = run;
        if (fresh) {
          fresh = false;
          r.next();
        } else if (r.next(dt).done && run === r) {
          run = null;
          kit.say();
        }
      }
    },
  };
}
const crayonPic = () => pic(crayon(24, 42, '#e8408a', 1.3));
