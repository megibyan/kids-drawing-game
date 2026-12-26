// The worlds: starts one, stops it, remembers the last one. The page of the app calls worlds() under its old name game() (main.js).
import { game } from './game.js';
import { gardenWorld } from './garden.js';
import { wildWorld } from './wild.js';
import { dressWorld } from './dress.js';
import { openDoor } from './door.js';
import { letGo } from './letgo.js';
import { lang } from './words.js';

const LAST = 'world-last',
  keyOf = (id) => `world-${id}-v1`;

/** Christmas in the same form as the other worlds. Its save stays where it always was (grow-tree-v1, game.js). */
export const xmasWorld = {
  id: 'xmas',
  name: 'Christmas',
  icon: () => '', // empty: the door shows the picture of the place the tree stands in; a rendered picture given here is used instead
  start(host, env) {
    const o = env.options || {},
      h = game({ ...o, host, save: env.picture, cloud: env.cloud(), door: env.door, place: env.place });
    return {
      silent: h.silent,
      cloud: h.cloud,
      debug: h.debug,
      place: h.place,
      pause: h.pause,
      get look() {
        return h.look;
      },
      stop: () => {
        window.dispatchEvent(new Event('pagehide'));
        h.stop();
        host.replaceChildren();
      },
    }; // pagehide: game() saves on it
  },
};

export const WORLDS = [xmasWorld, gardenWorld, wildWorld, dressWorld];

export function worlds(options) {
  const { host, save = null, world = null } = options;
  let cloud = options.cloud || null,
    now = null,
    id = null,
    door = null,
    quiet = false,
    dead = false;
  const lines = [];
  const get = (k) => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set = (k, v) => {
      try {
        localStorage.setItem(k, v);
        return true;
      } catch (e) {
        return false;
      }
    };
  const sound = {
    on: get('world-sound') !== '0',
    asked: false,
    set(v) {
      sound.on = v;
      set('world-sound', v ? '1' : '0');
    },
  };
  const notch = () => (window.NOTCH ? window.NOTCH() : [0, 0, 0, 0]);
  const envOf = (w) => ({
    options,
    load: () => get(keyOf(w)),
    save: (text) => set(keyOf(w), text),
    sound,
    lang,
    notch,
    picture: save,
    door: open,
    cloud: () => cloud,
    health: (l) => {
      lines.push(l);
      if (lines.length > 12) lines.shift();
    },
  });
  // The page of the app keeps the buttons clear of the notch, but it only looks when the screen changes, not when a world does.
  function inset() {
    const x = host.querySelector('.xt:not(.wk)');
    if (!x || !window.NOTCH) return;
    const [t, r, b, l] = notch(),
      K = x.getBoundingClientRect().width / x.offsetWidth || 1,
      wide = innerWidth > innerHeight,
      put = (k, n) => x.style.setProperty(k, n / K + 'px');
    put('--l', Math.max(0, l - 8));
    put('--r', -Math.max(0, r - 8));
    put('--t', wide ? 0 : Math.max(0, t - 8));
    put('--b', wide ? 0 : Math.max(0, b - 12));
  }
  function leave() {
    if (!now) return;
    if (id === 'xmas') {
      const b = host.querySelector('[data-act=sound]');
      if (b && b.dataset.v && !quiet) sound.set(b.dataset.v === '1');
    } // the sound button counts everywhere
    try {
      now.stop();
    } catch (e) {
      console.warn('stop', id, e);
    }
    now = null;
    letGo();
    host.replaceChildren();
  }
  function start(next, place) {
    const w = WORLDS.find((q) => q.id === next) || WORLDS[0];
    if (door) {
      door.close();
      door = null;
    }
    leave();
    id = w.id;
    try {
      now = w.start(host, { ...envOf(id), place });
    } catch (e) {
      console.warn('start', id, e);
      lines.push(id + ': ' + (e && e.message));
      if (id !== 'xmas') {
        host.replaceChildren();
        start('xmas');
        return;
      }
      throw e;
    }
    set(LAST, id);
    if (quiet || (id === 'xmas' && !sound.on)) now.silent();
    requestAnimationFrame(inset);
  }
  function open() {
    if (door || dead) return;
    const [top, right, bottom, left] = notch(),
      rest = (v) => {
        if (now && now.pause) now.pause(v);
      };
    rest(true); // nobody sees the place behind the door, so it need not be drawn
    door = openDoor(host, {
      worlds: WORLDS,
      current: { world: id, place: now && now.look },
      notch: { top, right, bottom, left },
      pick: (next, place) => {
        door = null;
        rest(false);
        if (next !== id) start(next, place);
        else if (place && now.place) now.place(place);
      },
      close: () => {
        door = null;
        rest(false);
      },
    });
  }
  // The very first start on this device: nobody has chosen or made anything yet. The four worlds come first, at once, without building a place.
  function welcome() {
    const [top, right, bottom, left] = notch();
    door = openDoor(host, {
      worlds: WORLDS,
      current: { world: '', place: 'room' },
      notch: { top, right, bottom, left },
      pick: (next, place) => {
        door = null;
        start(next, place);
      },
      close: () => {
        door = null;
        start('xmas');
      },
    });
  }
  const used = () => [LAST, 'grow-tree-v1', 'grow-tree-v1-old', 'grow-tree-v1-bad', ...WORLDS.map((w) => keyOf(w.id))].some((k) => get(k) !== null);
  if (world || used()) start(world || get(LAST) || 'xmas');
  else welcome();
  return {
    silent: () => {
      quiet = !sound.asked;
      if (now) now.silent();
    },
    cloud: (c) => {
      cloud = { ...cloud, ...c };
      if (now) now.cloud(c);
    },
    stop: () => {
      dead = true;
      if (door && door.close) door.close();
      leave();
    },
    resting: (b) => !!(now && now.resting && now.resting(b)),
    debug: () => ({ world: id, door: !!door, ...(now ? now.debug() : { stage: 'welcome', ready: true }) }), // the page of the app waits for `ready`: the picker is a finished picture
    get world() {
      return id;
    },
    get kit() {
      return now && now.kit;
    },
    open,
    go: start,
    lines,
  };
}
